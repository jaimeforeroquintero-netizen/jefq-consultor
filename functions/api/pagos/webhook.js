// functions/api/pagos/webhook.js — Eventos transaction.updated de Wompi con
// dedupe D1 (2026-12-23, gate pagos 2026-12-22 + contraejemplos formato
// oficial Wompi). signature.properties = [transaction.id, transaction.status,
// transaction.amount_in_cents]; reference/event/environment NO están firmados:
// nunca entran en la clave de dedupe ni se creen como destino del pago
// (reference solo como reference_no_verificada). Ventana pasado 48 h /
// futuro 5 min SOLO con dedupe activo; fail-closed 503 sin DB o D1 caído.
// Efecto actual: solo log saneado. Antes de conectar un efecto real hay que
// reconsultar la transacción en Wompi por id firmado y verificar
// reference/estado/monto; el efecto debe ser idempotente.
import { withSentry } from '../../_sentry.js';

export const VENTANA_PASADO_MS = 48 * 60 * 60_000;
export const VENTANA_FUTURO_MS = 5 * 60_000;
export const RECLAMO_ATASCADO_MS = 10 * 60_000;

// Campos que este handler cree: deben venir firmados en properties.
const PROPIEDADES_REQUERIDAS = [
  'transaction.id',
  'transaction.status',
  'transaction.amount_in_cents',
];
const ESTADOS_CONOCIDOS = new Set(['APPROVED', 'DECLINED', 'VOIDED', 'ERROR', 'PENDING']);
const SEGMENTO_SEGURO = /^[A-Za-z0-9_]+$/;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

const saneado = (v) => String(v ?? '').replace(/[\r\n\t]/g, ' ').slice(0, 120);

function valorEn(obj, ruta) {
  return String(ruta).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export async function sha256Hex(texto) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function igualTiempoConstante(a, b) {
  if (a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

// Clave de dedupe solo con campos firmados, codificados sin ambigüedad de
// separadores (JSON de arreglo, no concatenación con '|').
export function construirClaveEvento({ transaccionId, estado, montoCentavos, timestamp, checksum }) {
  return sha256Hex(JSON.stringify(
    [transaccionId, estado, montoCentavos, String(timestamp), String(checksum).toLowerCase()],
  ));
}

// Adaptador D1 (binding env.DB). Contrato del almacén:
// insertarSiAusente(fila)->bool · leer(clave)->fila|null ·
// reclamar(clave, ahoraISO, corteISO)->bool · marcar(clave, resultado)
export function crearAlmacenD1(db) {
  return {
    async insertarSiAusente(f) {
      const r = await db.prepare(
        `INSERT OR IGNORE INTO pagos_eventos_wompi
         (clave_evento, transaccion_id, reference_no_verificada, estado,
          monto_centavos, evento_ts, recibido_en, resultado)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'procesando')`,
      ).bind(f.clave, f.transaccionId, f.referenceNoVerificada, f.estado,
             f.montoCentavos, f.eventoTs, f.recibidoEn).run();
      return (r?.meta?.changes ?? 0) === 1;
    },
    async leer(clave) {
      return db.prepare(
        'SELECT resultado, recibido_en FROM pagos_eventos_wompi WHERE clave_evento = ?',
      ).bind(clave).first();
    },
    async reclamar(clave, ahoraISO, corteISO) {
      // Solo reclama un intento fallido o uno atascado en 'procesando':
      // la condición en el UPDATE hace atómica la carrera entre reintentos.
      const r = await db.prepare(
        `UPDATE pagos_eventos_wompi SET resultado = 'procesando', recibido_en = ?
         WHERE clave_evento = ? AND (resultado = 'error'
           OR (resultado = 'procesando' AND recibido_en < ?))`,
      ).bind(ahoraISO, clave, corteISO).run();
      return (r?.meta?.changes ?? 0) === 1;
    },
    async marcar(clave, resultado) {
      await db.prepare(
        'UPDATE pagos_eventos_wompi SET resultado = ? WHERE clave_evento = ?',
      ).bind(resultado, clave).run();
    },
  };
}

export function crearHandlerWebhook({ almacen, efecto, ahora = () => Date.now(), log = console.log } = {}) {
  const efectoReal = efecto ?? (async ({ evento, transaccionId, referenceNoVerificada, estado, montoCentavos }) => {
    log(`[wompi] evento ${saneado(evento)} tx=${saneado(transaccionId)} estado=${saneado(estado)}`
      + ` monto_centavos=${montoCentavos} ref-no-verificada=${saneado(referenceNoVerificada)}`);
  });

  return async function handler({ request, env }) {
    if (request.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
    const secret = env?.WOMPI_EVENTS_SECRET;
    if (!secret) return json({ error: 'Pagos no configurados' }, 503);

    let evt = {};
    try { evt = await request.json(); } catch { evt = {}; }
    const props = evt?.signature?.properties;
    const checksumCrudo = evt?.signature?.checksum;
    const timestamp = evt?.timestamp != null ? String(evt.timestamp) : '';
    const data = evt?.data ?? {};
    // properties: lista corta, sin duplicados y sin rutas peligrosas
    // (__proto__/constructor/prototype no son campos de Wompi).
    if (!Array.isArray(props) || props.length === 0 || props.length > 10
        || !props.every((p) => typeof p === 'string'
            && p.split('.').every((s) => SEGMENTO_SEGURO.test(s)
              && s !== '__proto__' && s !== 'constructor' && s !== 'prototype'))
        || new Set(props).size !== props.length
        || typeof checksumCrudo !== 'string' || !/^[0-9a-fA-F]{64}$/.test(checksumCrudo)) {
      return json({ error: 'Firma inválida' }, 401);
    }
    const valores = props.map((p) => valorEn(data, p));
    if (!valores.every((v) => typeof v === 'string'
        || (typeof v === 'number' && Number.isFinite(v)))) {
      return json({ error: 'Firma inválida' }, 401);
    }
    // El ejemplo oficial trae el checksum en MAYÚSCULAS: comparar en minúsculas
    // (el código vivo hoy compara contra minúsculas sin normalizar: un evento
    // real en mayúsculas caería 401; verificar formato real en preview).
    const checksum = checksumCrudo.toLowerCase();
    const concatenado = valores.join('') + timestamp + secret;
    if (!igualTiempoConstante(checksum, await sha256Hex(concatenado))) {
      return json({ error: 'Firma inválida' }, 401);
    }

    // Firma válida desde aquí: lo no procesable se ignora con 200 (sin oráculo,
    // sin efecto) para no provocar reintentos eternos de un evento inútil.
    const ignorado = (motivo) => json({ ok: true, ignored: motivo });

    // Solo se creen campos firmados: si properties no cubre id/estado/monto,
    // esos valores pudieron alterarse tras firmar y no se procesa nada.
    if (!PROPIEDADES_REQUERIDAS.every((p) => props.includes(p))) {
      return ignorado('firma-insuficiente');
    }
    // event y environment no están firmados: se usan solo como filtro grueso
    // (allowlist + ambiente esperado), nunca como identidad del evento.
    if (evt.event !== 'transaction.updated') return ignorado('evento-no-soportado');
    const ambienteEsperado = env?.WOMPI_ENVIRONMENT ?? 'prod';
    if (evt.environment !== ambienteEsperado) return ignorado('ambiente-no-esperado');

    // timestamp oficial: entero en segundos UNIX.
    if (!/^\d+$/.test(timestamp)) return ignorado('timestamp-invalido');
    const tms = Number(timestamp) * 1000;
    const edad = ahora() - tms;
    if (!Number.isFinite(tms) || edad > VENTANA_PASADO_MS || edad < -VENTANA_FUTURO_MS) {
      return ignorado('fuera-de-ventana');
    }

    const transaccionId = valorEn(data, 'transaction.id');
    const estado = valorEn(data, 'transaction.status');
    const montoCentavos = valorEn(data, 'transaction.amount_in_cents');
    if (typeof transaccionId !== 'string' || transaccionId.length === 0
        || transaccionId.length > 128
        || !ESTADOS_CONOCIDOS.has(estado)
        || !Number.isSafeInteger(montoCentavos) || montoCentavos <= 0) {
      return ignorado('incompleto');
    }
    // reference NO firmada: pista operativa recortada, jamás identidad.
    const refCruda = valorEn(data, 'transaction.reference');
    const referenceNoVerificada = typeof refCruda === 'string' ? refCruda.slice(0, 128) : null;

    const tienda = almacen ?? (env?.DB ? crearAlmacenD1(env.DB) : null);
    if (!tienda) return json({ error: 'Registro no disponible' }, 503); // fail-closed: Wompi reintenta

    const clave = await construirClaveEvento(
      { transaccionId, estado, montoCentavos, timestamp, checksum });
    const ahoraISO = new Date(ahora()).toISOString();
    try {
      const insertado = await tienda.insertarSiAusente({
        clave, transaccionId, referenceNoVerificada, estado, montoCentavos,
        eventoTs: Number(timestamp), recibidoEn: ahoraISO,
      });
      if (!insertado) {
        const previo = await tienda.leer(clave);
        if (previo?.resultado === 'procesado') return json({ ok: true, duplicado: true });
        const corteISO = new Date(ahora() - RECLAMO_ATASCADO_MS).toISOString();
        if (!(await tienda.reclamar(clave, ahoraISO, corteISO))) {
          return json({ ok: true, duplicado: true }); // otro intento lo está procesando
        }
      }
    } catch {
      return json({ error: 'Registro no disponible' }, 503);
    }

    try {
      await efectoReal({ evento: evt.event, transaccionId, estado, montoCentavos, referenceNoVerificada });
    } catch {
      try { await tienda.marcar(clave, 'error'); } catch { /* el reclamo por atasco cubre */ }
      return json({ error: 'Efecto no aplicado' }, 503); // reintento Wompi lo reprocesa
    }
    try { await tienda.marcar(clave, 'procesado'); } catch {
      // Efecto aplicado pero no marcado: queda 'procesando'; el reintento tras
      // 10 min podría repetirlo. Por eso el efecto futuro debe ser idempotente
      // y reconsultar Wompi antes de actuar.
      log(`[wompi] aviso: efecto sin marcar tx=${saneado(transaccionId)}`);
    }
    return json({ ok: true });
  };
}

export const onRequest = withSentry(crearHandlerWebhook(), 'api-pagos-webhook');

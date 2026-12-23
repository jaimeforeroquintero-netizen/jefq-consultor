// Pruebas dedupe webhook Wompi — node scripts/pruebas-pagos-webhook.mjs
// Formato oficial Wompi: properties=[transaction.id, transaction.status,
// transaction.amount_in_cents]; reference/event/environment no firmados.
import { crearHandlerWebhook, sha256Hex, construirClaveEvento } from '../functions/api/pagos/webhook.js';

const SECRETO = 'secreto-de-prueba-no-real';
let pasadas = 0, falladas = 0;
const ok = (nombre, cond) => { cond ? pasadas++ : falladas++; console.log(`${cond ? 'PASS' : 'FAIL'} ${nombre}`); };

// Almacén falso con la misma semántica atómica que el adaptador D1.
function almacenFalso() {
  const filas = new Map();
  return {
    filas, caido: false,
    async insertarSiAusente(f) {
      if (this.caido) throw new Error('D1 caído');
      if (filas.has(f.clave)) return false;
      filas.set(f.clave, { ...f, resultado: 'procesando' }); return true;
    },
    async leer(clave) { if (this.caido) throw new Error('D1 caído'); return filas.get(clave) ?? null; },
    async reclamar(clave, ahoraISO, corteISO) {
      if (this.caido) throw new Error('D1 caído');
      const f = filas.get(clave);
      if (!f || !(f.resultado === 'error' || (f.resultado === 'procesando' && f.recibidoEn < corteISO))) return false;
      f.resultado = 'procesando'; f.recibidoEn = ahoraISO; return true;
    },
    async marcar(clave, resultado) { if (this.caido) throw new Error('D1 caído'); filas.get(clave).resultado = resultado; },
  };
}

const AHORA = Date.UTC(2026, 11, 23, 12, 0, 0);
async function evento({ ts = AHORA / 1000, estado = 'APPROVED', id = 'tx-1', ref = 'REF-1', monto = 4490000, secreto = SECRETO, tipo = 'transaction.updated', ambiente = 'prod' } = {}) {
  const props = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'];
  const checksum = await sha256Hex(`${id}${estado}${monto}${ts}${secreto}`);
  return { event: tipo, environment: ambiente, timestamp: ts,
           data: { transaction: { id, status: estado, reference: ref, amount_in_cents: monto } },
           signature: { properties: props, checksum } };
}
const req = (body, method = 'POST') => ({ request: new Request('https://x.test/webhook', { method, body: method === 'POST' ? JSON.stringify(body) : undefined }), env: { WOMPI_EVENTS_SECRET: SECRETO } });

function montar({ efecto } = {}) {
  const almacen = almacenFalso(); const logs = []; let efectos = 0;
  const handler = crearHandlerWebhook({ almacen, ahora: () => AHORA, log: (m) => logs.push(m),
    efecto: efecto ?? (async () => { efectos++; }) });
  return { almacen, logs, handler, efectos: () => efectos };
}

// 1 firma inválida
{ const m = montar(); const r = await m.handler(req(await evento({ secreto: 'otro' })));
  ok('1 firma inválida → 401, 0 filas, 0 efectos', r.status === 401 && m.almacen.filas.size === 0 && m.efectos() === 0); }
// 2 válido
{ const m = montar(); const r = await m.handler(req(await evento()));
  ok('2 válido → 200, 1 fila procesada, efecto 1', r.status === 200 && m.almacen.filas.size === 1 && m.efectos() === 1
     && [...m.almacen.filas.values()][0].resultado === 'procesado'); }
// 3 duplicado idéntico
{ const m = montar(); const e = await evento(); await m.handler(req(e)); const r = await m.handler(req(e));
  ok('3 duplicado → 200 duplicado, 1 fila, efecto no se repite', r.status === 200 && (await r.json()).duplicado === true
     && m.almacen.filas.size === 1 && m.efectos() === 1); }
// 4 misma transacción, estado distinto no se pierde
{ const m = montar(); await m.handler(req(await evento({ estado: 'PENDING' })));
  const r = await m.handler(req(await evento({ estado: 'APPROVED' })));
  ok('4 cambio de estado → segunda fila y efecto', r.status === 200 && m.almacen.filas.size === 2 && m.efectos() === 2); }
// 5 simultáneos
{ const m = montar(); const e = await evento();
  const [a, b] = await Promise.all([m.handler(req(e)), m.handler(req(e))]);
  ok('5 simultáneos → 1 fila, efecto 1, ambos 200', a.status === 200 && b.status === 200
     && m.almacen.filas.size === 1 && m.efectos() === 1); }
// 6 CONTRAEJEMPLO gate: reintento a las 3 h (hoy el código vivo lo pierde como stale)
{ const m = montar(); const r = await m.handler(req(await evento({ ts: AHORA / 1000 - 3 * 3600 })));
  ok('6 reintento 3 h → aceptado y procesado', r.status === 200 && m.efectos() === 1); }
// 7 reintento 24 h exacto (último de Wompi) y 48 h borde
{ const m = montar(); const r1 = await m.handler(req(await evento({ ts: AHORA / 1000 - 24 * 3600 })));
  const r2 = await m.handler(req(await evento({ ts: AHORA / 1000 - 48 * 3600, id: 'tx-2' })));
  ok('7 reintentos 24 h y borde 48 h → procesados', r1.status === 200 && r2.status === 200 && m.efectos() === 2); }
// 8 fuera de ventana: >48 h y futuro >5 min
{ const m = montar();
  const r1 = await m.handler(req(await evento({ ts: AHORA / 1000 - 48 * 3600 - 60 })));
  const r2 = await m.handler(req(await evento({ ts: AHORA / 1000 + 6 * 60, id: 'tx-3' })));
  ok('8 >48 h / futuro >5 min → 200 ignorado sin efecto', r1.status === 200 && r2.status === 200 && m.efectos() === 0 && m.almacen.filas.size === 0); }
// 9 futuro dentro de skew 5 min
{ const m = montar(); const r = await m.handler(req(await evento({ ts: AHORA / 1000 + 4 * 60 })));
  ok('9 futuro +4 min (skew) → procesado', r.status === 200 && m.efectos() === 1); }
// 10 D1 caído → 503 fail-closed (Wompi reintenta), sin efecto
{ const m = montar(); m.almacen.caido = true; const r = await m.handler(req(await evento()));
  ok('10 D1 caído → 503 sin efecto', r.status === 503 && m.efectos() === 0); }
// 11 sin binding DB ni almacén → 503
{ const handler = crearHandlerWebhook({ ahora: () => AHORA });
  const r = await handler(req(await evento()));
  ok('11 sin DB → 503', r.status === 503); }
// 12 efecto falla → 503 y el reintento reprocesa (no se pierde ni duplica tras éxito)
{ let intentos = 0; const m = montar({ efecto: async () => { intentos++; if (intentos === 1) throw new Error('boom'); } });
  const e = await evento(); const r1 = await m.handler(req(e)); const r2 = await m.handler(req(e)); const r3 = await m.handler(req(e));
  ok('12 efecto falla → 503, reintento procesa, tercero duplicado', r1.status === 503 && r2.status === 200
     && (await r3.json()).duplicado === true && intentos === 2); }
// 13 replay viejo ya procesado: duplicado sin repetir efecto
{ const m = montar(); const e = await evento({ ts: AHORA / 1000 - 30 * 3600 });
  await m.handler(req(e)); const r = await m.handler(req(e));
  ok('13 replay 30 h ya procesado → duplicado sin efecto', (await r.json()).duplicado === true && m.efectos() === 1); }
// 14 firmado pero incompleto → 200 ignorado, sin fila
{ const m = montar(); const ts = AHORA / 1000;
  const checksum = await sha256Hex(`tx-9${ts}${SECRETO}`);
  const r = await m.handler(req({ event: 'transaction.updated', timestamp: ts,
    data: { transaction: { id: 'tx-9' } }, signature: { properties: ['transaction.id'], checksum } }));
  ok('14 incompleto firmado → 200 ignorado sin efecto', r.status === 200 && m.efectos() === 0 && m.almacen.filas.size === 0); }
// 15 método y secreto ausente
{ const m = montar(); const r1 = await m.handler(req(null, 'GET'));
  const sinSecreto = await m.handler({ request: new Request('https://x.test/', { method: 'POST', body: '{}' }), env: {} });
  ok('15 GET → 405, sin secreto → 503', r1.status === 405 && sinSecreto.status === 503); }
// 16 checksum manipulado tras firmar (cambiar estado sin refirmar)
{ const m = montar(); const e = await evento(); e.data.transaction.status = 'DECLINED';
  const r = await m.handler(req(e));
  ok('16 estado manipulado → 401', r.status === 401 && m.efectos() === 0); }
// 17 higiene de log por defecto: sin secreto, sin checksum, sin saltos inyectados
{ const almacen = almacenFalso(); const logs = [];
  const handler = crearHandlerWebhook({ almacen, ahora: () => AHORA, log: (x) => logs.push(x) });
  const e = await evento({ ref: 'REF\nINYECTADO' }); await handler(req(e));
  ok('17 log sin secreto/checksum/saltos', logs.length === 1 && !logs[0].includes(SECRETO)
     && !logs[0].includes(e.signature.checksum) && !logs[0].includes('\n')); }
// 18 atascado en procesando >10 min: el reintento reclama y procesa
{ const m = montar(); const e = await evento();
  await m.handler(req(e)); // procesado
  const fila = [...m.almacen.filas.values()][0];
  fila.resultado = 'procesando'; fila.recibidoEn = new Date(AHORA - 11 * 60_000).toISOString();
  const r = await m.handler(req(e));
  ok('18 atascado >10 min → reclamo y reproceso', r.status === 200 && m.efectos() === 2 && fila.resultado === 'procesado'); }

// 19 clave sin ambigüedad de separadores
{ const a = await construirClaveEvento({ transaccionId: 'a|b', estado: 'APPROVED', montoCentavos: 1, timestamp: 1, checksum: 'f'.repeat(64) });
  const b = await construirClaveEvento({ transaccionId: 'a', estado: 'APPROVED', montoCentavos: 1, timestamp: 1, checksum: 'f'.repeat(64) });
  ok('19 clave JSON sin colisión por separadores', a !== b); }
// 20 reference enorme no firmada: se recorta, el evento firmado sí procesa
{ const m = montar(); const r = await m.handler(req(await evento({ ref: 'R'.repeat(500) })));
  const fila = [...m.almacen.filas.values()][0];
  ok('20 reference enorme recortada a 128, efecto 1', r.status === 200 && m.efectos() === 1
     && fila.referenceNoVerificada.length === 128); }
// 21 properties con ruta peligrosa o duplicada → 401 sin efecto
{ const m = montar(); const e1 = await evento();
  e1.signature.properties = ['transaction.id', '__proto__', 'transaction.amount_in_cents'];
  const e2 = await evento();
  e2.signature.properties = ['transaction.id', 'transaction.id', 'transaction.amount_in_cents'];
  const r1 = await m.handler(req(e1)); const r2 = await m.handler(req(e2));
  ok('21 properties __proto__/duplicadas → 401', r1.status === 401 && r2.status === 401 && m.efectos() === 0); }
// 22 monto cero/negativo firmado → ignorado; monto distinto firmado → fila nueva
{ const m = montar();
  const r1 = await m.handler(req(await evento({ monto: 0 })));
  const r2 = await m.handler(req(await evento({ monto: 100 })));
  const r3 = await m.handler(req(await evento({ monto: 200 })));
  ok('22 monto 0 ignorado, montos firmados distintos no se pierden',
     r1.status === 200 && r2.status === 200 && r3.status === 200 && m.efectos() === 2 && m.almacen.filas.size === 2); }
// 23 duplicado mientras otro procesa (reciente) → 200 duplicado sin efecto
{ const m = montar(); const e = await evento(); await m.handler(req(e));
  const fila = [...m.almacen.filas.values()][0];
  fila.resultado = 'procesando'; fila.recibidoEn = new Date(AHORA - 60_000).toISOString();
  const r = await m.handler(req(e));
  ok('23 procesando reciente → duplicado sin repetir efecto',
     (await r.json()).duplicado === true && m.efectos() === 1); }
// 24 ambiente preview configurado: test procesa solo si WOMPI_ENVIRONMENT=test
{ const almacen = almacenFalso(); let efectos = 0;
  const handler = crearHandlerWebhook({ almacen, ahora: () => AHORA, log: () => {}, efecto: async () => { efectos++; } });
  const e = await evento({ ambiente: 'test' });
  const r = await handler({ request: new Request('https://x.test/webhook', { method: 'POST', body: JSON.stringify(e) }),
    env: { WOMPI_EVENTS_SECRET: SECRETO, WOMPI_ENVIRONMENT: 'test' } });
  ok('24 WOMPI_ENVIRONMENT=test acepta sandbox en preview', r.status === 200 && efectos === 1); }

console.log(`\n${pasadas}/${pasadas + falladas} PASS`);
process.exit(falladas ? 1 : 0);

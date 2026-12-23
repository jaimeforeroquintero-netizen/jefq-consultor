// Contraejemplos con formato OFICIAL Wompi (docs.wompi.co, Eventos):
// signature.properties = [transaction.id, transaction.status,
// transaction.amount_in_cents]; checksum de ejemplo en MAYÚSCULAS.
// reference, event y environment NO están firmados: alterarlos tras firmar
// no debe crear un efecto nuevo ni cambiar el destino del efecto.
// Correr ANTES del arreglo v2: debe FALLAR (evidencia). Después: PASS.
import { crearHandlerWebhook, sha256Hex } from '../functions/api/pagos/webhook.js';

const SECRETO = 'secreto-de-prueba-no-real';
let pasadas = 0, falladas = 0;
const ok = (n, c) => { c ? pasadas++ : falladas++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

function almacenFalso() {
  const filas = new Map();
  return {
    filas,
    async insertarSiAusente(f) {
      if (filas.has(f.clave)) return false;
      filas.set(f.clave, { ...f, resultado: 'procesando' }); return true;
    },
    async leer(clave) { return filas.get(clave) ?? null; },
    async reclamar(clave, ahoraISO, corteISO) {
      const f = filas.get(clave);
      if (!f || !(f.resultado === 'error' || (f.resultado === 'procesando' && f.recibidoEn < corteISO))) return false;
      f.resultado = 'procesando'; f.recibidoEn = ahoraISO; return true;
    },
    async marcar(clave, resultado) { filas.get(clave).resultado = resultado; },
  };
}

const AHORA = Date.UTC(2026, 11, 23, 12, 0, 0);
// Evento firmado como Wompi: id+status+amount_in_cents+timestamp+secreto.
async function eventoOficial({ ts = AHORA / 1000, estado = 'APPROVED', id = 'tx-1',
  ref = 'REF-1', monto = 4490000, ambiente = 'prod', tipo = 'transaction.updated',
  props = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
  mayusculas = false } = {}) {
  const data = { transaction: { id, status: estado, reference: ref, amount_in_cents: monto } };
  const valor = (ruta) => ruta.split('.').reduce((o, k) => o?.[k], data) ?? '';
  let checksum = await sha256Hex(props.map(valor).join('') + ts + SECRETO);
  if (mayusculas) checksum = checksum.toUpperCase();
  return { event: tipo, environment: ambiente, timestamp: ts, data,
           signature: { properties: props, checksum } };
}
const req = (body) => ({
  request: new Request('https://x.test/webhook', { method: 'POST', body: JSON.stringify(body) }),
  env: { WOMPI_EVENTS_SECRET: SECRETO },
});
function montar() {
  const almacen = almacenFalso(); const efectos = [];
  const handler = crearHandlerWebhook({ almacen, ahora: () => AHORA, log: () => {},
    efecto: async (e) => { efectos.push(e); } });
  return { almacen, handler, efectos };
}

// C1 reference alterada tras firmar (no firmada) → duplicado, efecto 1 sola vez
{ const m = montar(); const e = await eventoOficial();
  await m.handler(req(e));
  const alterado = structuredClone(e); alterado.data.transaction.reference = 'REF-OTRA';
  const r = await m.handler(req(alterado));
  ok('C1 reference no firmada alterada → duplicado sin 2.º efecto',
     r.status === 200 && m.efectos.length === 1 && m.almacen.filas.size === 1); }
// C2 event alterado tras firmar (no firmado) → sin 2.º efecto
{ const m = montar(); const e = await eventoOficial();
  await m.handler(req(e));
  const alterado = structuredClone(e); alterado.event = 'nequi_token.updated';
  const r = await m.handler(req(alterado));
  ok('C2 event no firmado alterado → sin 2.º efecto',
     r.status === 200 && m.efectos.length === 1); }
// C3 environment test en endpoint prod → ignorado sin efecto
{ const m = montar();
  const r = await m.handler(req(await eventoOficial({ ambiente: 'test' })));
  ok('C3 environment=test en prod → ignorado sin efecto',
     r.status === 200 && m.efectos.length === 0 && m.almacen.filas.size === 0); }
// C4 checksum en MAYÚSCULAS (formato del ejemplo oficial) → aceptado
{ const m = montar();
  const r = await m.handler(req(await eventoOficial({ mayusculas: true })));
  ok('C4 checksum MAYÚSCULAS → procesado', r.status === 200 && m.efectos.length === 1); }
// C5 props sin status: estado no firmado alterado → ignorado sin efecto
{ const m = montar();
  const e = await eventoOficial({ estado: 'DECLINED',
    props: ['transaction.id', 'transaction.amount_in_cents'] });
  e.data.transaction.status = 'APPROVED'; // alterado, no estaba firmado
  const r = await m.handler(req(e));
  ok('C5 status fuera de properties alterado → ignorado sin efecto',
     r.status === 200 && m.efectos.length === 0); }
// C6 props sin amount_in_cents → ignorado sin efecto (monto no firmado)
{ const m = montar();
  const r = await m.handler(req(await eventoOficial({
    props: ['transaction.id', 'transaction.status'] })));
  ok('C6 amount_in_cents fuera de properties → ignorado sin efecto',
     r.status === 200 && m.efectos.length === 0); }
// C7 monto alterado sin refirmar → 401
{ const m = montar(); const e = await eventoOficial();
  e.data.transaction.amount_in_cents = 100;
  const r = await m.handler(req(e));
  ok('C7 monto alterado → 401 sin efecto', r.status === 401 && m.efectos.length === 0); }
// C8 estado desconocido firmado → ignorado sin efecto
{ const m = montar();
  const r = await m.handler(req(await eventoOficial({ estado: 'INVENTADO' })));
  ok('C8 estado desconocido → ignorado sin efecto',
     r.status === 200 && m.efectos.length === 0); }
// C9 el efecto recibe el monto firmado y la reference marcada no verificada
{ const m = montar(); await m.handler(req(await eventoOficial()));
  const e = m.efectos[0] ?? {};
  ok('C9 efecto con montoCentavos firmado y referenceNoVerificada',
     e.montoCentavos === 4490000 && e.referenceNoVerificada === 'REF-1'
     && e.reference === undefined); }
// C10 timestamp no entero firmado → ignorado sin efecto
{ const m = montar();
  const r = await m.handler(req(await eventoOficial({ ts: AHORA / 1000 + 0.5 })));
  ok('C10 timestamp no entero → ignorado sin efecto',
     r.status === 200 && m.efectos.length === 0); }

console.log(`\n${pasadas}/${pasadas + falladas} PASS`);
process.exit(falladas ? 1 : 0);

// scripts/pruebas-pagos-estado.mjs — Pruebas de selección de transacción en estado.js.
// Sin red ni llaves reales: fetch se sustituye por respuestas Wompi simuladas.
import { onRequest } from '../functions/api/pagos/estado.js';

const REF = 'JEFQ-ABC123XYZ9';
const OTRA = 'JEFQ-OTRA999ZZ9';
let pasadas = 0;
let falladas = 0;
let llamadasFetch = 0;
let respuestaWompi = null;

globalThis.fetch = async () => {
  llamadasFetch += 1;
  return {
    ok: true,
    status: 200,
    json: async () => respuestaWompi,
  };
};

function tx(status, reference = REF, amount = 10000) {
  return { status, reference, amount_in_cents: amount };
}

async function consultar(data, reference = REF) {
  respuestaWompi = data;
  llamadasFetch = 0;
  const request = new Request(
    `https://jefq-consultor.pages.dev/api/pagos/estado?reference=${encodeURIComponent(reference)}`,
  );
  const res = await onRequest({
    request,
    env: { WOMPI_PRIVATE_KEY: 'llave-de-prueba', WOMPI_ENV: 'sandbox' },
  });
  return { status: res.status, body: await res.json(), llamadasFetch };
}

function verificar(nombre, condicion, detalle) {
  if (condicion) {
    pasadas += 1;
    console.log(`PASS ${nombre}`);
  } else {
    falladas += 1;
    console.log(`FAIL ${nombre} :: ${JSON.stringify(detalle)}`);
  }
}

// Caso principal: un intento rechazado no debe tapar el aprobado de la misma referencia.
{
  const r = await consultar({ data: [tx('DECLINED', REF, 10000), tx('APPROVED', REF, 20000)] });
  verificar('[DECLINED,APPROVED] misma reference -> APPROVED',
    r.status === 200 && r.body.status === 'APPROVED' && r.body.amountInCents === 20000 && r.body.reference === REF, r);
}
{
  const r = await consultar({ data: [tx('APPROVED', REF, 20000), tx('DECLINED', REF, 10000)] });
  verificar('[APPROVED,DECLINED] misma reference -> APPROVED',
    r.status === 200 && r.body.status === 'APPROVED' && r.body.amountInCents === 20000, r);
}
// Contraejemplo: un APPROVED de otra referencia nunca debe filtrarse.
{
  const r = await consultar({ data: [tx('APPROVED', OTRA, 99900), tx('DECLINED', REF, 10000)] });
  verificar('APPROVED de otra reference + DECLINED propia -> DECLINED propia',
    r.status === 200 && r.body.status === 'DECLINED' && r.body.amountInCents === 10000 && r.body.reference === REF, r);
}
{
  const r = await consultar({ data: [tx('APPROVED', OTRA, 99900)] });
  verificar('solo otra reference -> 404', r.status === 404, r);
}
{
  const r = await consultar({ data: [] });
  verificar('sin transacciones -> 404', r.status === 404, r);
}
for (const [nombre, data] of [
  ['data ausente -> 404', {}],
  ['cuerpo nulo -> 404', null],
  ['data no arreglo (objeto) -> 404', { data: tx('APPROVED') }],
  ['data no arreglo (texto) -> 404', { data: 'APPROVED' }],
  ['entradas nulas -> 404', { data: [null, undefined, 'x'] }],
]) {
  const r = await consultar(data);
  verificar(nombre, r.status === 404, r);
}
{
  const r = await consultar({ data: [null, tx('PENDING', REF, 30000)] });
  verificar('nulo + PENDING propia -> PENDING',
    r.status === 200 && r.body.status === 'PENDING' && r.body.amountInCents === 30000, r);
}
// Sin APPROVED se conserva el comportamiento previo: primera de la misma referencia.
{
  const r = await consultar({ data: [tx('PENDING', REF, 30000), tx('DECLINED', REF, 10000)] });
  verificar('[PENDING,DECLINED] sin APPROVED -> primera propia (PENDING)',
    r.status === 200 && r.body.status === 'PENDING', r);
}
{
  const r = await consultar({ data: [tx('DECLINED')] });
  verificar('DECLINED única propia -> DECLINED',
    r.status === 200 && r.body.status === 'DECLINED' && r.body.reference === REF, r);
}
{
  const r = await consultar({ data: [tx('APPROVED')] }, 'referencia-invalida');
  verificar('reference inválida -> 400 sin consultar Wompi',
    r.status === 400 && r.llamadasFetch === 0, r);
}

console.log(`\n${pasadas}/${pasadas + falladas} pruebas de pagos-estado pasaron`);
if (falladas > 0) process.exit(1);

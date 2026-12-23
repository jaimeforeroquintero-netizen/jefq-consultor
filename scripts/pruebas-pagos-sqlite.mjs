// Prueba con SQLite REAL (node:sqlite, en memoria): ejecuta la
// migración 0002 y el adaptador D1 tal cual, con un shim mínimo
// de la interfaz D1 (prepare/bind/run/first). No toca ninguna D1 real.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { crearAlmacenD1, crearHandlerWebhook, sha256Hex } from '../functions/api/pagos/webhook.js';

let pasadas = 0, falladas = 0;
const ok = (n, c) => { c ? pasadas++ : falladas++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../migrations/0002_pagos_eventos.sql', import.meta.url), 'utf8'));
// Migración idempotente: correrla dos veces no rompe (IF NOT EXISTS).
db.exec(readFileSync(new URL('../migrations/0002_pagos_eventos.sql', import.meta.url), 'utf8'));
ok('S1 migración 0002 aplica 2 veces en SQLite real sin error', true);

const indices = db.prepare(
  "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='pagos_eventos_wompi'",
).all().map((r) => r.name);
ok('S2 índices reference_no_verificada y resultado/recibido existen',
   indices.includes('idx_pagos_eventos_reference_no_verificada')
   && indices.includes('idx_pagos_eventos_resultado_recibido'));

// Shim D1 sobre SQLite real.
const d1 = {
  prepare(sql) {
    return {
      _args: [],
      bind(...args) { this._args = args; return this; },
      async run() {
        const r = db.prepare(sql).run(...this._args);
        return { meta: { changes: Number(r.changes) } };
      },
      async first() { return db.prepare(sql).get(...this._args) ?? null; },
    };
  },
};

const SECRETO = 'secreto-de-prueba-no-real';
const AHORA = Date.UTC(2026, 11, 23, 12, 0, 0);
async function evento({ id = 'tx-sql-1', estado = 'APPROVED', monto = 4490000, ref = 'REF-SQL' } = {}) {
  const ts = AHORA / 1000;
  const checksum = (await sha256Hex(`${id}${estado}${monto}${ts}${SECRETO}`)).toUpperCase();
  return { event: 'transaction.updated', environment: 'prod', timestamp: ts,
    data: { transaction: { id, status: estado, reference: ref, amount_in_cents: monto } },
    signature: { properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'], checksum } };
}
const req = (body) => ({
  request: new Request('https://x.test/webhook', { method: 'POST', body: JSON.stringify(body) }),
  env: { WOMPI_EVENTS_SECRET: SECRETO, DB: d1 },
});

let efectos = 0;
const handler = crearHandlerWebhook({ ahora: () => AHORA, log: () => {},
  efecto: async () => { efectos++; } });
const e = await evento();
const r1 = await handler(req(e));
const r2 = await handler(req(e));
const filas = db.prepare('SELECT * FROM pagos_eventos_wompi').all();
ok('S3 handler+adaptador D1+SQLite: 1 fila procesada, duplicado sin 2.º efecto',
   r1.status === 200 && r2.status === 200 && efectos === 1 && filas.length === 1
   && filas[0].resultado === 'procesado' && filas[0].monto_centavos === 4490000
   && filas[0].reference_no_verificada === 'REF-SQL');

// Reclamo atómico real: fila en error se reclama una sola vez.
const almacen = crearAlmacenD1(d1);
db.prepare("UPDATE pagos_eventos_wompi SET resultado='error'").run();
const clave = filas[0].clave_evento;
const ahoraISO = new Date(AHORA).toISOString();
const corteISO = new Date(AHORA - 10 * 60_000).toISOString();
const [c1, c2] = await Promise.all([
  almacen.reclamar(clave, ahoraISO, corteISO),
  almacen.reclamar(clave, ahoraISO, corteISO),
]);
ok('S4 reclamo concurrente en SQLite: exactamente uno gana', c1 !== c2);

// CHECK reales de la migración.
let rechazoEstado = false, rechazoMonto = false, rechazoResultado = false;
try { db.prepare(`INSERT INTO pagos_eventos_wompi VALUES
  ('k1','tx','r','INVENTADO',100,1,'2026-12-23T00:00:00Z','procesando')`).run(); }
catch { rechazoEstado = true; }
try { db.prepare(`INSERT INTO pagos_eventos_wompi VALUES
  ('k2','tx','r','APPROVED',0,1,'2026-12-23T00:00:00Z','procesando')`).run(); }
catch { rechazoMonto = true; }
try { db.prepare(`INSERT INTO pagos_eventos_wompi VALUES
  ('k3','tx','r','APPROVED',100,1,'2026-12-23T00:00:00Z','otro')`).run(); }
catch { rechazoResultado = true; }
ok('S5 CHECK estado/monto/resultado rechazan valores inválidos',
   rechazoEstado && rechazoMonto && rechazoResultado);

console.log(`\n${pasadas}/${pasadas + falladas} PASS`);
process.exit(falladas ? 1 : 0);

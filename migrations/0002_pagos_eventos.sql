-- Migración 0002 (2026-12-23, autorizada por Jaime ítem 6): tabla de dedupe
-- del webhook Wompi en la D1 compartida producción/preview (jefq-asistente).
-- Aditiva: tabla nueva, sin PII, sin payload crudo, sin secretos.
-- reference_no_verificada: la reference NO viene firmada por Wompi
-- (properties = id, status, amount_in_cents); se guarda solo como pista
-- operativa y nunca como identidad ni prueba de pago.
CREATE TABLE IF NOT EXISTS pagos_eventos_wompi (
  clave_evento            TEXT PRIMARY KEY,
  transaccion_id          TEXT NOT NULL CHECK (length(transaccion_id) BETWEEN 1 AND 128),
  reference_no_verificada TEXT CHECK (reference_no_verificada IS NULL
                                      OR length(reference_no_verificada) <= 128),
  estado                  TEXT NOT NULL CHECK (estado IN
                            ('APPROVED', 'DECLINED', 'VOIDED', 'ERROR', 'PENDING')),
  monto_centavos          INTEGER NOT NULL CHECK (monto_centavos > 0),
  evento_ts               INTEGER NOT NULL,
  recibido_en             TEXT NOT NULL,
  resultado               TEXT NOT NULL CHECK (resultado IN ('procesando', 'procesado', 'error'))
);
CREATE INDEX IF NOT EXISTS idx_pagos_eventos_reference_no_verificada
  ON pagos_eventos_wompi (reference_no_verificada);
-- Para reclamo de atascados y purga por retención (decidir plazo con Jaime).
CREATE INDEX IF NOT EXISTS idx_pagos_eventos_resultado_recibido
  ON pagos_eventos_wompi (resultado, recibido_en);

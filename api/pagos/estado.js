// api/pagos/estado.js — Fuente de verdad del pago.
// Consulta DIRECTAMENTE a Wompi con la llave privada (solo servidor).
import { withSentry } from '../_sentry.js';
async function handler(req, res) {
  const reference = String((req.query || {}).reference || '').slice(0, 80);
  if (!/^JEFQ-[A-Z0-9]{6,40}$/.test(reference)) { return res.status(400).json({ error: 'Referencia inválida' }); }
  if (!reference) {
    return res.status(400).json({ error: 'Falta reference' });
  }
  const privateKey = process.env.WOMPI_PRIVATE_KEY;
  if (!privateKey) {
    return res.status(503).json({ error: 'Pagos no configurados' });
  }
  const base =
    process.env.WOMPI_ENV === 'production'
      ? 'https://production.wompi.co'
      : 'https://sandbox.wompi.co';
  let r;
  try {
    r = await fetch(`${base}/v1/transactions?reference=${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${privateKey}` }, signal: AbortSignal.timeout(8000),
    });
  } catch {
    return res.status(502).json({ error: 'No se pudo consultar el pago' });
  }
  if (!r.ok) {
    return res.status(502).json({ error: 'No se pudo consultar el pago' });
  }
  const data = await r.json().catch(() => ({}));
  // Solo transacciones de esta reference; si hubo varios intentos, el
  // APPROVED manda sobre un DECLINED/PENDING anterior de la misma reference.
  const propias = (data && Array.isArray(data.data) ? data.data : [])
    .filter((t) => t && t.reference === reference);
  const tx = propias.find((t) => t.status === 'APPROVED') || propias[0];
  if (!tx) {
    return res.status(404).json({ error: 'Pago no encontrado' });
  }
  return res.status(200).json({
    status: tx.status,
    amountInCents: tx.amount_in_cents,
    reference: tx.reference,
  });
}

export default withSentry(handler, 'api-pagos-estado');

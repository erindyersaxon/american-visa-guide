// Proof that a POST to /api/submit came from the FillOut webhook.
//
// The webhook sends a shared secret, either in an `x-webhook-secret` header or
// as `?secret=` on the webhook URL (FillOut lets you set either). It must match
// SUBMIT_WEBHOOK_SECRET in Vercel. Without this check anyone who found the URL
// could overwrite a member's timeline by posting their username.
import { timingSafeEqual } from 'node:crypto'

export function hasValidSecret(req, expected) {
  if (typeof expected !== 'string' || expected === '') return false
  const given = req.headers?.['x-webhook-secret'] ?? req.query?.secret
  if (typeof given !== 'string' || given === '') return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  // timingSafeEqual throws on different lengths; a length mismatch is a no.
  return a.length === b.length && timingSafeEqual(a, b)
}

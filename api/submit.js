import { escapeLike, normalizeFields, dropFutureMilestones, flattenListAnswers, fieldsToDrop, CONSTRAINT_FIELDS } from './_lib/submit-fields.js'

// Writes the row. If a CHECK constraint rejects it, drops the fields that
// constraint compares and tries again, so a typo in one date doesn't lose the
// whole submission. Every retry clears one constraint, so one try per
// constraint plus a last one is always enough. Returns { ok, dropped, error }.
const MAX_WRITES = Object.keys(CONSTRAINT_FIELDS).length + 1

async function writeRow(url, method, headers, payload) {
  const body = { ...payload }
  const dropped = []
  for (let attempt = 0; attempt < MAX_WRITES; attempt++) {
    const res = await fetch(url, { method, headers: { ...headers, 'Prefer': 'return=minimal' }, body: JSON.stringify(body) })
    if (res.ok) {
      if (dropped.length) console.warn(`submit: saved without ${dropped.join(', ')} (failed a date or format check)`)
      return { ok: true, dropped }
    }
    const error = await res.text()
    const fields = fieldsToDrop(error, body)
    if (!fields.length) return { ok: false, dropped, error }
    for (const f of fields) { delete body[f]; dropped.push(f) }
  }
  return { ok: false, dropped, error: 'Too many rejected fields' }
}
import { hasValidSecret } from './_lib/submit-auth.js'

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ status: 'ok' })
  }
  if (req.method !== 'POST') return res.status(405).end()

  // Same failure mode as api/data.js: a missing URL or key builds an invalid
  // request URL and throws deep inside fetch, reported as a 500. Say which
  // variable is unset instead. The values are never echoed, only their names.
  const missingEnv = [
    !process.env.NEXT_PUBLIC_SUPABASE_URL && 'NEXT_PUBLIC_SUPABASE_URL',
    !process.env.SUPABASE_SERVICE_ROLE_KEY && 'SUPABASE_SERVICE_ROLE_KEY',
    !process.env.SUBMIT_WEBHOOK_SECRET && 'SUBMIT_WEBHOOK_SECRET',
  ].filter(Boolean)

  if (missingEnv.length) {
    return res.status(503).json({
      error: 'Submission endpoint not configured',
      missing: missingEnv,
    })
  }

  // Only the FillOut webhook may write. See api/_lib/submit-auth.js.
  if (!hasValidSecret(req, process.env.SUBMIT_WEBHOOK_SECRET)) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  // Multi-select answers: joined for text columns, kept as arrays for jsonb
  // columns. See flattenListAnswers in api/_lib/submit-fields.js.
  const cleaned = flattenListAnswers(req.body)

  Object.assign(cleaned, normalizeFields(cleaned))
  Object.assign(cleaned, dropFutureMilestones(cleaned))

  const username = cleaned.username_raw?.trim?.() || null
  const baseHeaders = {
    'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY,
    'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  cleaned.submitted_at = new Date().toISOString()

  if (username) {
    cleaned.username_raw = username.toLowerCase()
    const checkRes = await fetch(
      `${supabaseUrl}/rest/v1/form_responses?username_raw=ilike.${encodeURIComponent(escapeLike(cleaned.username_raw))}&select=id,username_raw`,
      { headers: baseHeaders }
    )
    // ILIKE only narrows the search: PostgREST reads "*" as a wildcard and it
    // can't be escaped, so keep the row whose name is the same, whatever the case.
    const found = await checkRes.json()
    const existing = Array.isArray(found)
      ? found.filter(r => r.username_raw?.toLowerCase() === cleaned.username_raw)
      : []
    if (existing.length > 0) {
      const existingId = existing[0].id
      const updatePayload = Object.fromEntries(
        Object.entries(cleaned).filter(([_, v]) => v !== null && v !== undefined)
      )
      updatePayload.submitted_at = new Date().toISOString()
      const result = await writeRow(`${supabaseUrl}/rest/v1/form_responses?id=eq.${existingId}`, 'PATCH', baseHeaders, updatePayload)
      if (!result.ok) return res.status(500).json({ error: result.error })
      return res.status(200).json({ success: true, action: 'updated', dropped: result.dropped })
    } else {
      const result = await writeRow(`${supabaseUrl}/rest/v1/form_responses`, 'POST', baseHeaders, cleaned)
      if (!result.ok) return res.status(500).json({ error: result.error })
      return res.status(200).json({ success: true, action: 'inserted', dropped: result.dropped })
    }
  } else {
    const result = await writeRow(`${supabaseUrl}/rest/v1/form_responses`, 'POST', baseHeaders, cleaned)
    if (!result.ok) return res.status(500).json({ error: result.error })
    return res.status(200).json({ success: true, action: 'inserted', dropped: result.dropped })
  }
}

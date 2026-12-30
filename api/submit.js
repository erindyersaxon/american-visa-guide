import { escapeLike, normalizeFields, dropFutureMilestones, flattenListAnswers } from './_lib/submit-fields.js'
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
      const updateRes = await fetch(
        `${supabaseUrl}/rest/v1/form_responses?id=eq.${existingId}`,
        {
          method: 'PATCH',
          headers: { ...baseHeaders, 'Prefer': 'return=minimal' },
          body: JSON.stringify(updatePayload)
        }
      )
      if (!updateRes.ok) {
        const error = await updateRes.text()
        return res.status(500).json({ error })
      }
      return res.status(200).json({ success: true, action: 'updated' })
    } else {
      const insertRes = await fetch(
        `${supabaseUrl}/rest/v1/form_responses`,
        {
          method: 'POST',
          headers: { ...baseHeaders, 'Prefer': 'return=minimal' },
          body: JSON.stringify(cleaned)
        }
      )
      if (!insertRes.ok) {
        const error = await insertRes.text()
        return res.status(500).json({ error })
      }
      return res.status(200).json({ success: true, action: 'inserted' })
    }
  } else {
    const insertRes = await fetch(
      `${supabaseUrl}/rest/v1/form_responses`,
      {
        method: 'POST',
        headers: { ...baseHeaders, 'Prefer': 'return=minimal' },
        body: JSON.stringify(cleaned)
      }
    )
    if (!insertRes.ok) {
      const error = await insertRes.text()
      return res.status(500).json({ error })
    }
    return res.status(200).json({ success: true, action: 'inserted' })
  }
}

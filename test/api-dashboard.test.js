import { test } from 'node:test'
import assert from 'node:assert/strict'
import handler, { toMembers, officialDatasets } from '../api/dashboard.js'

const row = (o) => ({
  username_raw: 'Alice', submitted_at: '2026-10-01T00:00:00Z', dq_date: '2026-01-10',
  interview_letter: '2026-03-01T12:00:00+00:00', interview: '2026-04-01', interview_outcome: 'Approved',
  us_state: 'Texas', visa_category: 'CR1', notes: 'private note', submitter_email: 'a@example.com', ...o,
})

test('toMembers keeps the newest row per member and drops identifying fields', () => {
  const out = toMembers([row({ dq_date: '2026-02-01' }), row({ username_raw: ' alice ' }), row({ username_raw: 'Bob' })])
  assert.equal(out.length, 2)
  assert.equal(out[0].dq_date, '2026-02-01')
  assert.equal(out[0].interview_letter, '2026-03-01T12:00:00Z')
  for (const m of out) for (const k of ['username_raw', 'notes', 'submitter_email']) assert.ok(!(k in m), k)
})

test('toMembers flags refusals under 212(a)(4)', () => {
  const [a, b, c] = toMembers([
    row({ username_raw: 'a', interview_outcome: 'Refused', not_approved_reason: 'INA 212 (a)(4)' }),
    row({ username_raw: 'b', resolution_outcome: 'Refused as a public charge' }),
    row({ username_raw: 'c', interview_outcome: 'Refused', not_approved_reason: '221(g)' }),
  ])
  assert.deepEqual([a.public_charge, b.public_charge, c.public_charge], [true, true, false])
})

test('officialDatasets returns an empty series for each dataset when there are no rows', () => {
  const out = officialDatasets([])
  for (const k of ['london_monthly', 'i130_ir', 'uscis_median', 'uk_yearly', 'london_visa_categories']) assert.ok(k in out, k)
})

test('handler never returns member rows or usernames', async () => {
  const env = { ...process.env }
  const realFetch = globalThis.fetch
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon'
  globalThis.fetch = async (url) => ({
    ok: true, status: 200,
    json: async () => (String(url).includes('form_responses') ? [row({ username_raw: 'SecretUser' })] : []),
  })
  let status, body
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(s) { status = s; return this }, json(b) { body = b; return this }, end() { return this } }
  try { await handler({ method: 'GET' }, res) } finally { globalThis.fetch = realFetch; process.env = env }
  assert.equal(status, 200)
  assert.ok(!('members' in body.data) && !('member_rows' in body.data))
  const text = JSON.stringify(body)
  for (const s of ['SecretUser', 'private note', 'a@example.com']) assert.ok(!text.includes(s), s)
})

test('end_to_end takes the median of each member\'s own total, not the sum of step medians', async () => {
  const { runCalcs } = await import('../api/dashboard.js')
  const m = (u, a, b) => row({ username_raw: u, i130_approval: a, passport_in_hand: b, interview_expedited: false })
  const members = toMembers([
    m('a', '2025-01-01', '2025-04-11'), // 100 days
    m('b', '2025-01-01', '2025-07-20'), // 200 days
    m('c', '2025-01-01', '2025-10-28'), // 300 days
    m('d', '2025-01-01', '2029-01-01'), // over 3 years: left out
  ])
  const { out, errors } = runCalcs({ members, ...officialDatasets([]) })
  assert.equal(errors.end_to_end, undefined)
  const [e] = out.end_to_end
  assert.equal(e.n, 3)
  assert.equal(e.median_days, 200)
  assert.equal(typeof e.sum_of_step_medians, 'number')
})

test('handler still serves member charts when national_stats fails', async () => {
  const env = { ...process.env }
  const realFetch = globalThis.fetch
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon'
  globalThis.fetch = async (url) => (String(url).includes('national_stats')
    ? { ok: false, status: 401, text: async () => 'permission denied', json: async () => ({}) }
    : { ok: true, status: 200, json: async () => [row({ username_raw: 'x' })] })
  let status, body
  const res = { setHeader() {}, status(s) { status = s; return this }, json(b) { body = b; return this }, end() { return this } }
  try { await handler({ method: 'GET' }, res) } finally { globalThis.fetch = realFetch; process.env = env }
  assert.equal(status, 200)
  assert.ok('outcomes' in body.data)
  assert.ok(body.errors.national_stats)
})

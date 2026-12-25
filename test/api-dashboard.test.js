import { test } from 'node:test'
import assert from 'node:assert/strict'
import handler, { toMembers, officialDatasets } from '../api/dashboard.js'
import { registerCalcs } from '../api/_lib/dashboard-calcs.js'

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

test('a 212(f) travel ban refusal is counted apart from the visa pause', () => {
  const members = toMembers([
    row({ username_raw: 'a', interview_outcome: 'Not Approved', outcome_status: 'visa_pause', not_approved_reason: 'Ineligible under INA 212(f)' }),
    row({ username_raw: 'b', interview_outcome: 'Visa Pause', outcome_status: 'visa_pause' }),
    row({ username_raw: 'c', interview_outcome: 'Not Approved', outcome_status: 'cleared', not_approved_reason: 'INA 212(f)' }),
    row({ username_raw: 'd', interview_outcome: 'Not Approved', outcome_status: 'not_approved', not_approved_reason: 'INA 212(a)(4)' }),
  ])
  assert.deepEqual(members.map(m => m.travel_ban), [true, false, true, false])
  let calc
  registerCalcs({ calc: (id, c) => { if (id === 'outcomes') calc = c } })
  const by = Object.fromEntries(calc.fn(members).map(r => [r.outcome, r.members]))
  assert.equal(by['Refused under 212(f), travel ban'], 1)
  assert.equal(by['Held by the visa pause'], 1)
  assert.equal(by['221(g), later approved'], 1)
  assert.equal(by['Refused under 212(a)(4), public charge'], 1)
  assert.equal(Object.values(by).reduce((a, b) => a + b, 0), 4)
})

test('officialDatasets returns an empty series for each dataset when there are no rows', () => {
  const out = officialDatasets([])
  for (const k of ['london_monthly', 'i130_ir', 'uscis_median', 'uk_yearly', 'london_visa_categories']) assert.ok(k in out, k)
})

test('handler never returns member rows or usernames', async () => {
  const env = { ...process.env }
  const realFetch = globalThis.fetch
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'anon'
  globalThis.fetch = async (url) => ({
    ok: true, status: 200,
    json: async () => (String(url).includes('form_responses') ? [row({ username_raw: 'SecretUser' })] : []),
  })
  let status, body
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(s) { status = s; return this }, json(b) { body = b; return this }, end() { return this } }
  try { await handler({ method: 'GET' }, res) } finally { globalThis.fetch = realFetch; process.env = env }
  assert.equal(status, 200)
  assert.ok(!('members' in body.data) && !('member_rows' in body.data))
  assert.ok(!('tracker_waits' in body.data), 'one wait per member stays private')
  assert.ok('tracker_quarters' in body.data, 'the quarterly medians are still sent')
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
  assert.equal(e.margin_low, null, 'no margin under 10 members')
})

test('end_to_end gives a margin that redraws each letter batch together', async () => {
  const { runCalcs } = await import('../api/dashboard.js')
  // 6 batches a month apart, 4 members each, with totals spread inside each batch.
  const rows = []
  for (let b = 0; b < 6; b++) for (let k = 0; k < 4; k++) {
    const letter = new Date(Date.UTC(2025, 2 + b, 10, 13)).toISOString()
    const back = new Date(Date.UTC(2025, 4 + b, 1 + 3 * k)).toISOString().slice(0, 10)
    rows.push(row({ username_raw: `m${b}-${k}`, i130_approval: '2024-12-01', dq_date: '2025-01-15', interview_letter: letter,
      passport_in_hand: back, interview_expedited: false }))
  }
  const { out, errors } = runCalcs({ members: toMembers(rows), ...officialDatasets([]) })
  assert.equal(errors.end_to_end, undefined)
  const [e] = out.end_to_end
  assert.equal(e.n, 24)
  assert.equal(e.margin_groups, 6, 'one group per letter batch, not per member')
  assert.equal(e.margin_approximate, true, 'fewer than 10 batches')
  assert.ok(Number.isInteger(e.margin_low) && Number.isInteger(e.margin_high))
  assert.ok(e.margin_low <= e.median_days && e.median_days <= e.margin_high, `${e.margin_low} to ${e.margin_high} around ${e.median_days}`)
})

test('handler still serves member charts when national_stats fails', async () => {
  const env = { ...process.env }
  const realFetch = globalThis.fetch
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'anon'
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

test('regular drops and waits exclude transfers and expedites and use the shared window', async () => {
  const { runCalcs } = await import('../api/dashboard.js')
  const rows = Array.from({ length: 40 }, (_, i) => row({ id: i + 1, username_raw: 'm' + i, interview_expedited: false,
    dq_date: '2026-01-' + String(1 + i % 28).padStart(2, '0'), interview_letter: '2026-04-01T14:52:00+00:00', interview: '2026-05-20' }))
  const moved = row({ id: 414, username_raw: 'moved', interview_expedited: false, dq_date: '2026-02-04', interview_letter: '2026-12-07T12:30:00+00:00', interview: '2027-01-13' })
  const run = (r) => runCalcs({ members: toMembers(r), ...officialDatasets([]) }).out
  const expedited = row({ id: 415, username_raw: 'expedited', interview_expedited: true, dq_date: '2026-06-01', interview_letter: '2026-12-15T12:30:00+00:00' })
  const a = run(rows), b = run([moved, expedited, ...rows])
  assert.deepEqual(b.il_drops, a.il_drops)
  assert.deepEqual(b.phases.slice(4, 6), a.phases.slice(4, 6))
  assert.equal(b.key_stats.find(k => k.metric === 'expedited').value, 1)
  assert.deepEqual(run([]).il_since, [{last_drop: null, days_since: null}])
  assert.deepEqual(run([]).awaiting_total, [{total: 0}])

  const { londonIntervals } = await import('../api/_lib/phases.js')
  const iv = londonIntervals({ deduped: rows, standard: rows, now: new Date() })
  const ph = a.phases.find(p => p.label === 'DQ to interview letter')
  assert.deepEqual([ph.n, ph.median_days, ph.still_waiting], [iv.dq_to_il.n, iv.dq_to_il.median, iv.dq_to_il.censored])
  assert.equal(typeof ph.unaccounted, 'number')
  assert.equal(ph.unaccounted, iv.dq_to_il.unaccounted)
  assert.deepEqual([ph.window_days, ph.window_end], [iv.dq_to_il.window_days, iv.dq_to_il.window_end])
})

test('the dashboard groups airports and withholds states below 5 members', async () => {
  const { runCalcs } = await import('../api/dashboard.js')
  const at = (n, entry_location, us_state, t) => Array.from({ length: n }, (_, i) => row({ username_raw: t + i, entry_location, us_state }))
  const { out } = runCalcs({ members: toMembers([...at(8, 'Boston (BOS)', 'Texas', 'a'), ...at(2, 'Miami (MIA)', 'Florida', 'b'), ...at(1, 'Denver (DEN)', 'Georgia', 'c')]), ...officialDatasets([]) })
  assert.deepEqual(out.entry_airports, [{ airport: 'Boston (BOS)', members: 8 }, { airport: '2 other ports, fewer than 5 members each', members: 3, other: true }])
  assert.deepEqual(out.member_states, [{ state: 'Texas', members: 8 }, { state: 'Florida', members: null }, { state: 'Georgia', members: null }])
})

test('the dashboard counts a case two people reported once', async () => {
  const { toMembers } = await import('../api/dashboard.js');
  const out = toMembers([row({ case_id: 'case-1', medical: null }), row({ username_raw: 'Bob', case_id: 'case-1', medical: '2026-07-01' }), row({ username_raw: 'Cat' })]);
  assert.equal(out.length, 2);
  assert.equal(out[0].medical, '2026-07-01');
});

test('tracker_quarters leaves out the middle half below 10 members', async () => {
  // With 3 members, the median and quartiles are enough to work out every wait.
  const { runCalcs } = await import('../api/dashboard.js')
  const at = (n, approval, t) => Array.from({ length: n }, (_, i) => row({ username_raw: t + i,
    i130_priority_date: `2025-${String(1 + i % 9).padStart(2, '0')}-01`, i130_approval: approval }))
  const { out } = runCalcs({ members: toMembers([...at(10, '2026-02-10', 'a'), ...at(9, '2026-05-10', 'b')]), ...officialDatasets([]) })
  const [ten, nine] = out.tracker_quarters
  assert.deepEqual([ten.members, nine.members], [10, 9])
  assert.ok(ten.p25_months > 0 && ten.p75_months > ten.p25_months)
  assert.ok(nine.median_months > 0)
  assert.deepEqual([nine.p25_months, nine.p75_months], [null, null])
})

test('the dashboard margin for the letter wait is the one /api/data gives', async () => {
  const { default: dataHandler } = await import('../api/data.js')
  const { runCalcs } = await import('../api/dashboard.js')
  const day = (n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10)
  // Seven batches, 10 days apart, 6 members each.
  const rows = Array.from({ length: 42 }, (_, i) => {
    const b = Math.floor(i / 6)
    return { id: i + 1, case_id: null, username_raw: 'm' + i, submitted_at: '2026-10-01T00:00:00Z', update_type: 'New',
      embassy: 'London, United Kingdom', dq_date: day(b * 10 + i % 6), interview_letter: day(b * 10 + 60 + b * 3) + 'T12:00:00Z' }
  })
  const env = { ...process.env }, realFetch = globalThis.fetch
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'anon'
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => rows, text: async () => '' })
  let body
  const res = { setHeader() {}, status() { return this }, json(b) { body = b; return this }, end() { return this } }
  try { await dataHandler({ method: 'GET', query: { methods: '1' } }, res) } finally { globalThis.fetch = realFetch; process.env = env }
  const { groups, low, high, approximate } = body.methods.margins.dq_to_il
  assert.equal(groups, 7)
  assert.ok(low < high)
  const { out, errors } = runCalcs({ members: toMembers(rows), ...officialDatasets([]) })
  assert.equal(errors.letter_margin, undefined)
  assert.deepEqual(out.letter_margin, [{ groups, low, high, approximate }])
})

test('the dashboard gives no margin from fewer than 10 members', async () => {
  const { runCalcs } = await import('../api/dashboard.js')
  const day = (n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10)
  const rows = Array.from({ length: 6 }, (_, i) => row({ id: i + 1, username_raw: 'm' + i, dq_date: day(i * 10), interview_letter: day(i * 10 + 50 + i * 3) + 'T12:00:00Z', interview: null }))
  const { out } = runCalcs({ members: toMembers(rows), ...officialDatasets([]) })
  assert.deepEqual([out.letter_margin[0].low, out.letter_margin[0].high], [null, null])
})

test('each letter drop gives its middle wait, from at least 5 members', async () => {
  const { runCalcs } = await import('../api/dashboard.js')
  const rows = [60, 62, 64, 70, 75].map((w, i) => row({ id: i + 1, username_raw: 'm' + i, dq_date: new Date(Date.UTC(2026, 3, 1 - w)).toISOString().slice(0, 10), interview_letter: '2026-04-01T15:00:00Z', interview: null }))
  const waits = (r) => runCalcs({ members: toMembers(r), ...officialDatasets([]) }).out.il_drops.map(d => d.median_wait)
  assert.deepEqual(waits(rows), [64])
  assert.deepEqual(waits(rows.slice(1)), [null])
})

// GET /api/dashboard: every figure /data/dashboard draws, worked out here.
//
// Member records stay on the server. This reads London submissions and the
// official figures in national_stats, runs the calculations in
// _lib/dashboard-calcs.js, and returns their results only: counts, medians and
// the per-member points the other data pages already publish (no names,
// emails, notes or free-text answers).

import { registerCalcs } from './_lib/dashboard-calcs.js'
import { STATIC } from './_lib/dashboard-static.js'
import { TRANSFERRED_IN, onePerCase } from './_lib/phases.js'
import d3 from './_lib/d3-lite.js'

// Inputs and intermediate steps that hold one row per member: never sent.
// tracker_waits holds one wait per member; only its quarterly medians are sent.
const PRIVATE = new Set(['members', 'member_rows', 'tracker_waits'])

const MEMBER_COLUMNS = [
  'id', 'case_id', 'username_raw', 'submitted_at',
  'dq_date', 'interview_letter', 'i130_priority_date', 'i130_approval', 'sent_to_dos',
  'nvc_welcome_letter', 'nvc_fees_paid', 'nvc_docs_submitted', 'medical', 'interview',
  'interview_expedited', 'interview_change_type', 'new_interview_at',
  'interview_outcome', 'resolution_outcome', 'not_approved_reason', 'outcome_status',
  'passport_delivery_method', 'passport_in_hand', 'visa_approval_date',
  'entry_location', 'us_state', 'visa_category',
]

// Same test as /api/data: a refusal whose answers cite INA 212(a)(4).
const PUBLIC_CHARGE = /212\s*\(\s*a\s*\)\s*\(\s*4\s*\)|public charge/i
// And the same test for a refusal under the travel ban, INA 212(f).
const TRAVEL_BAN = /212\s*\(\s*f\s*\)|travel ban/i

const iso = (v) => (v ? new Date(v).toISOString().slice(0, 19) + 'Z' : null)

// One row per member: their latest submission, keyed on the trimmed,
// lower-cased username, with a shared case counted once, as /api/data does. Rows arrive newest first.
export function toMembers(rows) {
  const seen = new Set(), out = []
  const latest = rows.filter(r => {
    const key = String(r.username_raw ?? '').trim().toLowerCase()
    return key && !seen.has(key) && seen.add(key)
  })
  for (const r of onePerCase(latest)) {
    out.push({
      dq_date: r.dq_date, interview_letter: iso(r.interview_letter),
      i130_priority_date: r.i130_priority_date, i130_approval: r.i130_approval, sent_to_dos: r.sent_to_dos,
      nvc_welcome_letter: r.nvc_welcome_letter, nvc_fees_paid: r.nvc_fees_paid,
      nvc_docs_submitted: r.nvc_docs_submitted, medical: r.medical, interview: r.interview,
      interview_expedited: r.interview_expedited === true, transferred: TRANSFERRED_IN.has(r.id),
      interview_change_type: r.interview_change_type, new_interview_at: iso(r.new_interview_at),
      has_outcome: r.interview_outcome != null, outcome_status: r.outcome_status,
      public_charge: PUBLIC_CHARGE.test([r.interview_outcome, r.resolution_outcome, r.not_approved_reason].filter(Boolean).join(' ')),
      travel_ban: TRAVEL_BAN.test([r.interview_outcome, r.resolution_outcome, r.not_approved_reason].filter(Boolean).join(' ')),
      passport_delivery_method: r.passport_delivery_method, passport_in_hand: r.passport_in_hand,
      visa_approval_date: r.visa_approval_date, entry_location: r.entry_location,
      us_state: r.us_state, visa_category: r.visa_category,
    })
  }
  return out
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const parts = (s) => { const [y, m] = String(s).slice(0, 10).split('-').map(Number); return { y, m } }
const quarterLabel = (s) => {
  const { y, m } = parts(s)
  const e = new Date(Date.UTC(y, m + 1, 1))
  return `${MON[m - 1]}–${MON[e.getUTCMonth()]} ${e.getUTCFullYear()}`
}
const int = (v) => (v == null ? null : Math.round(+v))

// Group national_stats rows by period, then pick named series: the same
// shapes the dashboard's SQL queries returned.
function pivot(rows, source, periodType) {
  const by = new Map()
  for (const r of rows) {
    if (r.source !== source || r.period_type !== periodType) continue
    if (!by.has(r.period_start)) by.set(r.period_start, { start: r.period_start, label: r.period_label, s: {} })
    by.get(r.period_start).s[r.series] = r.value
  }
  return [...by.values()].sort((a, b) => (a.start < b.start ? -1 : 1))
}

const CATEGORY_OF = {
  london_ir1: [1, 'Husbands and wives of US citizens (CR1, IR1)'], london_cr1: [1, 'Husbands and wives of US citizens (CR1, IR1)'],
  london_ir5: [2, 'Parents of US citizens (IR5)'],
  london_ir2: [3, 'Children under 21 of US citizens (IR2, CR2)'], london_cr2: [3, 'Children under 21 of US citizens (IR2, CR2)'],
  london_f1: [4, 'Other relatives in the F1 to F4 queues'], london_f2a: [4, 'Other relatives in the F1 to F4 queues'],
  london_fx: [4, 'Other relatives in the F1 to F4 queues'], london_f2b: [4, 'Other relatives in the F1 to F4 queues'],
  london_f3: [4, 'Other relatives in the F1 to F4 queues'], london_f4: [4, 'Other relatives in the F1 to F4 queues'],
}

export function officialDatasets(rows) {
  const has = (p, keys) => keys.some(k => p.s[k] != null)
  const q = pivot(rows, 'uscis_i130_quarterly', 'quarter')
  const fq = (p) => 'FY20' + String(p.label).slice(2)

  const london_monthly = pivot(rows, 'state_iv_issuances', 'month').map(p => ({
    month: String(p.start).slice(0, 7),
    spouse_visas: int(p.s.london_spouse_total), ir1: int(p.s.london_ir1), cr1: int(p.s.london_cr1),
  }))
  const i130_ir = q.filter(p => has(p, ['ir_received', 'ir_approved', 'ir_denied'])).map(p => ({
    quarter: quarterLabel(p.start), fiscal_quarter: fq(p),
    received: int(p.s.ir_received), approved: int(p.s.ir_approved), denied: int(p.s.ir_denied),
  }))
  const i130_office = q.filter(p => has(p, ['scops_pending', 'fod_pending', 'scops_received', 'fod_received'])).map(p => ({
    quarter: quarterLabel(p.start), fiscal_quarter: fq(p),
    pending_service_centers: int(p.s.scops_pending), pending_field_offices: int(p.s.fod_pending),
    pending: int(p.s.scops_pending) + int(p.s.fod_pending),
    received_service_centers: int(p.s.scops_received), received_field_offices: int(p.s.fod_received),
  }))
  const uscis_median = rows
    .filter(r => r.source === 'uscis_i130_quarterly' && r.series === 'ir_median_months')
    .sort((a, b) => (a.period_start < b.period_start ? -1 : 1))
    .map(r => ({ fiscal_quarter: r.period_label, quarter_start: String(r.period_start).slice(0, 10), median_months: +r.value }))
  const uk_yearly = pivot(rows, 'ohss_yearbook', 'fiscal_year').map(p => ({
    fiscal_year: String(parts(p.start).y + 1),
    uk_born_green_cards: int(p.s.uk_born_new_green_cards), uk_born_new_citizens: int(p.s.uk_born_naturalized),
    all_green_cards: int(p.s.all_new_green_cards), all_new_citizens: int(p.s.all_naturalized),
  }))

  const cats = new Map()
  for (const r of rows) {
    const c = CATEGORY_OF[r.series]
    if (!c || r.source !== 'state_iv_issuances' || r.period_type !== 'month') continue
    const e = cats.get(c[1]) || { ord: c[0], who_the_visa_is_for: c[1], sum: 0, min: r.period_start, max: r.period_start }
    e.sum += +r.value
    if (r.period_start < e.min) e.min = r.period_start
    if (r.period_start > e.max) e.max = r.period_start
    cats.set(c[1], e)
  }
  const longMonth = (s) => { const { y, m } = parts(s); return `${MONTH[m - 1]} ${y}` }
  const london_visa_categories = [...cats.values()].sort((a, b) => a.ord - b.ord).map(e => ({
    who_the_visa_is_for: e.who_the_visa_is_for, all_london: Math.round(e.sum),
    from_month: longMonth(e.min), to_month: longMonth(e.max),
  }))

  return { london_monthly, i130_ir, i130_office, uscis_median, uk_yearly, london_visa_categories }
}

// Run every calculation whose inputs are ready, until none is left. A
// calculation that throws is reported by name and leaves its charts empty.
export function runCalcs(inputs) {
  const calcs = new Map()
  registerCalcs({ calc: (id, spec) => calcs.set(id, spec) }, d3)
  const out = { ...inputs }, errors = {}
  for (let progress = true; progress;) {
    progress = false
    for (const [id, spec] of calcs) {
      if (id in out || id in errors || !spec.inputs.every(i => i in out)) continue
      try { out[id] = spec.fn(...spec.inputs.map(i => out[i])) } catch (e) { errors[id] = String(e && e.message || e) }
      progress = true
    }
  }
  for (const id of calcs.keys()) if (!(id in out) && !(id in errors)) errors[id] = 'missing input'
  return { out, errors }
}

async function rest(url, key, path) {
  const r = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  })
  if (!r.ok) throw new Error(`${path.split('?')[0]}: ${r.status} ${await r.text()}`)
  return r.json()
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
  const missing = [
    !SUPABASE_URL && 'NEXT_PUBLIC_SUPABASE_URL',
    !SUPABASE_KEY && 'SUPABASE_SERVICE_ROLE_KEY',
  ].filter(Boolean)
  if (missing.length) return res.status(503).json({ error: 'Data source not configured', missing })

  // Member data is required. If national_stats fails, member charts still
  // draw and the official charts show their own error.
  let memberRows, statRows, statError = null
  try {
    ;[memberRows, statRows] = await Promise.all([
      rest(SUPABASE_URL, SUPABASE_KEY,
        `form_responses?embassy=eq.London%2C%20United%20Kingdom&select=${MEMBER_COLUMNS.join(',')}&order=submitted_at.desc&limit=10000`),
      rest(SUPABASE_URL, SUPABASE_KEY,
        'national_stats?source=in.(state_iv_issuances,uscis_i130_quarterly,ohss_yearbook)&select=source,series,period_type,period_start,period_label,value&limit=10000')
        .catch((e) => { statError = String(e.message || e); return null }),
    ])
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) })
  }

  const official = statRows ? officialDatasets(statRows) : {}
  const { out, errors } = runCalcs({ members: toMembers(memberRows), ...official, ...STATIC })
  if (statError) errors.national_stats = statError
  const data = Object.fromEntries(Object.entries(out).filter(([k]) => !PRIVATE.has(k)))

  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600')
  return res.status(200).json({ generated_at: new Date().toISOString(), data, errors })
}

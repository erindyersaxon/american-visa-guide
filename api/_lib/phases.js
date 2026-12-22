// Robust statistics shared by /api/data: the signature intervals and the
// per-phase list. ES module; the leading underscore keeps Vercel from
// deploying this file as an endpoint.
// Spec: docs/superpowers/specs/2026-10-25-data-phase-cards-design.md

// Days between two dates, counted on the calendar. interview_letter is a
// timestamp: subtracting it from a date and rounding made every letter sent
// after midday a day longer to arrive, and its interview a day sooner.
const dayOf = (v) => Date.parse((typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : new Date(v).toISOString()).slice(0, 10))
// Two people can report one case, such as a petitioner and a beneficiary. Rows
// with the same case_id, set by hand, count once: the newest row, with its
// blanks filled from the older ones. Expects one row per username.
export function onePerCase(rows) {
  const at = r => new Date(r.submitted_at).getTime() || 0
  const groups = new Map()
  for (const r of rows) if (r.case_id) groups.set(r.case_id, [...(groups.get(r.case_id) || []), r])
  const merged = new Map()
  for (const [id, g] of groups) {
    const [newest, ...older] = g.sort((a, b) => at(b) - at(a))
    const out = { ...newest }
    for (const r of older) for (const k of Object.keys(r)) out[k] ??= r[k]
    merged.set(id, out)
  }
  const seen = new Set()
  return rows.flatMap(r => {
    if (!r.case_id) return [r]
    if (seen.has(r.case_id)) return []
    seen.add(r.case_id)
    return [merged.get(r.case_id)]
  })
}

export const daysBetween = (a, b) => (a && b ? Math.round((dayOf(b) - dayOf(a)) / 864e5) : null)

// Cases that moved to London from another embassy. Their DQ date and wait
// belong to the first post's queue, so they count as members but never as
// a London drop or a London wait. Row 414: DQ 4 February 2026 at the first
// post, moved to London August 2026, letter 7 December 2026 (CLINIC v. Rubio
// update, Step 2). Add a row here only when its notes record the transfer.
export const TRANSFERRED_IN = new Set([414])

// Robust summary for the signature intervals: median, IQR and p90, plus the
// NCHS-derived display flags (suppress the statistic below n=10, warn below
// n=30). Percentiles use linear interpolation, matching Postgres
// percentile_cont. Means are deliberately not exposed here. The interval
// distributions are right-skewed and a mean is dragged by the long tail.
// min is the shortest gap that counts: 1 day, or 0 for a same-day step.
export const robustStats = (arr, min = 1) => {
  const valid = arr.filter(n => n !== null && n >= min).sort((a, b) => a - b)
  const n = valid.length
  if (!n) return { n: 0, median: null, p25: null, p75: null, p90: null,
                   min: null, max: null, suppressed: true, small_sample: true }
  const q = (p) => {
    const idx = (n - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx)
    return Math.round(valid[lo] + (valid[hi] - valid[lo]) * (idx - lo))
  }
  return { n, median: q(0.5), p25: q(0.25), p75: q(0.75), p90: q(0.9),
           min: valid[0], max: valid[n - 1],
           suppressed: n < 10, small_sample: n < 30 }
}

// Headline interval over a rolling window, cohorted by milestone date rather
// than by record insertion. Starts at 180 days and widens automatically until
// the completed count clears the stability floor; window_days reports the
// width actually used so the UI can surface it.
const FLOOR = 30
const WINDOWS = [180, 270, 365, 545, 730, Infinity]
export const rollingWindow = (rows, cohortField, valueFn, filterFn, now, windows = WINDOWS, min = 1) => {
  for (const days of windows) {
    // In UTC, so a clock change can't move a case in or out of the window
    const cutoff = days === Infinity ? null : new Date(now.getTime() - days * 864e5)
    const vals = rows
      .filter(r => filterFn(r) && r[cohortField] &&
        (days === Infinity || new Date(r[cohortField]) >= cutoff))
      .map(valueFn).filter(v => v !== null && v >= min)
    if (vals.length >= FLOOR || days === Infinity)
      return { ...robustStats(vals, min), window_days: days === Infinity ? null : days }
  }
}

// The two waits London's letters control. Letters come in batches with gaps of
// months, so a window that ends today runs out of cases when London goes
// quiet, widens, and moves the median with no new data. This one ends at the
// latest start date that has finished (for DQ to letter, the latest DQ date a
// letter has reached) and starts at 90 days. window_end reports that date.
const batchWindow = (rows, from, to) => {
  const done = rows.filter(r => r[from] && r[to] && daysBetween(r[from], r[to]) > 0)
  if (!done.length) return { ...robustStats([]), window_days: null, window_end: null }
  const end = new Date(Math.max(...done.map(r => dayOf(r[from]))))
  return {
    ...rollingWindow(done, from, r => daysBetween(r[from], r[to]), () => true, end, [90, ...WINDOWS]),
    window_end: end.toISOString().slice(0, 10),
  }
}

// The headline intervals, shared by /api/data and /api/dashboard. deduped is
// one row per member; standard leaves out expedited and transferred cases.
// Each row needs passport_from and next_interview (the current interview).
export const londonIntervals = ({ deduped, standard, now = new Date() }) => {
  const dq = batchWindow(standard, 'dq_date', 'interview_letter')
  const il = batchWindow(standard, 'interview_letter', 'interview')
  const back = rollingWindow(deduped, 'passport_from',
    r => daysBetween(r.passport_from, r.passport_in_hand),
    r => r.passport_from && r.passport_in_hand, now)
  // A DQ date on or before the latest one a letter has reached was covered by
  // a past batch: that member most likely has a letter and hasn't logged it.
  const passed = (r) => dq.window_end && dayOf(r.dq_date) <= dayOf(dq.window_end)
  const since = (end, days) => (days == null ? -Infinity : dayOf(end) - days * 864e5)
  return {
    dq_to_il: { ...dq,
      censored: standard.filter(r => r.dq_date && !r.interview_letter && !passed(r) && !r.interview && !laterThan('interview_letter', r)).length,
      // Covered by a past batch, in the window, with nothing logged since. They
      // may have a letter or still be waiting: we can't tell, so we publish them.
      unaccounted: standard.filter(r => r.dq_date && !r.interview_letter && passed(r) && !r.interview && !laterThan('interview_letter', r) &&
        dayOf(r.dq_date) >= since(dq.window_end, dq.window_days)).length },
    il_to_interview: { ...il,
      censored: standard.filter(r => r.interview_letter && !r.interview && !r.next_interview && !laterThan('next_interview', r) &&
        dayOf(r.interview_letter) >= since(il.window_end, il.window_days)).length },
    // Not a queue: most of these members never came back to log the date.
    interview_to_passport: { ...back,
      censored: deduped.filter(r => r.passport_from && !r.passport_in_hand && dayOf(r.passport_from) <= now.getTime() &&
        dayOf(r.passport_from) >= since(now, back.window_days)).length,
      censored_label: 'passport not reported' },
  }
}

// The wait from DQ to interview letter, by the federal fiscal quarter of the
// DQ date. The fiscal year starts on 1 October, so Oct–Dec 2025 is FY2026 Q1,
// as USCIS and the State Department count it. Each member falls in one
// quarter. A quarter is complete once a regular batch has reached a DQ date
// on or after its last day; before that, only the quickest cases have letters,
// so its median would look too short and is withheld. Quarters with fewer
// than 5 members are left out, and the median needs 10 letters.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const dqQuarters = ({ standard, intervals, now = new Date() }) => {
  const reached = intervals.dq_to_il.window_end ? dayOf(intervals.dq_to_il.window_end) : -Infinity
  const quarters = new Map()
  for (const r of standard) {
    if (!r.dq_date || dayOf(r.dq_date) > now.getTime()) continue
    const d = new Date(dayOf(r.dq_date)), y = d.getUTCFullYear(), m0 = Math.floor(d.getUTCMonth() / 3) * 3
    const key = `${y}-${String(m0 + 1).padStart(2, '0')}`
    if (!quarters.has(key)) quarters.set(key, { y, m0, rows: [] })
    quarters.get(key).rows.push(r)
  }
  return [...quarters.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([key, { y, m0, rows }]) => {
    if (rows.length < SMALL_COUNT) return []
    const fq = { 9: 1, 0: 2, 3: 3, 6: 4 }[m0]
    const last = Date.UTC(y, m0 + 3, 0)
    const complete = reached >= last
    const waits = rows.map(r => daysBetween(r.dq_date, r.interview_letter)).filter(d => d !== null && d > 0)
    const s = robustStats(waits)
    const show = complete && !s.suppressed
    return [{
      quarter: `${MONTHS[m0]}–${MONTHS[m0 + 2]} ${y}`, quarter_start: `${key}-01`,
      fiscal_year: fq === 1 ? y + 1 : y, fiscal_quarter: fq,
      members: rows.length, letters: waits.length,
      no_letter: rows.filter(r => !r.interview_letter && !r.interview && !laterThan('interview_letter', r)).length,
      complete, median_days: show ? s.median : null, p25_days: show ? s.p25 : null, p75_days: show ? s.p75 : null,
    }]
  })
}

// Counts of members by place. A count below 5 can single out a family, so it
// becomes null. If only one is hidden the total would give it away, so the
// next smallest is hidden too.
export const SMALL_COUNT = 5
export const withholdSmall = (counts) => {
  const asc = Object.entries(counts).sort((a, b) => a[1] - b[1])
  const total = asc.reduce((n, [, v]) => n + v, 0)
  let hide = asc.filter(([, v]) => v < SMALL_COUNT).length
  if (hide === 1 && asc.length > 1) hide = 2
  const hidden = new Set(asc.slice(0, hide).map(([k]) => k))
  return {
    counts: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, hidden.has(k) ? null : v])),
    total, withheld: hide, withheld_total: asc.slice(0, hide).reduce((n, [, v]) => n + v, 0),
  }
}

// Wait times by phase, in display order (spec §3). Phases whose numbers the
// signature intervals already publish copy them, so a card and a headline
// stat can never disagree. Caps leave out very long gaps. Some are typing
// mistakes and some may be real, so over_limit counts them.
// sameDay steps can start and finish on one day (many members pay NVC's fees
// the day the welcome letter arrives), so a gap of 0 counts. On the others a
// gap of 0 is an entry error. Negative gaps never count.
export const GROUPS = [
  { key: 'nvc', label: 'NVC' },
  { key: 'waiting', label: 'Waiting for your interview' },
  { key: 'interview', label: 'Interview stage' },
  { key: 'after', label: 'After the interview' },
]

export const PHASES = [
  { key: 'approval_to_welcome', group: 'nvc', label: 'I-130 approval → NVC welcome letter', from: 'i130_approval', to: 'nvc_welcome_letter', rows: 'deduped', cap: 90, sameDay: true },
  { key: 'welcome_to_fees', group: 'nvc', label: 'Welcome letter → fees paid', from: 'nvc_welcome_letter', to: 'nvc_fees_paid', rows: 'deduped', cap: 90, sameDay: true },
  { key: 'fees_to_docs', group: 'nvc', label: 'Fees paid → documents submitted', from: 'nvc_fees_paid', to: 'nvc_docs_submitted', rows: 'deduped', cap: 180, sameDay: true },
  { key: 'docs_to_dq', group: 'nvc', label: 'Documents submitted → DQ', from: 'nvc_docs_submitted', to: 'dq_date', rows: 'deduped', cap: 180, sameDay: true },
  { key: 'dq_to_il', group: 'waiting', label: 'DQ → interview letter', source: 'intervals' },
  { key: 'il_to_interview', group: 'waiting', label: 'Interview letter → interview', source: 'intervals' },
  { key: 'il_to_medical', group: 'interview', label: 'Interview letter → medical', from: 'interview_letter', to: 'medical', rows: 'standard', cap: 180 },
  // to the member's current interview: after a reschedule, `interview` keeps the cancelled date
  { key: 'medical_to_interview', group: 'interview', label: 'Medical → interview', from: 'medical', to: 'next_interview', rows: 'standard', cap: 60 },
  { key: 'interview_to_passport', group: 'after', label: 'Interview → passport back', source: 'intervals' },
]

// The median, not rounded.
const middle = (values) => {
  const v = [...values].sort((a, b) => a - b), i = (v.length - 1) / 2
  return (v[Math.floor(i)] + v[Math.ceil(i)]) / 2
}

// London sends letters in batches. Letters no more than 2 days apart are one
// batch. Oldest batch first; expects rows that have a letter.
export const letterBatches = (rows) => {
  const at = r => new Date(r.interview_letter).getTime()
  const batches = []
  for (const r of [...rows].sort((a, b) => at(a) - at(b))) {
    const last = batches[batches.length - 1]
    if (last && at(r) - at(last[last.length - 1]) <= 2 * 864e5) last.push(r)
    else batches.push([r])
  }
  return batches
}

// The batches to list as London drops. A lone letter stored with no time (UTC
// midnight) at the start of the record shows one member's date, not a drop that
// anyone else confirms, and it gives the next drop a false gap. Only the oldest
// end is trimmed: the first report of a new drop can look the same.
export const listedBatches = (rows) => {
  const batches = letterBatches(rows)
  const unconfirmed = b => b.length === 1 && new Date(b[0].interview_letter).getTime() % 864e5 === 0
  const first = batches.findIndex(b => !unconfirmed(b))
  return first < 0 ? [] : batches.slice(first)
}

// Row -> a key shared by everyone in its letter batch.
export const batchKeys = (standard) => {
  const keys = new Map()
  for (const b of letterBatches(standard.filter(r => r.interview_letter)))
    for (const r of b) keys.set(r, `batch ${new Date(b[0].interview_letter).toISOString()}`)
  return keys
}

// Members whose dates one London decision set are not independent, so margins
// redraw them together (uncertainty.js). This says what they share, by step.
const BY_BATCH = ['dq_to_il', 'il_to_interview', 'il_to_medical', 'medical_to_interview']
export const groupType = (key) =>
  BY_BATCH.includes(key) ? 'letter batch' : key === 'interview_to_passport' ? 'interview date' : 'member'

// The members behind each published median, as { days, group }. A test holds
// these to the same n, median and middle half as buildPhases.
const INTERVAL_STEPS = {
  dq_to_il: { from: 'dq_date', to: 'interview_letter', rows: 'standard' },
  il_to_interview: { from: 'interview_letter', to: 'interview', rows: 'standard' },
  interview_to_passport: { from: 'passport_from', to: 'passport_in_hand', rows: 'deduped' },
}
export const phaseCases = ({ deduped, standard, intervals, phases, now = new Date() }) => {
  const keys = batchKeys(standard)
  return Object.fromEntries(PHASES.map(ph => {
    const { from, to, rows } = INTERVAL_STEPS[ph.key] || ph
    const { window_days } = phases.find(p => p.key === ph.key)
    const end = new Date(intervals[ph.key]?.window_end || now).getTime()
    const start = window_days == null ? -Infinity : end - window_days * 864e5
    const type = groupType(ph.key)
    const cases = (rows === 'standard' ? standard : deduped).flatMap((r, i) => {
      const days = daysBetween(r[from], r[to])
      if (days === null || days < (ph.sameDay ? 0 : 1) || days > (ph.cap ?? Infinity) || new Date(r[from]).getTime() < start) return []
      const own = `member ${r.id ?? i}`
      return [{ days, group: type === 'letter batch' ? keys.get(r) || own : type === 'interview date' ? String(r[from]).slice(0, 10) : own }]
    })
    return [ph.key, cases]
  }))
}

// The middle wait from DQ to letter in one batch, null under 5 members.
const BATCH_MIN = 5
export const batchWait = (batch) => {
  const waits = batch.map(r => daysBetween(r.dq_date, r.interview_letter)).filter(d => d !== null && d > 0)
  return waits.length < BATCH_MIN ? null : middle(waits)
}

// How the DQ to letter median has done. For each letter batch, rebuild the
// median from letters sent before it, as the site would have shown it the day
// before, and compare it with the batch's own median. Within a day is the same.
const BACKTEST_PRIOR = 10
const BACKTEST_MIN = 5
export const letterBacktest = (standard) => {
  const wait = r => daysBetween(r.dq_date, r.interview_letter)
  const batches = letterBatches(standard.filter(r => r.dq_date && r.interview_letter && wait(r) > 0))
  const results = batches.flatMap((batch, i) => {
    if (batch.length < BATCH_MIN) return []
    const said = batchWindow(batches.slice(0, i).flat(), 'dq_date', 'interview_letter')
    if (said.n < BACKTEST_PRIOR) return []
    const waits = batch.map(wait)
    return [{ date: new Date(batch[0].interview_letter).toISOString().slice(0, 10), miss: middle(waits) - said.median,
      members: waits.length, inside: waits.filter(d => d >= said.p25 && d <= said.p75).length }]
  })
  if (results.length < BACKTEST_MIN) return null
  const sum = (f) => results.reduce((n, r) => n + f(r), 0)
  return {
    batches: results.length,
    longer: results.filter(r => r.miss >= 1).length,
    same: results.filter(r => Math.abs(r.miss) < 1).length,
    shorter: results.filter(r => r.miss <= -1).length,
    typical_miss_days: middle(results.map(r => Math.abs(r.miss))),
    members: sum(r => r.members), in_middle_half: sum(r => r.inside),
    first_batch: results[0].date, last_batch: results[results.length - 1].date,
  }
}

const FIELDS = ['median', 'p25', 'p75', 'n', 'window_days', 'suppressed', 'small_sample']

// Milestones in process order. A member who has recorded any milestone after a
// step's end has moved on, even if they skipped filling in that end date.
const MILESTONES = ['i130_approval', 'nvc_welcome_letter', 'nvc_fees_paid', 'nvc_docs_submitted',
  'dq_date', 'interview_letter', 'medical', 'next_interview', 'passport_in_hand']

function laterThan(to, r) {
  return MILESTONES.slice(MILESTONES.indexOf(to) + 1).some(f => r[f])
}

// Members whose step started inside the window used but who haven't reached its end
// or anything after it: the counted medians only see finished cases, so readers need
// to see who is still waiting.
const stillWaiting = (rows, from, to, windowDays, now) => {
  const cutoff = windowDays == null ? null : new Date(now.getTime() - windowDays * 864e5)
  return rows.filter(r => r[from] && !r[to] && !laterThan(to, r) &&
    (windowDays == null || new Date(r[from]) >= cutoff)).length
}

export const buildPhases = ({ deduped, standard, intervals }, { now = new Date() } = {}) =>
  PHASES.map(ph => {
    let stats, waiting = null, overLimit = null
    if (ph.source === 'intervals') {
      stats = intervals[ph.key]
      // a labelled count (e.g. 'passport not reported') isn't about waiting: leave it out
      waiting = stats && !stats.censored_label ? stats.censored ?? null : null
    } else {
      const rows = ph.rows === 'standard' ? standard : deduped
      const gap = r => daysBetween(r[ph.from], r[ph.to])
      const min = ph.sameDay ? 0 : 1
      const valid = r => {
        if (!r[ph.from] || !r[ph.to]) return false
        const d = gap(r)
        return d !== null && d >= min && d <= ph.cap
      }
      stats = rollingWindow(rows, ph.from, gap, valid, now, WINDOWS, min)
      waiting = stillWaiting(rows, ph.from, ph.to, stats.window_days, now)
      const cutoff = stats.window_days == null ? null : new Date(now.getTime() - stats.window_days * 864e5)
      overLimit = rows.filter(r => r[ph.from] && r[ph.to] && gap(r) > ph.cap && (!cutoff || new Date(r[ph.from]) >= cutoff)).length
    }
    const out = { key: ph.key, group: ph.group, label: ph.label }
    for (const f of FIELDS) out[f] = stats ? stats[f] : null
    out.still_waiting = waiting
    out.unaccounted = ph.key === 'dq_to_il' ? stats?.unaccounted ?? null : null
    out.over_limit = overLimit
    return out
  })

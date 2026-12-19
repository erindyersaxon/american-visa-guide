// FAIR export helpers: turn the public /api/data response into documented CSV
// tables, and build citation metadata (schema.org JSON-LD, CITATION text) from
// scripts/fair/metadata.json. Pure functions only; the CLI scripts do the I/O.

import { officialColumn } from './official-columns.mjs'
import { groupType } from '../../api/_lib/phases.js'

// Counts below this are blanked in tables that place members somewhere
// (US state, port of entry). Small cells in a geographic breakdown can single
// out one family when read alongside dates they posted elsewhere.
export const SMALL_CELL = 5

// ---------- CSV ----------

const cell = (v) => {
  if (v === null || v === undefined) return ''
  const s = String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export const toCsv = (columns, rows) =>
  [columns.map(c => c.name), ...rows.map(r => columns.map(c => r[c.name]))]
    .map(line => line.map(cell).join(','))
    .join('\r\n') + '\r\n'

// ---------- Table schemas ----------
// Each column: name, type (integer | number | boolean | date | string), unit, description.
// The data dictionary is generated from these, so a column can't ship undocumented.

const D = 'days'
const col = (name, type, description, unit = '') => ({ name, type, unit, description })

const STAT_COLS = [
  col('n', 'integer', 'Completed cases counted (members who reported both dates).', 'cases'),
  col('median_days', 'integer', 'Median days between the two milestones. Blank when n < 10.', D),
  col('p25_days', 'integer', '25th percentile (linear interpolation). Blank when n < 10.', D),
  col('p75_days', 'integer', '75th percentile (linear interpolation). Blank when n < 10.', D),
  col('window_days', 'integer', 'Width of the window used, by start milestone date. It counts back from the export date, except for dq_to_il and il_to_interview, which count back from window_end in intervals.csv. Blank means all time.', D),
  col('suppressed', 'boolean', 'true when n < 10; statistics are withheld.'),
  col('small_sample', 'boolean', 'true when n < 30; read with caution.'),
]

const GROUP_COLS = [
  col('groups', 'integer', 'Independent groups behind the median. Members in one letter batch share one London decision, so they count as one group.', 'groups'),
  col('group_type', 'string', 'What a group is: letter batch (letters no more than 2 days apart), interview date, or member.'),
]

const PCT = '%'
const CURVE_FIGURES = [
  col('share_pct', 'number', 'Estimated share of members with an interview letter by this day: one minus the Kaplan-Meier estimate, and never below band_low_pct.', PCT),
  col('band_low_pct', 'number', 'Share if none of the members we cannot account for had a letter by this day.', PCT),
  col('band_high_pct', 'number', 'Share if all of the members we cannot account for had a letter by this day.', PCT),
  col('accounted_pct', 'number', 'Members whose status on this day is known. Days under 80% are left out.', PCT),
  col('margin_low_pct', 'number', 'Low end of the 95% margin for share_pct (cluster bootstrap). Blank when share_pct is 0 or 100, or there are fewer than 5 batches.', PCT),
  col('margin_high_pct', 'number', 'High end of the 95% margin for share_pct. Blank as margin_low_pct.', PCT),
]

export const TABLES = {
  'phases.csv': {
    title: 'Wait time for each step of the process',
    columns: [
      col('phase', 'string', 'Machine key for the step.'),
      col('group', 'string', 'Stage of the process: nvc, waiting, interview, after.'),
      col('label', 'string', 'Plain-language name of the step (start milestone → end milestone).'),
      ...STAT_COLS,
      col('still_waiting', 'integer', 'Members who started this step inside the window and have reported neither its end nor any later milestone. For dq_to_il: members whose DQ date is after window_end, the latest DQ date a letter has reached. Not counted in the statistics (right-censored). Blank for interview_to_passport.', 'cases'),
      col('unaccounted', 'integer', 'dq_to_il only: members whose DQ date is inside the window and on or before window_end, with no letter or later step recorded. Their status is unknown. Not counted in the statistics.', 'cases'),
      col('over_limit', 'integer', 'Members left out of the statistics because the gap is longer than this step\'s limit. Some may be real. Blank for steps with no limit.', 'cases'),
      col('margin_low_days', 'number', 'Low end of the 95% margin for the median (cluster bootstrap; see METHODS.md). Blank when the median is withheld or there are fewer than 5 groups.', D),
      col('margin_high_days', 'number', 'High end of the 95% margin for the median. Blank as margin_low_days.', D),
      ...GROUP_COLS,
      col('margin_approximate', 'boolean', 'true when fewer than 10 groups are behind the margin, so it may be too narrow. Blank when there is no margin.'),
    ],
  },
  'intervals.csv': {
    title: 'Headline intervals with 90th percentile',
    columns: [
      col('interval', 'string', 'dq_to_il: documentarily qualified to interview letter; il_to_interview: interview letter to interview; interview_to_passport: interview to passport back.'),
      ...STAT_COLS.slice(0, 4),
      col('p90_days', 'integer', '90th percentile. Blank when n < 10.', D),
      ...STAT_COLS.slice(4),
      col('window_end', 'date', 'For dq_to_il and il_to_interview: the latest start date that has finished, where the window ends. Blank when the window ends on the export date.'),
      col('censored', 'integer', 'dq_to_il and il_to_interview: members still waiting, as still_waiting in phases.csv. interview_to_passport: members interviewed inside the window who reported no passport date, most of whom did not come back to log it.', 'cases'),
    ],
  },
  'trends.csv': {
    title: 'Median intervals over successive look-back periods',
    columns: [
      col('interval', 'string', 'dq_to_il, il_to_interview or dq_to_interview.'),
      col('period', 'string', 'all_time, last_12m, last_6m, last_3m or last_1m: members whose DQ date falls in that period, counted back from the export date. Recent periods hold few finished cases.'),
      col('n', 'integer', 'Completed cases counted.', 'cases'),
      col('median_days', 'integer', 'Median. Blank when n < 10.', D),
    ],
  },
  'outcomes.csv': {
    title: 'Interview outcomes members report',
    columns: [
      col('outcome', 'string', 'approved; cleared (221(g) later approved); not_approved (221(g) pending); paused_or_refused (visa pause, denied, or refused as a public charge, combined because each count is small); total.'),
      col('count', 'integer', 'Members reporting this outcome.', 'members'),
    ],
  },
  'stage_counts.csv': {
    title: 'Members who have reported each milestone',
    columns: [
      col('milestone', 'string', 'Milestone field name (see README for definitions).'),
      col('members_reporting', 'integer', 'Members with a date for this milestone.', 'members'),
    ],
  },
  'interview_letter_drops.csv': {
    title: 'Interview letter batches sent by US Embassy London',
    columns: [
      col('drop_date', 'date', 'Date the batch of interview letters arrived (ISO 8601).'),
      col('first_report_time_uk', 'string', 'UK time of the earliest member report that day (HH:MM, Europe/London).'),
      col('gap_days', 'integer', 'Days since the previous batch.', D),
      col('dq_from', 'date', 'Earliest DQ date among members who received a letter in this batch.'),
      col('dq_to', 'date', 'Latest DQ date among members who received a letter in this batch.'),
      col('dq_span_days', 'integer', 'Days between dq_from and dq_to, inclusive.', D),
      col('letters_reported', 'integer', 'Members who reported a letter in this batch.', 'members'),
      col('interviews_from', 'date', 'Earliest interview date scheduled in this batch.'),
      col('interviews_to', 'date', 'Latest interview date scheduled in this batch.'),
      col('interviews_reported', 'integer', 'Members who reported an interview date from this batch.', 'members'),
      col('dates_suppressed', 'boolean', `true when fewer than ${SMALL_CELL} members stand behind the DQ dates, the interview dates or both, and those dates are withheld.`),
    ],
  },
  'awaiting_interview_letter.csv': {
    title: 'Members documentarily qualified and still waiting for an interview letter',
    columns: [
      col('dq_month', 'string', 'Month of DQ (YYYY-MM).'),
      col('members_waiting', 'integer', 'Members with a DQ date in this month and no interview letter yet.', 'members'),
      col('dq_from', 'date', 'Earliest DQ date in the month among those waiting.'),
      col('dq_to', 'date', 'Latest DQ date in the month among those waiting.'),
      col('dates_suppressed', 'boolean', `true when fewer than ${SMALL_CELL} members are waiting in the month and the two dates are withheld.`),
    ],
  },
  'il_to_interview_lookup.csv': {
    title: 'Interview month that each interview letter month led to',
    columns: [
      col('il_month', 'string', 'Month the interview letter arrived (YYYY-MM, with -early/-late when a month held two batches).'),
      col('interview_month', 'string', 'Month most of that batch were interviewed (YYYY-MM).'),
    ],
  },
  'us_state_distribution.csv': {
    title: 'US state or territory members are moving to',
    columns: [
      col('us_state', 'string', 'US state or territory.'),
      col('members', 'integer', `Members moving there. Blank when fewer than ${SMALL_CELL}.`, 'members'),
      col('suppressed', 'boolean', `true when the count is below ${SMALL_CELL} and withheld.`),
    ],
  },
  'entry_airports.csv': {
    title: 'Port of entry members used on arrival',
    columns: [
      col('port_of_entry', 'string', 'US airport or pre-clearance location, with IATA code.'),
      col('members', 'integer', `Members entering there. Blank when fewer than ${SMALL_CELL}.`, 'members'),
      col('suppressed', 'boolean', `true when the count is below ${SMALL_CELL} and withheld.`),
    ],
  },
  'letter_wait_curve.csv': {
    title: 'Share of members with an interview letter by each day after DQ, by quarter of DQ',
    columns: [
      col('dq_quarter', 'string', 'Calendar quarter of the DQ date, such as 2026Q1. Quarters with fewer than 10 members are left out.'),
      col('members', 'integer', 'Members with a DQ date in this quarter.', 'members'),
      col('letters', 'integer', 'Members who have logged an interview letter.', 'members'),
      col('batches', 'integer', 'Letter batches those letters came in.', 'batches'),
      col('day', 'integer', 'Days after DQ, every 10 days to 120.', D),
      ...CURVE_FIGURES,
      col('margin_approximate', 'boolean', 'true when fewer than 10 batches are behind the margin, so it may be too narrow. Blank when there is no margin.'),
      col('do_not_quote', 'boolean', 'true when the share is not reliable enough to quote as a figure. METHODS.md gives the limits.'),
    ],
  },
  'backtest.csv': {
    title: 'How past letter waits compared with the batch that came next',
    columns: [
      col('figure', 'string', 'The figure checked: dq_to_il, the median wait from DQ to interview letter.'),
      col('batches', 'integer', 'Letter batches compared: at least 5 members, and an earlier median from at least 10.', 'batches'),
      col('longer', 'integer', 'Batches whose median wait was at least 1 day longer than the earlier figure.', 'batches'),
      col('same', 'integer', 'Batches within 1 day of the earlier figure.', 'batches'),
      col('shorter', 'integer', 'Batches whose median wait was at least 1 day shorter.', 'batches'),
      col('typical_miss_days', 'number', 'Median size of the difference, in either direction.', D),
      col('members', 'integer', 'Members in the batches compared.', 'members'),
      col('in_middle_half', 'integer', 'Those whose wait fell inside the earlier middle half. About half would if waits held steady.', 'members'),
      col('first_batch', 'date', 'First batch compared.'),
      col('last_batch', 'date', 'Last batch compared.'),
    ],
  },
  'method_checks.csv': {
    title: 'Margins and group checks for each published median',
    columns: [
      col('figure', 'string', 'The step, as phase in phases.csv. Steps whose median is withheld are left out.'),
      col('value', 'integer', 'The published median.', D),
      col('n', 'integer', 'Completed cases behind it.', 'cases'),
      ...GROUP_COLS,
      col('margin_low', 'number', 'As margin_low_days in phases.csv.', D),
      col('margin_high', 'number', 'As margin_high_days in phases.csv.', D),
      col('drop_one_low', 'number', 'Lowest median after removing each group in turn. Blank when there are fewer than 5 groups.', D),
      col('drop_one_high', 'number', 'Highest median after removing each group in turn. Blank as drop_one_low.', D),
      col('runs', 'integer', 'Random redraws behind the margin.', 'redraws'),
      col('seed', 'integer', 'Fixed starting point for the random draws, so the same records give the same margin.', 'none'),
    ],
  },
  'snapshot.csv': {
    title: 'When this export was taken and how many members it covers',
    columns: [
      col('exported_at', 'string', 'UTC timestamp of the export (ISO 8601).'),
      col('source_computed_at', 'string', 'UTC timestamp at which /api/data computed the figures.'),
      col('members', 'integer', 'Distinct members after de-duplication.', 'members'),
      col('submissions', 'integer', 'Timeline submissions before de-duplication.', 'submissions'),
      col('expedited_members', 'integer', 'Members with an expedited interview, excluded from wait-time statistics.', 'members'),
    ],
  },
}

// ---------- API response → tables ----------

const statRow = (s) => {
  const hide = s.suppressed === true
  return {
    n: s.n,
    median_days: hide ? null : s.median,
    p25_days: hide ? null : s.p25,
    p75_days: hide ? null : s.p75,
    p90_days: hide ? null : s.p90,
    window_days: s.window_days,
    suppressed: Boolean(s.suppressed),
    small_sample: Boolean(s.small_sample),
  }
}

const countRows = (obj, keyName) =>
  Object.entries(obj || {})
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, v]) => {
      const small = v === null || v < SMALL_CELL // the API sends null for a withheld count
      return { [keyName]: k, members: small ? null : v, suppressed: small }
    })

// The API's this_week block and latest_interview name or point to individual
// members, and min/max describe one person each. None of them are exported.
// The outcome categories /api/data reports, in export order. approval_pct is
// derived from them, so it is not exported.
export const OUTCOMES = ['approved', 'cleared', 'not_approved', 'visa_pause', 'denied', 'public_charge']
// Each of these is a handful of members, so the export gives one combined row.
const COMBINED = ['visa_pause', 'denied', 'public_charge']
const combinedCount = (o) => COMBINED.reduce((n, k) => n + (o[k] || 0), 0)

// /api/data counts total from members with interview outcome text, and each
// category from the database's outcome_status column. If the two drift apart,
// or the API adds a category this list lacks, outcomes.csv would publish rows
// that do not add up to total. Stop the export instead.
export function checkOutcomes(o = {}) {
  const unknown = Object.keys(o).filter(k => !OUTCOMES.includes(k) && k !== 'total' && k !== 'approval_pct')
  if (unknown.length)
    throw new Error(`outcomes.csv: /api/data reports outcomes the export does not know: ${unknown.join(', ')}. Add them to OUTCOMES and the data dictionary in scripts/fair/lib.mjs.`)
  if (!('total' in o)) return
  const sum = OUTCOMES.reduce((n, k) => n + (o[k] || 0), 0)
  if (sum !== o.total)
    throw new Error(`outcomes.csv: the outcome rows add up to ${sum} but total is ${o.total}. Check how api/data.js counts outcomes before exporting.`)
  // The total would give a hidden row away, so stop and let a person decide.
  const few = combinedCount(o)
  if (few > 0 && few < SMALL_CELL)
    throw new Error(`outcomes.csv: paused_or_refused is ${few}, fewer than ${SMALL_CELL} members. Combine it with another outcome before exporting.`)
}

// phases.csv and its README promise this count. An API deployed before it was
// added would leave the column blank, so deploy first.
export function checkPhases(phases = []) {
  const dq = phases.find(p => p.key === 'dq_to_il')
  if (dq && !Number.isInteger(dq.unaccounted))
    throw new Error('phases.csv: the API does not report unaccounted for dq_to_il yet. Deploy the current api/ code, then export.')
}

// Margins and the curve come from the same response. An API deployed before
// they were added would leave whole columns blank, so deploy first.
export function checkMethods({ phases = [], methods } = {}) {
  const deploy = 'Deploy the current api/ code, then export.'
  if (!methods?.margins || !Array.isArray(methods.curve) || methods.backtest === undefined)
    throw new Error(`The API does not report margins, the letter wait curve and the backtest yet. ${deploy}`)
  const missing = phases.filter(p => !methods.margins[p.key]).map(p => p.key)
  if (missing.length) throw new Error(`phases.csv: the API reports no margin result for ${missing.join(', ')}. ${deploy}`)
}

// /api/data works out the margins only when asked.
export const methodsUrl = (url) => {
  const u = new URL(url)
  u.searchParams.set('methods', '1')
  return u.href
}

const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10)
const pct = (v) => (v == null ? null : round1(v * 100))

export function buildTables(api, { exportedAt = new Date().toISOString() } = {}) {
  const t = {}
  const margins = api.methods?.margins || {}

  t['phases.csv'] = (api.phases || []).map(p => {
    const { p90_days, ...stats } = statRow(p) // phases carry no p90
    const m = margins[p.key] || {}
    const shown = !stats.suppressed && m.low != null
    return {
      phase: p.key, group: p.group, label: p.label, ...stats, still_waiting: p.still_waiting, unaccounted: p.unaccounted ?? null, over_limit: p.over_limit ?? null,
      margin_low_days: shown ? round1(m.low) : null, margin_high_days: shown ? round1(m.high) : null,
      groups: m.groups ?? null, group_type: groupType(p.key), margin_approximate: shown ? m.approximate : null,
    }
  })

  t['letter_wait_curve.csv'] = (api.methods?.curve || []).flatMap(q => q.points.map(p => ({
    dq_quarter: q.quarter, members: q.members, letters: q.letters, batches: q.batches, day: p.day,
    share_pct: pct(p.share), band_low_pct: pct(p.band_low), band_high_pct: pct(p.band_high), accounted_pct: pct(p.accounted),
    margin_low_pct: pct(p.margin_low), margin_high_pct: pct(p.margin_high), margin_approximate: p.margin_low == null ? null : q.batches < 10, do_not_quote: p.do_not_quote,
  })))

  t['backtest.csv'] = api.methods?.backtest ? [{ figure: 'dq_to_il', ...api.methods.backtest }] : []

  t['method_checks.csv'] = (api.phases || []).filter(p => !p.suppressed && margins[p.key]).map(p => {
    const m = margins[p.key]
    return {
      figure: p.key, value: p.median, n: p.n, groups: m.groups, group_type: groupType(p.key),
      margin_low: round1(m.low), margin_high: round1(m.high), drop_one_low: round1(m.drop_low), drop_one_high: round1(m.drop_high),
      runs: api.methods.runs, seed: api.methods.seed,
    }
  })

  t['intervals.csv'] = Object.entries(api.intervals || {}).map(([k, s]) => ({
    interval: k, ...statRow(s), window_end: s.window_end ?? null, censored: s.censored,
  }))

  t['trends.csv'] = Object.entries(api.trends || {}).flatMap(([k, periods]) =>
    Object.entries(periods).map(([period, v]) => ({
      interval: k, period, n: v.n, median_days: v.median,
    })))

  const o = api.outcomes || {}
  const single = (k) => (k in o ? [{ outcome: k, count: o[k] }] : [])
  t['outcomes.csv'] = [
    ...OUTCOMES.filter(k => !COMBINED.includes(k)).flatMap(single),
    ...(COMBINED.some(k => k in o) ? [{ outcome: 'paused_or_refused', count: combinedCount(o) }] : []),
    ...single('total'),
  ]

  t['stage_counts.csv'] = Object.entries(api.stage_counts || {})
    .map(([k, v]) => ({ milestone: k, members_reporting: v }))

  // Counts stay; exact dates go when they would describe fewer than 5 members.
  t['interview_letter_drops.csv'] = (api.il_schedule?.recent_drops || []).map(d => {
    const dq = d.il_count >= SMALL_CELL, iv = d.iv_count >= SMALL_CELL
    return {
      drop_date: d.date, first_report_time_uk: d.time, gap_days: d.gap,
      dq_from: dq ? d.dq_from : null, dq_to: dq ? d.dq_to : null, dq_span_days: dq ? d.dq_days : null, letters_reported: d.il_count,
      interviews_from: iv ? d.iv_from : null, interviews_to: iv ? d.iv_to : null, interviews_reported: d.iv_count,
      dates_suppressed: !dq || !iv,
    }
  })

  t['awaiting_interview_letter.csv'] = (api.awaiting_il?.months || []).map(m => {
    const ok = m.count >= SMALL_CELL
    return { dq_month: m.month, members_waiting: m.count, dq_from: ok ? m.dq_from : null, dq_to: ok ? m.dq_to : null, dates_suppressed: !ok }
  })

  t['il_to_interview_lookup.csv'] = (api.il_to_interview_lookup || []).map(r => ({
    il_month: r.il_month, interview_month: r.interview_month,
  }))

  t['us_state_distribution.csv'] = countRows(api.state_distribution, 'us_state')
  t['entry_airports.csv'] = countRows(api.entry_airports, 'port_of_entry')

  t['snapshot.csv'] = [{
    exported_at: exportedAt,
    source_computed_at: api.meta?.last_updated ?? null,
    members: api.meta?.total_members ?? null,
    submissions: api.meta?.total_submissions ?? null,
    expedited_members: api.expedited?.count ?? null,
  }]

  return t
}

// Earliest and latest ISO dates that appear in the member tables, for
// temporalCoverage. Falls back to null when there are none.
export function dateRange(tables) {
  const dates = []
  for (const rows of Object.values(tables))
    for (const r of rows)
      for (const v of Object.values(r))
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) dates.push(v)
  if (!dates.length) return null
  dates.sort()
  return { start: dates[0], end: dates[dates.length - 1] }
}

// The Zenodo "Collected" period. It starts at the earliest case date in the
// tables, but ends on the day the figures were computed: the latest case date
// is only the newest milestone a member has reached, often months earlier,
// and a scheduled interview date can sit weeks after the snapshot.
export function collectedRange(tables) {
  const range = dateRange(tables)
  if (!range) return null
  const snap = tables['snapshot.csv']?.[0] || {}
  const stamp = snap.source_computed_at || snap.exported_at
  const day = typeof stamp === 'string' ? stamp.slice(0, 10) : null
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return range
  return { start: range.start, end: day }
}

// ---------- Data dictionary ----------

export function dictionaryRows(officialHeaders = {}) {
  const rows = []
  for (const [file, t] of Object.entries(TABLES))
    for (const c of t.columns)
      rows.push({ file, column: c.name, type: c.type, unit: c.unit, description: c.description })
  for (const [file, { columns, source }] of Object.entries(officialHeaders))
    for (const name of columns) {
      const known = officialColumn(file, name)
      if (!known) throw new Error(`data/official-stats/${file}: describe the column ${name} in scripts/fair/official-columns.mjs`)
      const [type, unit, description] = known
      rows.push({ file: `official/${file}`, column: name, type, unit, description: `${description} Source: ${source}` })
    }
  return rows
}

export const DICTIONARY_COLUMNS = ['file', 'column', 'type', 'unit', 'description']
  .map(name => ({ name }))

// ---------- Citation ----------

const doiUrl = (doi) => (doi ? `https://doi.org/${doi}` : null)

export function citationText(meta, { year, version } = {}) {
  // APA 7 style: Family, G. (Year). Title (Version x) [Data set]. Publisher. URL
  const authors = meta.creators.map(c => `${c.family}, ${c.given.split(/\s+/).map(g => `${g[0]}.`).join(' ')}`).join(', ')
  const y = year ?? new Date().getUTCFullYear()
  const v = version ? ` (Version ${version})` : ''
  const where = meta.concept_doi || meta.doi
    ? doiUrl(meta.concept_doi || meta.doi)
    : `${meta.site}/data`
  return `${authors} (${y}). ${meta.title}${v} [Data set]. ${meta.publisher}. ${where}`
}

const person = (c) => ({
  '@type': 'Person',
  name: `${c.given} ${c.family}`,
  givenName: c.given,
  familyName: c.family,
  ...(c.orcid ? { '@id': `https://orcid.org/${c.orcid}`, sameAs: `https://orcid.org/${c.orcid}` } : {}),
  ...(c.affiliation ? { affiliation: { '@type': 'Organization', name: c.affiliation } } : {}),
})

const sourceRefs = (meta, files) =>
  meta.official_sources
    .filter(s => files.some(f => f === `official/${s.file}`))
    // Typed CreativeWork, not Dataset: Google checks every Dataset node for
    // its own required fields, and these are the agencies' report pages,
    // whose licence the site doesn't state.
    .map(s => ({
      '@type': 'CreativeWork',
      name: s.title,
      ...(s.description ? { description: s.description } : {}),
      url: s.url,
      publisher: { '@type': 'GovernmentOrganization', name: s.publisher },
    }))
    // one entry per source page, even when several files share it
    .filter((s, i, all) => all.findIndex(x => x.url === s.url && x.name === s.name) === i)

// schema.org JSON-LD for one page. `path` is a key of meta.pages.
// `columnsOf(file)` returns the column names of a file outside TABLES
// (the official CSVs), so their variables are listed too.
export function jsonLdFor(meta, path, { dateModified, columnsOf = () => [] } = {}) {
  const page = meta.pages[path]
  const url = `${meta.site}${path}`
  const license = meta.license.url
  const creator = meta.creators.map(person)
  const publisher = { '@type': 'Organization', name: meta.publisher, url: meta.site }
  // The concept DOI resolves to the latest version, so it wins when both exist.
  const doi = meta.concept_doi || meta.doi
  const identifier = doi ? doiUrl(doi) : undefined
  const catalogUrl = `${meta.site}/data`

  if (page.kind === 'catalog') {
    return {
      '@context': 'https://schema.org',
      '@type': 'DataCatalog',
      '@id': `${url}#catalog`,
      name: page.name,
      description: meta.description,
      url,
      license,
      creator,
      publisher,
      keywords: meta.keywords,
      ...(identifier ? { identifier } : {}),
      dataset: Object.entries(meta.pages)
        .filter(([, p]) => p.kind === 'members' || p.kind === 'official')
        // Each entry carries what Google requires of any Dataset node.
        .map(([p, d]) => ({
          '@type': 'Dataset',
          name: d.name,
          description: d.description,
          url: `${meta.site}${p}`,
          license,
          creator,
        })),
    }
  }

  if (page.kind === 'methodology') {
    return {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: page.name,
      url,
      license,
      author: creator,
      publisher,
      ...(dateModified ? { dateModified } : {}),
      about: { '@type': 'DataCatalog', '@id': `${catalogUrl}#catalog`, url: catalogUrl },
    }
  }

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: page.name,
    description: page.description,
    url,
    license,
    isAccessibleForFree: true,
    creator,
    publisher,
    keywords: meta.keywords,
    spatialCoverage: { '@type': 'Place', name: meta.spatial_coverage },
    measurementTechnique: page.kind === 'members'
      ? 'Self-reported case milestones from a public web form and from posts members made in a Discord community, de-duplicated per member; see methodology.'
      : 'Figures transcribed from official USCIS and State Department reports; see methodology.',
    includedInDataCatalog: { '@type': 'DataCatalog', '@id': `${catalogUrl}#catalog`, url: catalogUrl },
    citation: meta.methodology_url,
    ...(identifier ? { identifier, sameAs: [identifier] } : {}),
    ...(dateModified ? { dateModified } : {}),
  }

  const variables = (page.files || [])
    .flatMap(f => (TABLES[f] ? TABLES[f].columns.map(c => c.name) : columnsOf(f)))
    .filter((v, i, all) => all.indexOf(v) === i)
  if (variables.length) ld.variableMeasured = variables

  const sources = sourceRefs(meta, page.files || [])
  if (sources.length) ld.isBasedOn = sources

  if (identifier) {
    ld.distribution = [{
      '@type': 'DataDownload',
      encodingFormat: 'application/zip',
      contentUrl: identifier,
      description: 'Versioned deposit on Zenodo: CSV files, data dictionary and README.',
    }]
  }
  return ld
}

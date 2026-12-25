#!/usr/bin/env node
// Turn the coded member posts into the totals we publish.
//
//   node scripts/build-post-totals.mjs [folder with the private row files]
//
// The row files hold one line per member, so they stay in data/private/
// (gitignored). Only data/*-2026-totals.csv is public, with a copy in
// public/downloads/data/ for the site to serve. Small counts follow the
// site's rule: a count below 5 is withheld, with enough of the next smallest
// answers that it can't be worked out from the total.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const COLUMNS = ['group', 'measure', 'answer', 'count', 'n', 'median', 'p25', 'p75', 'withheld']
const SMALL = 5
const MIN_WAIT = 10
const given = (v) => v !== '' && v != null

// One row for each answer. n is the number of members who gave any answer.
export function countRows(rows, group, measure) {
  const tally = new Map()
  for (const r of rows) if (given(r[measure])) tally.set(r[measure], (tally.get(r[measure]) || 0) + 1)
  const asc = [...tally].sort((a, b) => a[1] - b[1])
  const n = asc.reduce((s, [, c]) => s + c, 0)
  const hidden = new Set()
  let sum = 0
  if (asc.length && asc[0][1] < SMALL) {
    for (const [answer, c] of asc) {
      if (c >= SMALL && hidden.size > 1 && sum >= SMALL) break
      hidden.add(answer); sum += c
    }
  }
  return asc.reverse().map(([answer, c]) => ({
    group, measure, answer, count: hidden.has(answer) ? '' : c,
    n: n < SMALL ? '' : n, median: '', p25: '', p75: '', withheld: hidden.has(answer),
  }))
}

// Median and middle half, linear interpolation, from 10 cases up.
export function waitRow(rows, group, measure) {
  const v = rows.map((r) => r[measure]).filter(given).map(Number).sort((a, b) => a - b)
  const q = (p) => {
    const i = (v.length - 1) * p, lo = Math.floor(i)
    return Math.round((v[lo] + ((v[lo + 1] ?? v[lo]) - v[lo]) * (i - lo)) * 10) / 10
  }
  const show = v.length >= MIN_WAIT
  return {
    group, measure, answer: '', count: '', n: v.length > 0 && v.length < SMALL ? '' : v.length,
    median: show ? q(0.5) : '', p25: show ? q(0.25) : '', p75: show ? q(0.75) : '', withheld: !show && v.length > 0,
  }
}

const yesNo = (v) => ({ 1: 'yes', 0: 'no' })[v] ?? v
// The most formal step a member mentioned, as on /data/escalations.
const step = (m) => (/M/.test(m) ? 'writ of mandamus' : /D/.test(m) ? 'demand letter' : /Q/.test(m) ? 'review request'
  : /E/.test(m) ? 'expedite request' : /[CWOKFA]/.test(m) ? 'inquiry only' : 'none mentioned')

// How long the member had waited when they escalated. Bands are wide enough to hold 5 members each.
const band = (m) => (!given(m) ? '' : +m < 16 ? 'under 16 months' : +m < 18 ? '16 to 18 months'
  : +m < 20 ? '18 to 20 months' : '20 months or more')
const filed = (r) => (r.priority_month < '2025-03' ? 'before Mar 2025' : r.priority_month < '2025-05' ? 'Mar-Apr 2025' : 'from May 2025')

// Groups are wide enough to hold at least 10 members each.
export const SETS = {
  'nvc-timelines': {
    groups: (r) => [['approved before 2026', r.approval_month && r.approval_month < '2026'],
      ['approved Jan-Mar 2026', r.approval_month >= '2026-01' && r.approval_month <= '2026-03'],
      ['approved Apr-Jun 2026', r.approval_month >= '2026-04' && r.approval_month <= '2026-06'],
      ['approved Jul-Nov 2026', r.approval_month >= '2026-07']],
    counts: { all: ['nvc_rfe', 'expedited', 'last_milestone'] },
    waits: ['days_approval_to_welcome_letter', 'days_welcome_letter_to_documents', 'days_documents_to_dq',
      'days_dq_to_interview_letter', 'days_interview_letter_to_interview'],
  },
  'i130-approvals': {
    // The wait after a demand letter leaves out cases that went on to a writ, as the page does.
    derive: (r) => ({ ...r, most_formal_step: step(r.methods),
      days_demand_letter_to_approval: r.methods.includes('M') ? '' : r.days_demand_letter_to_approval,
      months_to_demand_letter: r.methods.includes('M') ? '' : r.months_to_demand_letter,
      demand_letter_sent_at: r.methods.includes('M') ? '' : band(r.months_to_demand_letter),
      wom_filed_at: band(r.months_to_wom) }),
    groups: (r) => {
      const spouse = r.category === 'spouse' && r.urgent_expedite_recent_pd === '0' && !r.period.startsWith('0')
      return [['spouse approvals 2026', spouse], ['spouse approvals Jan-mid Feb 2026', spouse && r.period.startsWith('1')],
        ['spouse approvals mid Feb-Jul 2026', spouse && r.period.startsWith('2')],
        ['spouse approvals from Aug 2026', spouse && r.period.startsWith('3')]]
    },
    counts: {
      all: ['category', 'rfe_or_noid_reported'],
      'spouse approvals 2026': ['most_formal_step', 'petitioner_interview', 'rfe_response_before_approval',
        'demand_letter_sent_at', 'wom_filed_at'],
    },
    waits: ['wait_months', 'days_demand_letter_to_approval', 'days_wom_to_approval'],
    // When members escalated: one measure for each group, so these add nothing to the groups above.
    extra: (rows) => {
      const spouse = rows.filter((r) => r.category === 'spouse' && r.urgent_expedite_recent_pd === '0' && !r.period.startsWith('0'))
      const out = []
      for (const [months, days] of [['months_to_demand_letter', 'days_demand_letter_to_approval'], ['months_to_wom', 'days_wom_to_approval']]) {
        const dated = spouse.filter((r) => given(r[months]))
        out.push(waitRow(dated, 'spouse approvals 2026', months))
        for (const f of ['before Mar 2025', 'Mar-Apr 2025', 'from May 2025']) out.push(waitRow(dated.filter((r) => filed(r) === f), `spouse filed ${f}`, months))
        out.push(waitRow(dated.filter((r) => +r[months] < 18), 'spouse escalated before 18 months', days))
        out.push(waitRow(dated.filter((r) => +r[months] >= 18), 'spouse escalated at 18 months or later', days))
      }
      return out
    },
  },
  'gc-ssn': {
    groups: (r) => [['entered before Apr 2026', r.period.startsWith('before')], ['entered from Apr 2026', r.period.startsWith('from')]],
    counts: { all: ['had_ssn_before', 'fee_paid_before_entry', 'ssa_office', 'contacted_uscis'] },
    waits: ['days_entry_to_ssn', 'days_entry_to_card_production', 'days_entry_to_card_received', 'days_production_to_received'],
  },
  'first-entry': {
    groups: (r) => [['entered before 2026', r.entry_month < '2026'], ['entered Jan-Jun 2026', r.entry_month >= '2026-01' && r.entry_month <= '2026-06'],
      ['entered Jul-Dec 2026', r.entry_month >= '2026-07']],
    counts: { all: ['entry_mode', 'secondary', 'documents_asked', 'cr1_after_two_years', 'global_entry_lane'] },
    waits: ['minutes_queue_to_exit'],
  },
}

export function buildTotals(raw, set) {
  const rows = raw.map(set.derive || ((r) => r))
  const groups = new Map([['all', rows]])
  for (const r of rows) for (const [g, inside] of set.groups(r)) {
    if (!groups.has(g)) groups.set(g, [])
    if (inside) groups.get(g).push(r)
  }
  const out = []
  for (const [g, rs] of groups) {
    if (rs.length < MIN_WAIT) throw new Error(`"${g}" holds ${rs.length} members: use wider groups`)
    out.push({ group: g, measure: 'cases', answer: '', count: '', n: rs.length, median: '', p25: '', p75: '', withheld: false })
    // One group for each count: with more, a withheld number could be found by subtraction.
    for (const m of set.counts[g] || []) {
      const named = rs.map((r) => ({ [m]: yesNo(r[m]) }))
      out.push(...countRows(named, g, m))
    }
    for (const m of set.waits) out.push(waitRow(rs, g, m))
  }
  if (set.extra) out.push(...set.extra(rows))
  return out
}

const parse = (text) => {
  const [head, ...lines] = text.trim().split(/\r?\n/).map((l) => l.split(','))
  return lines.map((l) => {
    if (l.length !== head.length) throw new Error(`expected ${head.length} columns: ${l.length}`)
    return Object.fromEntries(head.map((h, i) => [h, l[i]]))
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(ROOT, 'data/private'))
  for (const [name, set] of Object.entries(SETS)) {
    const rows = buildTotals(parse(fs.readFileSync(path.join(dir, `${name}-2026.csv`), 'utf8')), set)
    const csv = [COLUMNS, ...rows.map((r) => COLUMNS.map((c) => r[c]))].map((l) => l.join(',')).join('\n') + '\n'
    fs.writeFileSync(path.join(ROOT, `data/${name}-2026-totals.csv`), csv)
    fs.writeFileSync(path.join(ROOT, `public/downloads/data/${name}-2026-totals.csv`), csv)
    // The site serves the column notes too, for the pages that link to them.
    const notes = path.join(ROOT, `public/downloads/data/${name}-2026-columns.txt`)
    if (fs.existsSync(notes)) fs.copyFileSync(path.join(ROOT, `data/${name}-2026.md`), notes)
    console.log(`${name}: ${rows.length} rows of totals`)
  }
}

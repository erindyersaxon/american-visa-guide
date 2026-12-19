// Margins, the group check and the letter wait curve. Plain statistics: this
// file knows nothing about visas. phases.js picks the members.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md

export const BOOT = { runs: 5000, seed: 20261219 }
const MIN_GROUPS = 5     // fewer: no margin
const FEW_GROUPS = 10    // fewer: the margin is approximate
const MIN_QUOTE = 30     // members; fewer: don't quote a percentage
const EPS = 1e-9

// Mulberry32: small, seeded, and the same on every machine.
const random = (seed) => () => {
  seed = (seed + 0x6D2B79F5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Linear interpolation, as robustStats in phases.js, but not rounded.
const quantile = (values, p) => {
  const v = Float64Array.from(values).sort()
  const i = (v.length - 1) * p, lo = Math.floor(i)
  return v[lo] + (v[Math.ceil(i)] - v[lo]) * (i - lo)
}

// Groups in a fixed order, so the order rows arrive in can't change a margin.
const groupsOf = (cases) => {
  const m = new Map()
  for (const c of cases) m.set(c.group, [...(m.get(c.group) || []), c])
  return [...m].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, g]) => g)
}

// As many groups as there are, drawn at random, repeats allowed.
const redraw = (groups, rand, into) => {
  for (let i = 0; i < groups.length; i++)
    for (const c of groups[Math.floor(rand() * groups.length)]) into.push(c)
  return into
}

// How far the median could move by chance, when whole groups come together.
// drop_low and drop_high need no random draws: the lowest and highest median
// after removing each group in turn. With few groups that could be one batch's
// result, or one member's exact wait, so it needs 5 groups too.
export function medianMargin(cases, { runs, seed } = BOOT) {
  const groups = groupsOf(cases).map(g => g.map(c => c.days))
  const out = { groups: groups.length, low: null, high: null, approximate: groups.length < FEW_GROUPS, drop_low: null, drop_high: null }
  if (groups.length < MIN_GROUPS) return out
  const dropped = groups.map((_, i) => quantile(groups.filter((_, j) => j !== i).flat(), 0.5))
  out.drop_low = Math.min(...dropped)
  out.drop_high = Math.max(...dropped)
  const rand = random(seed), medians = []
  for (let i = 0; i < runs; i++) medians.push(quantile(redraw(groups, rand, []), 0.5))
  out.low = quantile(medians, 0.025)
  out.high = quantile(medians, 0.975)
  return out
}

// One minus the Kaplan-Meier estimate, read off at each of the given days.
const shares = (cases, days) => {
  const sorted = [...cases].sort((a, b) => a.days - b.days)
  const out = []
  let left = 1, i = 0
  for (const day of days) {
    while (i < sorted.length && sorted[i].days <= day) {
      const at = sorted[i].days, waiting = sorted.length - i
      let done = 0
      for (; i < sorted.length && sorted[i].days === at; i++) if (sorted[i].done) done++
      left *= 1 - done / waiting
    }
    out.push(1 - left)
  }
  return out
}

// A percentage we should not print as if it were settled. The limits on members
// and width follow Parker et al. (2017); the rest are ours. 0% and 100% have no
// margin, so nothing says how sure they are.
export function doNotQuote({ share, margin_low, margin_high, members, groups }) {
  if (members < MIN_QUOTE || groups < MIN_GROUPS || margin_low == null) return true
  const width = margin_high - margin_low
  return width >= 0.3 - EPS || (width > 0.05 + EPS && width > 1.3 * share + EPS)
}

// cases: { days, done, group, done_by }. done: finished, after `days`.
// Not done: still waiting at `days`, the last day we know of. done_by: the day a
// later step shows it must have finished, when the finish date is missing.
// A later step proves a finish without giving its day, so those cases leave the
// estimate at `days`, and the estimate may not fall below the proven share.
// days: ascending.
const provenBy = (c, day) => (c.done ? c.days <= day : c.done_by != null && c.done_by <= day)
const provenShares = (cases, days) => days.map(day => cases.filter(c => provenBy(c, day)).length / cases.length)
const estimates = (cases, days) => {
  const proven = provenShares(cases, days)
  return shares(cases, days).map((s, j) => Math.max(s, proven[j]))
}
export function waitCurve(cases, days, { runs, seed } = BOOT) {
  const total = cases.length
  const done = groupsOf(cases.filter(c => c.done))
  const open = cases.filter(c => !c.done).sort((a, b) => a.days - b.days).map(c => [c])
  const estimate = estimates(cases, days)
  const draws = days.map(() => [])
  if (done.length >= MIN_GROUPS) {
    const rand = random(seed)
    for (let i = 0; i < runs; i++)
      estimates(redraw(open, rand, redraw(done, rand, [])), days).forEach((s, j) => draws[j].push(s))
  }
  return days.map((day, j) => {
    const proven = cases.filter(c => provenBy(c, day)).length
    const unknown = cases.filter(c => !provenBy(c, day) && !c.done && c.days < day).length
    const share = estimate[j]
    const certain = share < EPS || share > 1 - EPS || !draws[j].length
    const p = {
      day, share, band_low: proven / total, band_high: (proven + unknown) / total, accounted: 1 - unknown / total,
      margin_low: certain ? null : quantile(draws[j], 0.025),
      margin_high: certain ? null : quantile(draws[j], 0.975),
    }
    return { ...p, do_not_quote: doNotQuote({ ...p, members: total, groups: done.length }) }
  })
}

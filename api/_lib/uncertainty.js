// Margins and the group check. Plain statistics: this
// file knows nothing about visas. phases.js picks the members.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md

export const BOOT = { runs: 5000, seed: 20261219 }
const MIN_GROUPS = 5     // fewer: no margin
const FEW_GROUPS = 10    // fewer: the margin is approximate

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

// Fingerprint matching: does a piece of text carry American Visa Guide's own
// statistics or canary phrases?
//
// Member statistics come from a dataset only this site holds, so an exact
// combination of values (median 85 days, IQR 69 to 96, 74 cases) appearing
// close together elsewhere is strong evidence of copying. A single number
// proves nothing, so a signature needs MIN_HITS of its values inside WINDOW
// characters of each other.
//
// Pure functions only; scripts/fingerprint/check.mjs does the fetching.

export const WINDOW = 400   // characters a matched cluster may span
export const MIN_HITS = 3   // distinct values from one signature needed for a match
export const MIN_VALUE = 10 // smaller numbers are too common to count

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december']
const pad = (n) => String(n).padStart(2, '0')

// ---------- Signatures from the exported tables ----------

const num = (v) => (v === '' || v == null ? null : Number(v))
const big = (vals) => vals.filter(v => Number.isFinite(v) && v >= MIN_VALUE)

// One signature per row whose values are specific to this dataset.
// tables: { 'phases.csv': [{...row}], ... } with values as strings or numbers.
export function signaturesFrom(tables) {
  const sigs = []
  // strength: 'strong' for figures only this dataset can produce; 'weak' for
  // facts members also post elsewhere (batch dates on Reddit, Track My Visa).
  const add = (id, label, numbers, dates = [], strength = 'strong') => {
    const values = [...new Set([...big(numbers).map(String), ...dates.filter(Boolean)])]
    if (values.length >= MIN_HITS) sigs.push({ id, label, values, strength })
  }
  for (const r of tables['phases.csv'] || [])
    add(`phases:${r.phase}`, `Wait time: ${r.label}`, [r.n, r.median_days, r.p25_days, r.p75_days].map(num))
  for (const r of tables['intervals.csv'] || [])
    add(`intervals:${r.interval}`, `Interval: ${r.interval}`, [r.n, r.median_days, r.p25_days, r.p75_days, r.p90_days].map(num))
  for (const r of tables['interview_letter_drops.csv'] || [])
    add(`drops:${r.drop_date}`, `Interview letter batch of ${r.drop_date}`,
      [r.letters_reported, r.interviews_reported, r.gap_days, r.dq_span_days].map(num),
      [r.drop_date, r.dq_from, r.dq_to, r.interviews_from, r.interviews_to], 'weak')
  const out = tables['outcomes.csv'] || []
  if (out.length) {
    const c = Object.fromEntries(out.map(r => [r.outcome, num(r.count)]))
    const pct = c.total ? Math.round(((c.approved || 0) + (c.cleared || 0)) / c.total * 100) : null
    add('outcomes', 'Interview outcome counts', [...Object.values(c), pct])
  }
  return sigs
}

// ---------- Tokens in the suspect text ----------

// Every number and every recognisable date, with its position.
// Dates become ISO (YYYY-MM-DD) so they compare with the tables.
export function tokensOf(text) {
  const toks = []
  const push = (value, index) => toks.push({ value, index })
  const month = (m) => MONTHS.findIndex(x => x.startsWith(m.toLowerCase().slice(0, 3))) + 1
  let m
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/g
  while ((m = iso.exec(text))) push(`${m[1]}-${m[2]}-${m[3]}`, m.index)
  const dmy = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})\b/gi
  while ((m = dmy.exec(text))) push(`${m[3]}-${pad(month(m[2]))}-${pad(m[1])}`, m.index)
  const mdy = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi
  while ((m = mdy.exec(text))) push(`${m[3]}-${pad(month(m[1]))}-${pad(m[2])}`, m.index)
  // Ranges that name the year once: "3 to 14 April 2026", "3 April - 14 May 2026".
  const range = /\b(\d{1,2})(?:st|nd|rd|th)?(?:\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)?\s*(?:to|until|-|–|—)\s*(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*,?\s+(\d{4})\b/gi
  while ((m = range.exec(text))) push(`${m[5]}-${pad(month(m[2] || m[4]))}-${pad(m[1])}`, m.index)
  const n = /(?<![\d.,-])\d{1,3}(?:,\d{3})+(?![\d,])|(?<![\d.,-])\d+(?![\d,])/g
  while ((m = n.exec(text))) push(String(Number(m[0].replace(/,/g, ''))), m.index)
  return toks.sort((a, b) => a.index - b.index)
}

// ---------- Matching ----------

// Smallest stretch of text holding the most distinct values of one signature.
function bestCluster(sig, toks) {
  const want = new Set(sig.values)
  const hits = toks.filter(t => want.has(t.value))
  let best = null
  for (let i = 0; i < hits.length; i++) {
    const seen = new Map()
    for (let j = i; j < hits.length && hits[j].index - hits[i].index <= WINDOW; j++) {
      seen.set(hits[j].value, hits[j].index)
      if (!best || seen.size > best.values.length ||
          (seen.size === best.values.length && hits[j].index - hits[i].index < best.end - best.start))
        best = { values: [...seen.keys()], start: hits[i].index, end: hits[j].index }
    }
  }
  return best && best.values.length >= MIN_HITS ? best : null
}

const snippet = (text, start, end) =>
  text.slice(Math.max(0, start - 60), Math.min(text.length, end + 80)).replace(/\s+/g, ' ').trim()

// sources: [{ name, published, signatures }] in date order.
// Returns one entry per matched signature, naming every source that holds it.
export function matchStats(text, sources) {
  const toks = tokensOf(text)
  const found = new Map()
  for (const src of sources) {
    for (const sig of src.signatures) {
      const key = `${sig.id}|${[...sig.values].sort().join(',')}`
      const prev = found.get(key)
      if (prev) { prev.sources.push(src); continue }
      const c = bestCluster(sig, toks)
      if (c) found.set(key, {
        label: sig.label, strength: sig.strength, matched: c.values, of: sig.values.length,
        snippet: snippet(text, c.start, c.end), sources: [src],
      })
    }
  }
  // The same figure can sit in two tables (phases and intervals): keep one.
  const seen = new Set()
  return [...found.values()]
    .sort((a, b) => (a.strength === 'weak') - (b.strength === 'weak') || b.matched.length - a.matched.length)
    .filter(h => {
      const k = `${[...h.matched].sort().join(',')}|${h.snippet}`
      return seen.has(k) ? false : seen.add(k)
    })
}

// Canary phrases: case, punctuation and spacing ignored.
const norm = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim()
export function matchPhrases(text, phrases) {
  const t = ` ${norm(text)} `
  return phrases.filter(p => t.includes(` ${norm(typeof p === 'string' ? p : p.text)} `))
}

// HTML to plain text, enough for matching.
export function htmlToText(html) {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&ndash;|&mdash;/g, '-')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(d))
    .replace(/&[a-z]+;/g, ' ')
}

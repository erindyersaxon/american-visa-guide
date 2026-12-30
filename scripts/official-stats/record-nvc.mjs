#!/usr/bin/env node
// Record one reading of the NVC Timeframes page.
//
// travel.state.gov sits behind a Cloudflare bot check, so the page can't be
// fetched by a script: someone reads it in their own browser after each weekly
// update and runs this with the three "working on" dates it shows. NVC posts
// the update late on Monday afternoon, dated to that Monday.
//
//   npm run nvc:record -- --as-of 2026-11-30 --case-creation 2026-11-02 \
//     --document-review 2026-09-17 --inquiry 2026-11-21
//
// --as-of is the page's own "As of" date ("As of 30-Nov-26, we are working
// on..."), not the day you read it: NVC updates weekly, so measuring from
// today would overstate how far behind it is. It is required.
// It adds the reading to data/official-stats/nvc_timeframes.csv (one row per
// stage per reading; a second reading on the same day replaces the first) and
// updates every page that shows these figures, and lists the sentences left to
// reword. Then it prints the SQL that stores the reading in Supabase's
// national_stats table. Running it again with the same dates is safe.
// Standard library only.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { localToday } from '../facts/fill.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const CSV = path.join(ROOT, 'data/official-stats/nvc_timeframes.csv')
const URL = 'https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html'

// The page's three stages: CSV name, national_stats series, command-line flag
const STAGES = [
  ['Case creation', 'case_creation_days_behind', 'case-creation'],
  ['Document review', 'document_review_days_behind', 'document-review'],
  ['Public Inquiry Form reply', 'public_inquiry_form_reply_days_behind', 'inquiry'],
]

const DATE = /^\d{4}-\d{2}-\d{2}$/
const args = Object.fromEntries(
  process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map((a) => a.split(/[\s=]+/))
)
const asOf = args['as-of']
const fail = (msg) => { console.error(msg + '\n\nUsage: npm run nvc:record -- --as-of YYYY-MM-DD --case-creation YYYY-MM-DD --document-review YYYY-MM-DD --inquiry YYYY-MM-DD'); process.exit(1) }
if (!asOf || !DATE.test(asOf)) fail(`--as-of must be the page's "As of" date as YYYY-MM-DD, got "${asOf ?? ''}"`)

const day = (s) => Date.parse(s + 'T00:00:00Z')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const longDate = (s) => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}` } // "14 Sep 2026", as stored

const readings = STAGES.map(([stage, series, flag]) => {
  const working = args[flag]
  if (!working || !DATE.test(working)) fail(`--${flag} must be YYYY-MM-DD, got "${working ?? ''}"`)
  const behind = Math.round((day(asOf) - day(working)) / 864e5)
  if (behind < 0 || behind > 730) fail(`--${flag} ${working} is ${behind} days before --as-of ${asOf}; check the dates`)
  return { stage, series, working, behind }
})

// Keep every earlier reading; replace any row for the same stage and date
const header = 'stage,as_of,working_on,days_behind'
const kept = fs.existsSync(CSV)
  ? fs.readFileSync(CSV, 'utf8').trim().split(/\r?\n/).slice(1).filter((l) => l && l.split(',')[1] !== asOf)
  : []
const added = readings.map((r) => [r.stage, asOf, r.working, r.behind].join(','))
const rows = [...kept, ...added].sort((a, b) => a.split(',')[1].localeCompare(b.split(',')[1]) || STAGES.findIndex((s) => s[0] === a.split(',')[0]) - STAGES.findIndex((s) => s[0] === b.split(',')[0]))
fs.writeFileSync(CSV, [header, ...rows].join('\r\n') + '\r\n') // CRLF, like the other official CSVs

console.log(`Recorded NVC Timeframes as of ${asOf} in ${path.relative(ROOT, CSV)} (${rows.length / 3} readings so far):`)
for (const r of readings) console.log(`  ${r.stage.padEnd(26)} working on ${r.working}, ${r.behind} days behind`)
if (rows.at(-1).split(',')[1] !== asOf) console.log(`\nThe record has a newer reading (${rows.at(-1).split(',')[1]}), so the pages stay as they are. If ${asOf} should be newer, check its year.`)
else updatePages()

function updatePages() {
  // The phase charts mark NVC's own figures from data-nvc-* attributes, and the
  // typical-wait pill gives the total at NVC's pace from the same attributes.
  const by = Object.fromEntries(readings.map((r) => [r.stage, r.behind]))
  const attrs = `data-nvc-asof="${asOf}" data-nvc-creation="${by['Case creation']}" data-nvc-review="${by['Document review']}"`
  for (const rel of ['public/data/dashboard.html', 'public/data/wait-times.html']) {
    const file = path.join(ROOT, rel), html = fs.readFileSync(file, 'utf8')
    const next = html.replace(/data-nvc-asof="[^"]*" data-nvc-creation="[^"]*" data-nvc-review="[^"]*"/g, attrs)
    if (next !== html) { fs.writeFileSync(file, next); console.log(`Updated the NVC chart markers in ${rel}`) }
  }
  // /data/how-long's own log has a row for each day its figures change.
  const log = path.join(ROOT, 'data/timeline-lines.csv'), lines = fs.readFileSync(log, 'utf8').trim().split('\n')
  const row = lines.at(-1).split(','), col = lines[0].split(',').indexOf('nvc_review_days'), today = localToday()
  if (row[col] !== String(by['Document review'])) {
    if (row[0] === today) lines.pop()
    row[0] = today
    row[col] = by['Document review']
    fs.writeFileSync(log, [...lines, row.join(',')].join('\n') + '\n')
    console.log('Added the review wait to data/timeline-lines.csv')
  }
  for (const [script, ...flags] of [['scripts/data-snapshots/refresh.mjs', '--fill'], ['scripts/facts/fill.mjs']]) {
    console.log('')
    try { process.stdout.write(execFileSync(process.execPath, [path.join(ROOT, script), ...flags], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })) } catch {
      console.error(`\n${script} stopped, so the pages are not finished. Fix the problem and run this command again with the same dates.`)
      process.exit(1)
    }
  }
  console.log('\nNews is not updated. If a news item follows these waits, edit public/js/news.js.')
}

console.log('\nSQL for Supabase (national_stats):\n')
console.log(`INSERT INTO public.national_stats
  (source, series, period_type, period_start, period_label, value, unit, source_title, source_url)
VALUES
${readings.map((r) => `  ('nvc_timeframes', '${r.series}', 'day', '${asOf}', 'Working on ${longDate(r.working)}', ${r.behind}, 'days', 'NVC Timeframes page', '${URL}')`).join(',\n')}
ON CONFLICT (source, series, period_start) DO UPDATE
  SET value = EXCLUDED.value, period_label = EXCLUDED.period_label
RETURNING series, period_start, value;`)

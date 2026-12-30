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
// national_stats table. Running it again with the same dates is safe. If a
// step fails, every file goes back.
//
// Two more flags: --instead-of YYYY-MM-DD removes a reading saved under the
// wrong "As of" date, and --sure accepts a wait far from the week before.
// Standard library only.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { localToday, sourceFiles } from '../facts/fill.mjs'
import { longDate as siteDate } from '../facts/values.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const CSV = path.join(ROOT, 'data/official-stats/nvc_timeframes.csv')
const URL = 'https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html'

// The page's three stages: CSV name, national_stats series, command-line flag
const STAGES = [
  ['Case creation', 'case_creation_days_behind', 'case-creation'],
  ['Document review', 'document_review_days_behind', 'document-review'],
  ['Public Inquiry Form reply', 'public_inquiry_form_reply_days_behind', 'inquiry'],
]

const args = Object.fromEntries(
  process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map((a) => a.split(/[\s=]+/))
)
const day = (s) => Date.parse(s + 'T00:00:00Z')
const fail = (msg) => { console.error(msg + '\n\nUsage: npm run nvc:record -- --as-of YYYY-MM-DD --case-creation YYYY-MM-DD --document-review YYYY-MM-DD --inquiry YYYY-MM-DD [--instead-of YYYY-MM-DD] [--sure]'); process.exit(1) }
// Checks the calendar too: 2027-02-30 looks right and does not exist.
const date = (flag) => {
  const s = args[flag] ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) fail(`--${flag} must be a date as YYYY-MM-DD, got "${s}"`)
  if (!Number.isFinite(day(s)) || new Date(day(s)).toISOString().slice(0, 10) !== s) fail(`--${flag} ${s} is not a real date`)
  return s
}
const asOf = date('as-of')
if (asOf > localToday()) fail(`--as-of ${asOf} is in the future; use the "As of" date on NVC's page`)
const insteadOf = 'instead-of' in args ? date('instead-of') : null

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const longDate = (s) => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}` } // "14 Sep 2026", as stored

const stored = fs.existsSync(CSV) ? fs.readFileSync(CSV, 'utf8').trim().split(/\r?\n/).slice(1).filter(Boolean) : []
if (insteadOf && !stored.some((l) => l.split(',')[1] === insteadOf)) fail(`--instead-of ${insteadOf}: the record has no reading with that date`)
// Keep every other reading; replace any row for the same stage and date
const kept = stored.filter((l) => ![asOf, insteadOf].includes(l.split(',')[1]))

const readings = STAGES.map(([stage, series, flag]) => {
  const working = date(flag)
  const behind = Math.round((day(asOf) - day(working)) / 864e5)
  if (behind < 0 || behind > 730) fail(`--${flag} ${working} is ${behind} days before --as-of ${asOf}; check the dates`)
  const before = kept.map((l) => l.split(',')).filter((r) => r[0] === stage && r[1] < asOf).at(-1)
  if (before && Math.abs(behind - before[3]) > 60 && !('sure' in args)) fail(`--${flag} ${working} makes the wait ${behind} days, and it was ${before[3]} on ${before[1]}. Check the date and its year. If it is right, add --sure`)
  return { stage, series, working, behind }
})

const header = 'stage,as_of,working_on,days_behind'
const added = readings.map((r) => [r.stage, asOf, r.working, r.behind].join(','))
const rows = [...kept, ...added].sort((a, b) => a.split(',')[1].localeCompare(b.split(',')[1]) || STAGES.findIndex((s) => s[0] === a.split(',')[0]) - STAGES.findIndex((s) => s[0] === b.split(',')[0]))
const csv = [header, ...rows].join('\r\n') + '\r\n' // CRLF, like the other official CSVs

console.log(`Recorded NVC Timeframes as of ${asOf} in ${path.relative(ROOT, CSV)} (${rows.length / 3} readings so far):`)
for (const r of readings) console.log(`  ${r.stage.padEnd(26)} working on ${r.working}, ${r.behind} days behind`)
if (rows.at(-1).split(',')[1] !== asOf) {
  fs.writeFileSync(CSV, csv)
  const newest = rows.at(-1).split(',')[1]
  console.log(`\nThe record has a newer reading (${newest}), so the pages stay as they are.\nIf ${newest} was a mistake, run this again and add --instead-of ${newest}`)
} else {
  // A half-finished update would look finished next time, so if a step fails
  // every file goes back.
  const LOG = 'data/timeline-lines.csv', SITEMAP = 'public/sitemap.xml'
  const before = new Map([path.relative(ROOT, CSV), LOG, SITEMAP, ...sourceFiles(ROOT)].map((f) => [f, read(f)]))
  try {
    fs.writeFileSync(CSV, csv)
    updatePages(before, LOG, SITEMAP)
  } catch (err) {
    if (err.status == null) console.error(err.message) // a script that stopped has said why
    for (const [f, text] of before) if (read(f) !== text) write(f, text)
    console.error('\nNothing was changed, because a step failed. Fix it and run the same command again.')
    process.exit(1)
  }
}

function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8') }
function write(f, text) { fs.writeFileSync(path.join(ROOT, f), text) }
function step(script, ...flags) {
  console.log('')
  process.stdout.write(execFileSync(process.execPath, [path.join(ROOT, script), ...flags], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }))
}

function updatePages(before, LOG, SITEMAP) {
  const WAITS = 'public/data/wait-times.html', HOW_LONG = 'public/data/how-long.html', HOME = 'public/index.html'
  // The phase charts mark NVC's own figures from data-nvc-* attributes, and the
  // typical-wait pill gives the total at NVC's pace from the same attributes.
  const by = Object.fromEntries(readings.map((r) => [r.stage, r.behind]))
  const attrs = `data-nvc-asof="${asOf}" data-nvc-creation="${by['Case creation']}" data-nvc-review="${by['Document review']}"`
  for (const f of ['public/data/dashboard.html', WAITS]) write(f, read(f).replace(/data-nvc-asof="[^"]*" data-nvc-creation="[^"]*" data-nvc-review="[^"]*"/g, attrs))
  step('scripts/data-snapshots/refresh.mjs', '--fill')
  step('scripts/facts/fill.mjs')

  // The total at today's pace follows NVC's figures, so its history says so.
  const pace = (html) => html.match(/data-draw="nvc-pace"[^>]*>([^<]*)</)[1]
  const [was, now] = [pace(before.get(WAITS)), pace(read(WAITS))]
  if (was !== now) write(WAITS, read(WAITS).replace(/(<details class="page-history[\s\S]*?<p[^>]*>[^<]*)(<\/p>)/, (all, entry, end) => `${entry} My estimate for all the steps at today&#8217;s pace is now ${now} (was ${was}).${end}`))

  if (read(HOW_LONG) !== before.get(HOW_LONG)) {
    const today = localToday()
    // /data/how-long's own log has a row for each day its figures are updated.
    const lines = read(LOG).trim().split('\n'), row = lines.at(-1).split(',')
    if (row[0] === today) lines.pop()
    row[0] = today
    row[lines[0].split(',').indexOf('nvc_review_days')] = by['Document review']
    write(LOG, [...lines, row.join(',')].join('\n') + '\n')
    // The homepage repeats that page's estimate and the date it was updated.
    // News items there carry their own dates.
    write(HOME, read(HOME).split(/(<!-- news list:[\s\S]*?<!-- \/news list -->)/).map((part, i) => (i % 2 ? part
      : part.replace(/(updated )<time datetime="[^"]*">[^<]*<\/time>/gi, `$1<time datetime="${today}">${siteDate(today)}</time>`))).join(''))
    write(SITEMAP, read(SITEMAP).replace(/(<loc>https:\/\/www\.americanvisaguide\.com\/<\/loc>\s*<lastmod>)[^<]*/, `$1${today}`))
    console.log(`\nThe homepage's "Updated" dates and ${LOG} now match /data/how-long.`)
  }
  console.log('\nNews is not updated. If a news item follows these waits, edit public/js/news.js.')
}

console.log('\nSQL for Supabase (national_stats):\n')
if (insteadOf && insteadOf !== asOf) console.log(`DELETE FROM public.national_stats WHERE source = 'nvc_timeframes' AND period_start = '${insteadOf}';\n`)
console.log(`INSERT INTO public.national_stats
  (source, series, period_type, period_start, period_label, value, unit, source_title, source_url)
VALUES
${readings.map((r) => `  ('nvc_timeframes', '${r.series}', 'day', '${asOf}', 'Working on ${longDate(r.working)}', ${r.behind}, 'days', 'NVC Timeframes page', '${URL}')`).join(',\n')}
ON CONFLICT (source, series, period_start) DO UPDATE
  SET value = EXCLUDED.value, period_label = EXCLUDED.period_label
RETURNING series, period_start, value;`)

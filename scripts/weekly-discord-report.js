#!/usr/bin/env node
// Weekly London community report for the #london Discord channel.
//
// Run on a Saturday. It prints two Discord-ready messages:
//   1. Interviews, medicals and flights for the FOLLOWING week (Mon-Sun).
//   2. I-130 approvals and DQs for the week that is ending (Mon-Sun, i.e. the
//      Monday before the Saturday through the Sunday after it).
// They are separate because Discord caps a message at 2,000 characters.
// Before them it prints a private review block: the usernames in the messages
// whose owners have not said Yes to the weekly list. Never post that block.
//
// Usage:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/weekly-discord-report.js
//   node scripts/weekly-discord-report.js --date 2026-09-26   (report as of that day)
//   node scripts/weekly-discord-report.js --json rows.json    (offline, from a JSON export)
//
// NEXT_PUBLIC_SUPABASE_URL is accepted as a fallback for SUPABASE_URL. The anon
// key no longer works: form_responses holds member emails, so only the service
// role can read it (migration 0021). Keep the service role key out of the shell
// history and out of the repo.

const fs = require('fs')
const { onePerCase } = require('../api/_lib/phases.js')

const EMBASSY = 'London, United Kingdom'
const FILLOUT_URL = 'https://forms.fillout.com/t/dTRqnkx9uxus'
const GUIDE_URL = 'https://www.americanvisaguide.com/guide'
const DATA_URL = 'https://www.americanvisaguide.com/'
const DISCORD_LIMIT = 2000

// --- Dates (all calendar dates, handled as UTC midnight to avoid DST drift) ---

const parseDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${s}`)
  return d
}
const iso = (d) => d.toISOString().slice(0, 10)
const addDays = (d, n) => new Date(d.getTime() + n * 86400000)

// Monday of the ISO week containing d.
const mondayOf = (d) => addDays(d, -((d.getUTCDay() + 6) % 7))

const reportWindows = (runDate) => {
  const thisMonday = mondayOf(runDate)
  const nextMonday = addDays(thisMonday, 7)
  return {
    upcoming: { from: iso(nextMonday), to: iso(addDays(nextMonday, 6)) },
    previous: { from: iso(thisMonday), to: iso(addDays(thisMonday, 6)) },
  }
}

const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY',
  'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
const titleCase = (s) => s[0] + s.slice(1).toLowerCase()

const dayHeading = (s) => {
  const d = parseDate(s)
  return `${DAY_NAMES[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`
}
const shortDate = (s) => {
  const d = parseDate(s)
  return `${titleCase(MONTHS[d.getUTCMonth()]).slice(0, 3)} ${d.getUTCDate()}`
}

// --- Report building ---

const inWindow = (value, w) => {
  if (!value) return false
  const day = String(value).slice(0, 10)
  return day >= w.from && day <= w.to
}

// Usernames are stored lower-cased by api/submit.js; Discord handles are
// case-insensitive, so the lower-cased form is still the right handle.
const mention = (row) => `@${row.username_raw || 'unknown'}`

// A member who asks to be left off keeps their timeline: replace username_raw
// with off-list-<row id>. The statistics still count the row; this report skips it.
const OFF_LIST = /^off-list-\d+$/i
// An unanswered record stays in the report, and reviewList() flags its username.
// Before posting, Erin confirms the member is in the London Discord.
const saidNo = (row) => /^no\b/i.test(String(row.discord_list || '').trim())
const nameKey = (row) => String(row.username_raw || '').trim().toLowerCase()

// The rows the report may use. A No covers every row with that username, even
// one that says Yes. Rows with no username are judged one by one.
const withoutOptOuts = (rows) => {
  const no = new Set(rows.filter(saidNo).map(nameKey).filter(Boolean))
  return rows.filter(r => !saidNo(r) && !no.has(nameKey(r)) && !OFF_LIST.test(nameKey(r)))
}

// Rows whose `field` falls in the window, sorted by date then username, one
// entry per username (a member can have duplicate rows).
const pick = (rows, field, w) => {
  const seen = new Set()
  return rows
    .filter(r => inWindow(r[field], w))
    .map(r => ({ date: String(r[field]).slice(0, 10), who: mention(r) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.who.localeCompare(b.who))
    .filter(e => {
      const key = `${e.date}|${e.who}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

// Group by day, in the same layout as the hand-written posts:
//   **WEDNESDAY SEPTEMBER 30**
//   @user1
//   @user2
const byDay = (entries) => {
  if (!entries.length) return '*none noted*'
  const lines = []
  let current = null
  for (const e of entries) {
    if (e.date !== current) {
      if (current) lines.push('')
      lines.push(`**${dayHeading(e.date)}**`)
      current = e.date
    }
    lines.push(e.who)
  }
  return lines.join('\n')
}

const byName = (entries) => entries.length
  ? entries.map(e => `${e.who} (${shortDate(e.date)})`).join('\n')
  : '*none noted*'

// Same rule as nextInterview() in api/data.js: once a member reports a
// reschedule or re-interview, `interview` keeps the original date and the
// appointment to show is new_interview_at. A change with no new date yet means
// cancelled: show nothing.
const nextInterview = (r) => r.interview_change_type
  ? (r.new_interview_at ? String(r.new_interview_at).slice(0, 10) : null)
  : r.interview

// Usernames in the messages whose owners have not said Yes, with the messages
// (1 or 2) each is in. Consent is looked up by the username shown, in the rows as
// submitted: onePerCase() fills blanks from the other reporter's row, so a merged
// row can carry someone else's Yes.
const reviewList = (rows, entriesByMessage) => {
  const saidYes = new Set(rows
    .filter(r => r.username_raw && /^yes\b/i.test(String(r.discord_list || '').trim()))
    .map(mention))
  const found = new Map()
  entriesByMessage.forEach((entries, i) => {
    for (const { who } of entries) {
      if (!saidYes.has(who)) found.set(who, (found.get(who) || new Set()).add(i + 1))
    }
  })
  return [...found]
    .map(([who, messages]) => ({ username: who.slice(1), messages: [...messages] }))
    .sort((a, b) => a.username.localeCompare(b.username))
}

// No @ before the names, so a pasted line can't mention anyone.
const formatReview = (unanswered) => [
  `===== PRIVATE REVIEW, DO NOT POST (${unanswered.length} unanswered) =====`,
  ...(unanswered.length
    ? ['No Yes on record for these usernames. Before posting, remove any you cannot confirm is in the London Discord.',
      ...unanswered.map(u => `${u.username} (${u.messages.length > 1 ? 'messages' : 'message'} ${u.messages.join(' and ')})`)]
    : ['Nobody to check.']),
].join('\n')

const buildReport = (rows, runDate) => {
  const { upcoming, previous } = reportWindows(runDate)
  // Apply opt-outs before combining rows for the same case, so dates from an
  // opted-out report cannot be copied into another member's report.
  const london = onePerCase(withoutOptOuts(rows))
    .filter(r => r.embassy === EMBASSY)
    .map(r => ({ ...r, next_interview: nextInterview(r) }))

  const interviews = pick(london, 'next_interview', upcoming)
  const medicals = pick(london, 'medical', upcoming)
  const flights = pick(london, 'flight', upcoming)
  const i130s = pick(london, 'i130_approval', previous)
  const dqs = pick(london, 'dq_date', previous)

  const range = (w) => `${shortDate(w.from)} – ${shortDate(w.to)}`

  const thisWeek = [
    `🦩🦩🦩 **Ready steady for another week of adventures!** 🦩🦩🦩`,
    `Everyone cheer for the following!!! (${range(upcoming)})`,
    '',
    '🏁 **INTERVIEWS THIS WEEK** 🏁',
    byDay(interviews),
    '',
    '⛑️ **MEDICALS THIS WEEK** ⛑️',
    byDay(medicals),
    '',
    '🚀 **FLIGHTS THIS WEEK** 🚀',
    byDay(flights),
    '',
    '**Please correct me if your info is missing!!**',
  ].join('\n')

  const lastWeek = [
    `👏 **Last week's excitement** 👏 (${range(previous)})`,
    '',
    '**I-130 APPROVALS**',
    byName(i130s),
    '',
    '**DQ**',
    byName(dqs),
    '',
    '**Please correct me if your info is missing!**',
    '',
    `📝 Add or update your timeline here: ${FILLOUT_URL}`,
    `📖 Step-by-step guide: <${GUIDE_URL}>`,
    `📊 London timelines & stats: <${DATA_URL}>`,
  ].join('\n')

  return {
    windows: { upcoming, previous },
    counts: { interviews: interviews.length, medicals: medicals.length,
      flights: flights.length, i130s: i130s.length, dqs: dqs.length },
    messages: [thisWeek, lastWeek],
    unanswered: reviewList(rows, [[...interviews, ...medicals, ...flights], [...i130s, ...dqs]]),
  }
}

// --- Data ---

const fetchRows = async () => {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const missing = [!url && 'SUPABASE_URL', !key && 'SUPABASE_SERVICE_ROLE_KEY'].filter(Boolean)
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`)

  const select = 'username_raw,case_id,submitted_at,embassy,interview,interview_change_type,new_interview_at,' +
    'medical,flight,i130_approval,dq_date,discord_list'
  const res = await fetch(
    `${url}/rest/v1/form_responses?embassy=eq.${encodeURIComponent(EMBASSY)}&select=${select}`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  )
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`)
  return res.json()
}

const parseArgs = (argv) => {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--date') args.date = argv[++i]
    else if (argv[i] === '--json') args.json = argv[++i]
    else throw new Error(`Unknown argument: ${argv[i]}`)
  }
  return args
}

const main = async () => {
  const args = parseArgs(process.argv.slice(2))
  const runDate = args.date ? parseDate(args.date) : parseDate(iso(new Date()))
  const rows = args.json ? JSON.parse(fs.readFileSync(args.json, 'utf8')) : await fetchRows()
  const report = buildReport(rows, runDate)

  // First, so it can't trail a message that is copied to the end of the output.
  console.log(`${formatReview(report.unanswered)}\n`)
  report.messages.forEach((m, i) => {
    console.log(`===== MESSAGE ${i + 1} of ${report.messages.length} (${m.length} chars) =====`)
    console.log(m)
    console.log('')
    if (m.length > DISCORD_LIMIT) {
      console.error(`WARNING: message ${i + 1} is over Discord's ${DISCORD_LIMIT}-character limit; split it before posting.`)
    }
  })
}

if (require.main === module) {
  main().catch(err => { console.error(err.message); process.exit(1) })
}

module.exports = { buildReport, reportWindows }

#!/usr/bin/env node
// Brings the members' pages up to date in one step: the saved figures, the
// numbers inside sentences, the "as of" dates, the page history and the
// sitemap. A number in a sentence is marked where it stands:
//   after <span data-member="waiting.days">209</span> days
// The wording around it is never changed. See docs/weekly-refresh.md.
//
//   npm run data:weekly                 update the pages, and say what changed
//   npm run data:weekly -- --check      say what would change, and write nothing
//   npm run data:weekly -- --body f.md  also save the pull request's text
//   npm run data:weekly -- --baseline d also compare with the pages in folder d,
//                                       the last ones Erin approved
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordChange, touchSitemap } from '../facts/fill.mjs';
import { longDate } from '../facts/values.mjs';
import { API, METHODS_API, fillCells, getJson, snapshotFor, stampCountDate, withMethods, writeSnapshot } from './refresh.mjs';

const DASHBOARD = 'public/data/dashboard.html';
const SNAPSHOT_PAGES = ['wait-times', 'interview-letters', 'interviews'].map((n) => `public/data/${n}.html`);
export const PAGES = [...SNAPSHOT_PAGES, DASHBOARD];
const SITEMAP = 'public/sitemap.xml';
const LETTER = 'DQ to interview letter';
const BIG_MOVE = 10; // days a median can move before the pull request is a draft

const MARK = /(<span data-member="([^"]+)">)([^<]*)(<\/span>)/g;
const words = (html) => html.split(/<[^>]*>/).join('').replace(/&#8217;|&rsquo;/g, '’').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const oldestWaiting = (data) => (data.awaiting_il || []).toSorted((a, b) => a.dq_month.localeCompare(b.dq_month))[0];
const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
const people = (n) => (n == null ? '' : String(n));

// Each figure a sentence can quote. A figure the data does not hold is null.
export function memberValues(data, asOf) {
  const waiting = oldestWaiting(data);
  const letter = data.phases?.find((p) => p.label === LETTER);
  const margin = data.step_margins?.find((p) => p.label === LETTER);
  const track = data.letter_backtest?.[0];
  const drops = (data.il_drops || []).filter((d) => d.ils_issued >= 10 && d.median_wait != null).toSorted((a, b) => a.drop_date.localeCompare(b.drop_date));
  const quarters = (data.dq_quarters || []).filter((q) => q.complete && q.median_days != null);
  const passport = (method) => data.passport_return?.find((p) => p.method === method)?.median_days;
  const date = (d) => d && longDate(d);
  const quarter = (q) => q && `FY${q.fiscal_year} Q${q.fiscal_quarter}`;
  const all = {
    asof: longDate(asOf),
    'waiting.month': waiting && longDate(waiting.oldest_dq).replace(/^\d+ /, ''),
    'waiting.days': waiting && days(waiting.oldest_dq, asOf),
    'letter.median': letter?.median_days, 'letter.n': letter?.n, 'letter.unaccounted': letter?.unaccounted,
    'letter.low': margin?.low, 'letter.high': margin?.high, 'letter.drops': margin?.groups,
    'track.drops': track?.batches, 'track.first': date(track?.first_batch), 'track.last': date(track?.last_batch),
    'track.longer': track?.longer, 'track.same': track?.same, 'track.shorter': track?.shorter,
    'track.miss': track?.typical_miss_days, 'track.inside': track?.in_middle_half, 'track.members': track?.members,
    'drops.first.wait': drops[0]?.median_wait, 'drops.first.date': date(drops[0]?.drop_date),
    'drops.last.wait': drops.at(-1)?.median_wait, 'drops.last.date': date(drops.at(-1)?.drop_date),
    'quarters.first.wait': quarters[0]?.median_days, 'quarters.first.name': quarter(quarters[0]),
    'quarters.last.wait': quarters.at(-1)?.median_days, 'quarters.last.name': quarter(quarters.at(-1)),
    'passport.mbe': passport('Mail Boxes Etc pick-up'), 'passport.royal': passport('Royal Mail delivery'),
  };
  return new Map(Object.entries(all).map(([name, v]) => [name, v == null ? null : String(v)]));
}

export function fillMembers(html, values, where) {
  const changes = [], missing = [];
  let marks = 0;
  const out = html.replace(MARK, (all, open, name, old, close) => {
    marks += 1;
    if (!values.has(name)) throw new Error(`${where}: no member figure is called ${name}`);
    const text = values.get(name);
    if (text == null) missing.push(name);
    if (text == null || text === old) return all;
    changes.push({ name, from: old, to: text });
    return open + text + close;
  });
  if (marks !== (html.match(/\sdata-member\s*=/g) || []).length) throw new Error(`${where}: a data-member mark cannot be read. Put it on a span that holds only the figure.`);
  return { html: out, changes, missing, marks };
}

// The medians that differ between two sets of figures.
export function movedMedians(before, after) {
  const list = (d) => new Map([
    ...(d.phases || []).map((p) => [p.label, p]),
    ...(d.end_to_end || []).map((p) => ['The whole wait after I-130 approval', p]),
    ...(d.passport_return || []).map((p) => [`Passport back, ${p.method}`, p]),
    ...(d.il_drops || []).map((p) => [`Wait at the ${longDate(p.drop_date)} IL drop`, { median_days: p.median_wait, n: p.ils_issued }]),
    ...(d.dq_quarters || []).map((q) => [`Wait to letter, DQ’d ${q.quarter}`, { median_days: q.median_days, n: q.letters }]),
  ]);
  const old = list(before), now = list(after);
  return [...new Set([...old.keys(), ...now.keys()])].flatMap((label) => {
    const from = old.get(label)?.median_days ?? null, to = now.get(label)?.median_days ?? null;
    return from === to ? [] : [{ label, from, to, n: (now.get(label) ?? old.get(label)).n }];
  });
}

const LIVE = 'The charts here use live figures.';
const asDays = (v) => (v == null ? 'none' : `${v} ${v === 1 ? 'day' : 'days'}`);
const snapshotOf = (html, where) => {
  const m = html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error(`${where}: no saved figures`);
  return JSON.parse(m[1]);
};
// The figures without the ones that move because a day has passed.
const still = (data) => JSON.stringify(data, (k, v) => (k === 'days_since' ? undefined : v));

// The figures on a saved copy of the pages, or null if the copy is not whole.
export function baselineFrom(dir) {
  const files = [...SNAPSHOT_PAGES].reverse();
  if (!files.every((f) => existsSync(join(dir, f)))) return null;
  return Object.assign({}, ...files.map((f) => snapshotOf(readFileSync(join(dir, f), 'utf8'), f).data));
}

const bigMove = (m) => m.from != null && m.to != null && Math.abs(m.to - m.from) > BIG_MOVE;

// Medians that moved a little each week, and a lot since Erin last approved.
// One Erin has never approved has nothing to be measured from, so it is held as
// soon as it changes.
function whyDrifted({ baseline, after, moved }) {
  if (baseline === undefined) return [];
  if (baseline === null) return ['The last figures you approved could not be found, so slow changes were not checked.'];
  const said = new Set(moved.filter(bigMove).map((m) => m.label));
  const since = movedMedians(baseline, after);
  const never = new Set(since.filter((m) => m.from == null).map((m) => m.label));
  return [
    ...since.filter((m) => bigMove(m) && !said.has(m.label))
      .map((m) => `The median for ${m.label} has moved by more than ${BIG_MOVE} days since you last approved these figures, from ${asDays(m.from)} to ${asDays(m.to)}.`),
    ...moved.filter((m) => never.has(m.label) && m.from != null && m.to != null && !said.has(m.label))
      .map((m) => `The median for ${m.label} has changed since it first appeared, and you have not approved a figure for it. It was ${asDays(m.from)} and is now ${asDays(m.to)}.`),
  ];
}

function whyRead({ before, after, moved, missing, baseline }) {
  const why = [];
  const last = (d) => d.il_since?.[0]?.last_drop;
  const known = new Set((before.il_drops || []).map((d) => d.drop_date));
  const drops = new Set((after.il_drops || []).map((d) => d.drop_date).filter((d) => !known.has(d)));
  if (last(before) !== last(after) && last(after)) drops.add(last(after));
  for (const d of drops) why.push(`A new IL drop is recorded, on ${longDate(d)}. Decide whether it counts, and check every sentence about the last drop.`);
  const month = (d) => oldestWaiting(d)?.dq_month;
  if (month(before) !== month(after)) why.push(`The earliest DQ month still waiting for a letter was ${month(before) ?? 'none'} and is now ${month(after) ?? 'none'}.`);
  for (const m of moved) {
    // A finished quarter or a new drop is a first median, not a move.
    if (m.from == null && m.label.startsWith('Wait ')) continue;
    if (m.from == null) why.push(`${m.label} has a median for the first time: ${asDays(m.to)}.`);
    else if (m.to == null) why.push(`The median for ${m.label} disappeared. It was ${asDays(m.from)}.`);
    else if (bigMove(m)) why.push(`The median for ${m.label} moved by more than ${BIG_MOVE} days, from ${asDays(m.from)} to ${asDays(m.to)}.`);
  }
  why.push(...whyDrifted({ baseline, after, moved }));
  const total = (d) => d.key_stats?.find((k) => k.metric === 'total_members')?.value;
  if (total(after) < total(before)) why.push(`The member count fell from ${total(before)} to ${total(after)}.`);
  if (missing.length) why.push(`These marked numbers have no figure now, so they were left as they were: ${[...new Set(missing)].join(', ')}.`);
  return { why, newDrop: drops.size > 0 };
}

// A week when only dates move replaces the last such entry, so the history
// does not grow every week.
function recordDates(html, asOf, where) {
  const rest = where === DASHBOARD ? LIVE : 'No other figures changed.';
  const newest = /(<details class="page-history[^>]*>\s*<summary>[\s\S]*?<\/summary>\s*)<p[^>]*>(?:Later on )?\d{1,2} \w+ \d{4}, dates only: [^<]*<\/p>\s*/;
  return recordChange(html.replace(newest, '$1'), `dates only: the figures were checked, and the dates, day counts and totals that include them moved to ${longDate(asOf)}. ${rest}`, asOf, where);
}

function changeSentence(from, asOf, moved, where) {
  if (where === DASHBOARD) return `data update: the numbers and dates in this page’s notes moved to ${longDate(asOf)}. ${LIVE}`;
  const start = `data update: refreshed the figures from ${longDate(from)} to ${longDate(asOf)}.`;
  const list = moved.map((m) => `${m.label}, ${asDays(m.to)} (was ${m.from ?? 'none'})`).join('; ');
  return `${start} ${list ? `Medians that changed: ${list}.` : 'Some member counts changed, but no medians did.'}`;
}

// The paragraphs, list items and headings of a page, without its history.
const blocks = (html) => [...html.slice(0, html.indexOf('id="page-history"')).matchAll(/<(p|li|h[1-6]|td)\b[^>]*>[\s\S]*?<\/\1>/g)].map((m) => m[0]);
const DATES = new Set(['asof', 'waiting.days']);

// Works everything out and writes nothing. read(file) gives a file's text.
// baseline is the figures Erin last approved: null if they could not be found,
// and left out when a run on a computer does not check for slow changes.
export function update({ read, payload, baseline }) {
  const asOf = String(payload.generated_at).slice(0, 10);
  const files = new Map(), pages = new Map();
  const before = {}, after = payload.data;
  for (const f of [...SNAPSHOT_PAGES].reverse()) {
    const old = snapshotOf(read(f), f);
    if (asOf < old.as_of) throw new Error(`The new figures (${asOf}) are older than the ones on ${f} (${old.as_of}). Nothing was changed.`);
    pages.set(f, old);
    Object.assign(before, old.data);
  }
  const values = memberValues(after, asOf);
  const missing = [], toRead = [];
  let oldest = asOf;
  for (const f of PAGES) {
    const html = read(f), old = pages.get(f);
    let out, from, same, moved;
    if (old) {
      const snap = snapshotFor(html, payload);
      out = fillCells(writeSnapshot(html, snap), snap)
        .replace(/<time data-av-asof datetime="[^"]*">[^<]*<\/time>/g, `<time data-av-asof datetime="${asOf}">${longDate(asOf)}</time>`);
      [from, same, moved] = [old.as_of, still(old.data) === still(snap.data), movedMedians(old.data, snap.data)];
    } else {
      // The dashboard draws live figures. Only its dates and marks are saved.
      out = stampCountDate(html, asOf);
      [from, same, moved] = [html.match(/data-count-to="([^"]*)"/)[1], true, []];
    }
    const filled = fillMembers(out, values, f);
    out = filled.html;
    missing.push(...filled.missing);
    const names = new Set(filled.changes.map((c) => c.name).filter((n) => !DATES.has(n)));
    if (names.size) same = false;
    toRead.push(...blocks(out).filter((b) => [...b.matchAll(MARK)].some((m) => names.has(m[2]))).map((b) => ({ page: f, text: words(b) })));
    if (from < oldest) oldest = from;
    if (out === html) continue;
    files.set(f, same ? recordDates(out, asOf, f) : recordChange(out, changeSentence(from, asOf, moved, f), asOf, f));
    pages.set(f, { same });
  }
  if (!files.size) return { files, draft: false, title: '', body: '', asOf };

  const moved = movedMedians(before, after);
  const { why, newDrop } = whyRead({ before, after, moved, missing, baseline });
  if (newDrop) {
    for (const f of PAGES) toRead.push(...blocks(read(f)).filter((b) => /^<\w+\b[^>]*\sdata-member-review="drop"/.test(b)).map((b) => ({ page: f, text: words(b) })));
  }
  files.set(SITEMAP, touchSitemap(read(SITEMAP), files.keys(), asOf));

  const quiet = [...files.keys()].filter((f) => pages.get(f)?.same);
  const changed = PAGES.filter((f) => files.has(f) && !quiet.includes(f));
  const name = (f) => f.replace('public', '').replace('.html', '');
  const what = moved.length ? `${moved.length} ${moved.length === 1 ? 'median' : 'medians'} changed` : changed.length ? 'member counts only' : 'dates only';
  const unique = [...new Map(toRead.map((r) => [r.page + r.text, r])).values()];
  const body = [
    ...(why.length ? ['## Read this first', '', ...why.map((w) => `- ${w}`), ''] : []),
    `Members’ figures from ${longDate(oldest)} to ${longDate(asOf)}, from the totals the site already publishes. Member-reported.`, '',
    ...(moved.length ? ['| Median | Was | Now | Members |', '|---|---|---|---|', ...moved.map((m) => `| ${m.label} | ${asDays(m.from)} | ${asDays(m.to)} | ${people(m.n)}${m.n < 30 ? ' (few cases)' : ''} |`), ''] : []),
    ...(changed.length ? [`Figures changed: ${changed.map(name).join(', ')}.`] : []),
    ...(quiet.length ? [`Dates and day counts only: ${quiet.map(name).join(', ')}.`] : []), '',
    ...(unique.length ? ['## Read these yourself', '', 'A number inside each of these changed, or it is about the last drop. The wording is yours and was not touched.', '', ...unique.map((r) => `- \`${name(r.page)}\`: ${r.text}`), ''] : []),
    'Not included: escalations and official figures.', '',
  ].join('\n');
  return { files, draft: why.length > 0, title: `Members’ figures to ${longDate(asOf)}: ${what}`, body, asOf };
}

async function main() {
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const load = async (file, url) => (file ? JSON.parse(readFileSync(file, 'utf8')) : getJson(url));
  const from = option('--from'), methods = option('--methods');
  if (!from !== !methods) throw new Error('give --from and --methods together');
  const payload = withMethods(await load(from, API), await load(methods, METHODS_API));
  const approved = option('--baseline');
  const r = update({ read: (f) => readFileSync(join(root, f), 'utf8'), payload, baseline: approved ? baselineFrom(approved) : undefined });
  if (!args.includes('--check')) for (const [f, text] of r.files) writeFileSync(join(root, f), text);
  if (option('--body')) writeFileSync(option('--body'), r.body);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${r.files.size > 0}\ndraft=${r.draft}\ntitle=${r.title}\n`);
  console.log(r.files.size ? `${r.title}${r.draft ? ' (draft)' : ''}\n\n${r.body}` : 'Every page already holds these figures.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });

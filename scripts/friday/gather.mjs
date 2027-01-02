#!/usr/bin/env node
// Lists what is waiting for Erin this week, as JSON. The Friday job starts here.
//
//   npm run friday:gather [-- --saved <folder of saved sources>]
//
// It reads the repository and GitHub's public list of pull requests, and
// changes nothing. If GitHub can't be read, it says so under couldNotCheck and
// gives the rest. See docs/friday-email.md.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { reviewedPages } from '../freshness/build.mjs';
import { loadNews } from '../news/fill.mjs';
import { pickPages, savedCopies } from './pages.mjs';

const REPO = 'erindyersaxon/american-visa-guide';
const REFRESH = 'data/weekly-refresh'; // the Wednesday job's branch
const REVIEW_EVERY = 60; // days, from docs/style-guide.md
const AHEAD = 14;
const BOT = 'github-actions[bot]'; // merges a clean week by itself

const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

export function isLastFriday(iso) {
  return new Date(iso).getUTCDay() === 5 && addDays(iso, 7).slice(0, 7) !== iso.slice(0, 7);
}

// Anyone can open a pull request from a fork with the same branch name.
const isRefresh = (p) => p.head.ref === REFRESH && p.base.ref === 'main' && p.head.repo?.full_name === p.base.repo.full_name;

const mergedSince = (p, day) => p.merged_at?.slice(0, 10) >= day;

function pageAges(pages, today) {
  const dates = pages.map((p) => p.date);
  const over60 = dates.filter((d) => addDays(d, REVIEW_EVERY) < today).length;
  const soon = dates.filter((d) => addDays(d, REVIEW_EVERY) < addDays(today, AHEAD)).length;
  return { over60, within14: soon - over60, oldest: dates[0] ?? null };
}

export function gather({ root, today, pulls, saved = [] }) {
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const couldNotCheck = [];
  if (!pulls) couldNotCheck.push({ what: 'Held or published member figures', why: 'GitHub did not answer' });

  const refreshes = (pulls ?? []).filter(isRefresh);
  const held = refreshes.find((p) => p.state === 'open');
  const lastRoundup = loadNews(read('public/js/news.js')).items.filter((i) => i.period).map((i) => i.period.to).sort().at(-1);
  const earliest = addDays(today, -30);

  const pages = reviewedPages(root);
  const nvcAsOf = read('data/official-stats/nvc_timeframes.csv').trim().split(/\r?\n/).at(-1).split(',')[1];
  return {
    today,
    lastFriday: isLastFriday(today),
    held: held ? { number: held.number, draft: held.draft, head: held.head.sha, url: held.html_url, body: held.body } : null,
    published: refreshes.filter((p) => mergedSince(p, addDays(today, -7)) && (p.merged_by?.login ?? BOT) === BOT)
      .map((p) => ({ number: p.number, url: p.html_url, mergedAt: p.merged_at })),
    pending: JSON.parse(read('data/news-queue.json')).items.filter((i) => i.status === 'pending'),
    roundupFrom: lastRoundup > earliest ? lastRoundup : earliest,
    // Erin usually sends NVC's dates on a Monday, and needn't be asked again that week.
    nvc: { asOf: nvcAsOf, ask: nvcAsOf <= addDays(today, -7) },
    dated: JSON.parse(read('data/dated-checks.json')).filter((d) => d.due <= addDays(today, AHEAD)).sort((a, b) => a.due.localeCompare(b.due)),
    pages: { ...pageAges(pages, today), check: pickPages({ pages, tried: JSON.parse(read('data/page-checks.json')), saved, today }) },
    couldNotCheck,
  };
}

// The gh command is signed in on Erin's Mac. Without
// it, GitHub allows a shared address only a few reads, so that is the fallback.
async function github(path) {
  try {
    const { stdout } = await promisify(execFile)('gh', ['api', `repos/${REPO}/pulls${path}`], { maxBuffer: 2 ** 26, timeout: 20_000 });
    return JSON.parse(stdout);
  } catch {
    const res = await fetch(`https://api.github.com/repos/${REPO}/pulls${path}`, { headers: { 'User-Agent': 'weekly-job' }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
}

async function pullRequests(today) {
  try {
    const pulls = await github('?state=all&sort=updated&direction=desc&per_page=100');
    // Only a pull request's own page says who merged it.
    return await Promise.all(pulls.map((p) => (isRefresh(p) && mergedSince(p, addDays(today, -7)) ? github(`/${p.number}`) : p)));
  } catch (e) {
    console.error(`GitHub's pull requests could not be read: ${e.message}`);
    return null;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), '../../..');
  // Erin's date, whatever time zone the machine keeps.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const at = process.argv.indexOf('--saved');
  const saved = savedCopies(at > 0 ? process.argv[at + 1] : undefined, today);
  console.log(JSON.stringify(gather({ root, today, saved, pulls: await pullRequests(today) }), null, 2));
}

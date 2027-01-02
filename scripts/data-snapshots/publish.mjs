#!/usr/bin/env node
// The last step of .github/workflows/data-refresh.yml: in a clean week, merges
// the pull request the job has just opened, then checks that the live pages
// show the new figures. In any other week it changes nothing. It merges only
// when the repository variable PUBLISH_CLEAN_FIGURES is exactly "on".
// See docs/weekly-refresh.md.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { setTimeout as sleepFor } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { PAGES } from './weekly.mjs';

export const ALLOWED = [...PAGES, 'public/sitemap.xml'];
const BOT = 'data-bot@users.noreply.github.com';
const QUEUE = 'data/news-queue.json'; // changes daily, and no page shows it
const address = (f) => f.replace('public', '').replace('.html', '');

// Why this pull request must not be merged by the job. Empty when it may be.
export function blockers({ draft, files, dirty, emails, mainChanges }) {
  const why = [];
  const extra = files.filter((f) => !ALLOWED.includes(f));
  const moved = mainChanges.filter((f) => f !== QUEUE);
  if (draft) why.push('This week needs reading first.');
  if (!files.length) why.push('The pull request has no files.');
  if (extra.length) why.push(`The pull request changes files the weekly job does not own: ${extra.join(', ')}.`);
  if (dirty.length) why.push(`The job changed files that are not in the pull request: ${dirty.join(', ')}.`);
  if (emails.some((e) => e !== BOT)) why.push('The pull request has commits the weekly job did not make.');
  if (moved.length) why.push(`The site changed while the checks ran, so they no longer cover what would go live: ${moved.join(', ')}.`);
  return why;
}

// The figures a page holds, or the dashboard's date. Null for any other page.
function figures(html) {
  const saved = html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/);
  if (saved) return JSON.stringify(JSON.parse(saved[1]));
  return html.match(/<main\b[^>]*\sdata-count-to="([^"]*)"/)?.[1] ?? null;
}

// Compares the figures and not only the date, because two runs on one day
// share a date.
export function isLive(saved, live) {
  const want = figures(saved);
  return want !== null && want === figures(live);
}

export async function waitUntilLive({ pages, read, fetchText, sleep, tries = 30 }) {
  let waiting = [...pages];
  for (let i = 0; i < tries && waiting.length; i += 1) {
    if (i) await sleep();
    const live = await Promise.all(waiting.map((f) => fetchText(f).then((html) => isLive(read(f), html)).catch(() => false)));
    waiting = waiting.filter((f, n) => !live[n]);
  }
  return waiting;
}

const run = (command, ...args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const lines = (text) => text.split('\n').filter(Boolean);

function say(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}

// What has changed on main since the commit the checks ran on.
function changesSince(base) {
  run('git', 'fetch', '--quiet', 'origin', 'main');
  return lines(run('git', 'diff', '--name-only', base, 'FETCH_HEAD'));
}

async function main() {
  const { NUMBER, HEAD_SHA, BASE_SHA, DRAFT, PUBLISH, PUBLISH_RETRY_MS, PUBLISH_SITE = 'https://www.americanvisaguide.com' } = process.env;
  for (const [name, v] of Object.entries({ NUMBER, HEAD_SHA, BASE_SHA })) if (!v) throw new Error(`${name} is missing`);
  const wait = (usual) => Number(PUBLISH_RETRY_MS ?? usual);
  const draft = DRAFT !== 'false';

  // Looks again every time, because main can change between two tries.
  const mayMerge = () => {
    const pr = JSON.parse(run('gh', 'pr', 'view', NUMBER, '--json', 'files,commits'));
    const why = blockers({
      draft,
      files: pr.files.map((f) => f.path),
      dirty: lines(run('git', 'status', '--porcelain', '--untracked-files=no')).map((l) => l.slice(3)),
      emails: pr.commits.flatMap((c) => c.authors.map((a) => a.email)),
      mainChanges: changesSince(BASE_SHA),
    });
    if (!why.length) return true;
    const text = ['Not published by the job:', '', ...why.map((w) => `- ${w}`)].join('\n');
    say(text);
    // A draft already gives its reasons at the top.
    if (!draft) run('gh', 'pr', 'comment', NUMBER, '--body', text);
    return false;
  };

  if (!mayMerge()) return;
  if (PUBLISH !== 'on') {
    say(`Would have merged pull request ${NUMBER}. Publishing is switched off.`);
    return;
  }
  for (let i = 1; ; i += 1) {
    try {
      // Refuses if anything was added after the commit that was checked.
      run('gh', 'pr', 'merge', NUMBER, '--squash', '--match-head-commit', HEAD_SHA);
      break;
    } catch {
      if (i === 5) throw new Error(`Pull request ${NUMBER} could not be merged, so nothing was published.`);
      await sleepFor(wait(10_000)); // GitHub may still be working out if it can merge
      if (!mayMerge()) return;
    }
  }
  // GitHub cannot be told which main to merge onto, so a change in the last
  // second can slip in. It is too late to stop, but not to say so.
  const slipped = changesSince(BASE_SHA).filter((f) => f !== QUEUE && !ALLOWED.includes(f));

  const late = await waitUntilLive({
    pages: PAGES,
    read: (f) => readFileSync(f, 'utf8'),
    fetchText: async (f) => (await fetch(`${PUBLISH_SITE}${address(f)}?cb=${Date.now()}`, { signal: AbortSignal.timeout(20_000) })).text(),
    sleep: () => sleepFor(wait(30_000)),
  });
  if (late.length) throw new Error(`Merged, but these pages do not show the new figures after 15 minutes: ${late.map(address).join(', ')}`);
  if (slipped.length) throw new Error(`Merged, but the site changed at the same moment, so the checks did not cover it: ${slipped.join(', ')}`);
  say('Published, and checked on the live site.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });

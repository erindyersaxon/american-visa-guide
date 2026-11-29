# "How long will it take?" Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish `/guide/how-long`: a planning range for new I-130 petitions, what each delay adds, and a monthly log that keeps it checkable.

**Architecture:** One static HTML page on the existing guide stage-page shell. `data/timeline-lines.csv` (outside `public/`) records each review; a test keeps the page's range and review date equal to the newest row. Other pages link to it.

**Tech Stack:** Plain HTML and CSS, `node --test`, Vercel static hosting with `cleanUrls`.

**Spec:** `docs/superpowers/specs/2026-11-29-how-long-page-design.md`. Read it first. Amendments A1–A3 override the sections they change.

## Global Constraints

- Page copy is the spec's "Page copy" plus A1 and A2, word for word. If Erin rejects A1 or A2, leave that copy out and drop its test line.
- Branch from `origin/main`, not local `main`. Local `main` holds an unpushed commit (`1009f73`, the public-benefits memo) that must not ship with this.
- Never push to `main`: that deploys to production. Open a PR only when Erin asks.
- "January 2027", not February.
- Every "Track My Visa" is a link to trackmyvisa.com.
- "Erin" only; no surname, member names or row-level cases in the page or its source.
- No changes to `api/data.js`, `/api/data` or the workbook's `STAGE_PAGES`.
- No inline styles or `<style>` blocks on the new page, and no classes from the "Article pages" part of `guide-article.css` (line 359 on). `table-card` and `article-table` are fine.
- Bump `?v=` for any changed CSS or JS on every page that loads it.
- Baseline: 3 tests already fail on `origin/main` (`article page guide/i130/rfe.html`, `stage page guide/interview.html`, `Stage 8 shipping guidance…`). Don't fix them here; add no new failures.

## Review Focus

1. A monthly edit changes the range in one place but not the log: test in Task 1.
2. The total row stops matching the phases: test in Task 1.
3. Tables on a phone or a screen reader: header scopes tested in Task 1, 320px checked in Task 3.
4. A stale `section-nav.js` hides the new link: test in Task 1 that every page loads the new version.
5. A wrong URL serves the homepage with status 200: Task 3 checks the title, not the status.

---

### Task 1: The page, its sidebar link and its log

**Files:**
- Create: `public/guide/how-long.html`, `data/timeline-lines.csv`, `test/how-long.test.js`
- Modify: `public/js/section-nav.js` (guide, first group), every HTML file loading it (77), `test/stage-pages.test.js` (`PAGES`), `test/fixtures/stage-ids.json`

**Interfaces:**
- Produces: URL `/guide/how-long`; section ids `phases`, `delays`, `part-way`, `changes`, `signs`, `method`; `section-nav.js?v=20261129hl`.

- [ ] **Step 1: Create a worktree from `origin/main`** on branch `how-long-page`, and copy in the spec and this plan (both uncommitted in the main checkout). Run `npm test`; expected: the 3 baseline failures only.

- [ ] **Step 2: Write the failing test** `test/how-long.test.js`

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('public/guide/how-long.html');
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&ndash;/g, '–').replace(/&rsquo;/g, '’')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/’/g, "'");
const [head, ...rows] = read('data/timeline-lines.csv').trim().split('\n').map((l) => l.split(','));
const last = Object.fromEntries(head.map((h, i) => [h, rows.at(-1)[i]]));

test('the log has the agreed columns', () => {
  assert.deepEqual(head, ['checked_on', 'i130_front_pd', 'nvc_review_days', 'london_last_dq',
    'london_last_letter', 'range_low', 'range_high']);
});

test('the page matches the newest row of the log', () => {
  const t = text(html);
  assert.match(html, new RegExp(`<time datetime="${last.checked_on}">`));
  assert.ok(t.includes(`plan for about ${last.range_low} to ${last.range_high} months`));
  assert.ok(t.includes(`about ${last.nvc_review_days} days behind`));
});

test('the phases add up to the total', () => {
  const section = html.slice(html.indexOf('id="phases"'), html.indexOf('id="delays"'));
  const trs = section.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).match(/\d+(\.\d+)?/g).map(Number)));
  assert.equal(trs.length, 4);
  const total = trs.pop();
  total.forEach((want, col) => want.forEach((n, i) =>
    assert.equal(Math.round(trs.reduce((sum, r) => sum + (r[col][i] ?? r[col][0]), 0)), n,
      `column ${col}, value ${i}`)));
});

test('every table header says what it heads', () => {
  for (const th of html.match(/<th\b[^>]*>/g)) assert.match(th, /scope="(col|row)"/, th);
});

test('Track My Visa is always a link', () => {
  const outside = html.replace(/<a\b[\s\S]*?<\/a>/g, '').replace(/<head>[\s\S]*?<\/head>/, '');
  assert.doesNotMatch(outside, /Track My Visa/);
  assert.match(html, /href="https:\/\/trackmyvisa\.com/);
});

test('the page labels its estimates and says when to distrust them', () => {
  const t = text(html);
  for (const s of ['our planning estimate, not a measurement', 'nobody can give you a date',
    'This is our weakest estimate', 'moved again to January 2027',
    'assumes that pace recovers', 'more than six weeks old']) assert.ok(t.includes(s), s);
});

test('every page that loads the sidebar loads the new build', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : p.endsWith('.html') ? [p] : [];
  });
  for (const f of walk(path.join(ROOT, 'public'))) {
    const m = fs.readFileSync(f, 'utf8').match(/section-nav\.js\?v=([0-9a-z]+)/);
    if (m) assert.equal(m[1], '20261129hl', f);
  }
});
```

- [ ] **Step 3: Run it.** `node --test test/how-long.test.js`. Expected: FAIL, no such file `how-long.html`.

- [ ] **Step 4: Create the log** `data/timeline-lines.csv`, no spaces after commas:

```csv
checked_on,i130_front_pd,nvc_review_days,london_last_dq,london_last_letter,range_low,range_high
2026-11-29,2025-03-06,70,2026-04-14,2026-07-14,28,37
```

- [ ] **Step 5: Create the page.** Copy the `<head>`, skip link, nav, `.wrap`/`main`, footer, back-to-top button and scripts from `public/guide/waiting.html`, leaving out `live-notice.js` and `il-interview.js`. Set title, description, canonical and og tags from the spec. Then:
  - Breadcrumb Home › Guide › How long will it take?
  - `header.article-header`: H1, `p.article-meta` (two spans; the date as `<time datetime="2026-11-29">29 November 2026</time>`), `div.article-summary` (spec's two paragraphs), then A2 as a `<p>`.
  - `<div data-glossary></div>`
  - Six `section.section.stage-content` with the ids in Interfaces order, each with the spec's H2. The four tables are `div.table-card > table.article-table`, with `th scope="col"` in `thead` and the first cell of each body row as `th scope="row"`.
  - Phase names in `#delays` are H3s. A1 goes after "according to Track My Visa."

- [ ] **Step 6: Add the sidebar link** `{ href: '/guide/how-long', text: 'How long will it take?' }` after "Guide overview", and change `20261127cdr` to `20261129hl` after `section-nav.js?v=` on all 77 pages plus the new one.

- [ ] **Step 7: Register the page** by adding `'how-long'` to `PAGES` in `test/stage-pages.test.js`, and to `stage-ids.json`:
  `"guide/how-long.html": ["nav-placeholder","main-content","phases","delays","part-way","changes","signs","method","footer-placeholder","back-top"]`. Use the page's real order for the last two, matching `guide/waiting.html`.

- [ ] **Step 8: Run `npm test`.** Expected: `how-long.test.js`, `stage page guide/how-long.html` and its breadcrumb test pass; only the 3 baseline failures remain.

- [ ] **Step 9: Commit** `Add the "How long will it take?" guide page`, including the spec and plan.

### Task 2: Links to the page, and the hub's NVC wait

**Files:**
- Modify: `public/guide.html` (`#stages`; NVC row), `public/index.html` (`.home-nav`), `public/data/wait-times.html` (`.trend-note` by "Historical data"), `public/guide/i130.html` (`#i130-status`, last paragraph), `public/sitemap.xml`, `vercel.json`
- Test: `test/how-long.test.js`

**Interfaces:** Consumes `/guide/how-long` from Task 1.

- [ ] **Step 1: Add the failing test**

```js
test('newcomers can find the page', () => {
  for (const p of ['guide.html', 'index.html', 'data/wait-times.html', 'guide/i130.html'])
    assert.match(read(`public/${p}`), /href="\/guide\/how-long"/, p);
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/www\.americanvisaguide\.com\/guide\/how-long<\/loc>/);
  const { redirects } = JSON.parse(read('vercel.json'));
  assert.deepEqual(redirects.find((r) => r.source === '/guide/how-long.html'),
    { source: '/guide/how-long.html', destination: '/guide/how-long', permanent: true });
});

test('the hub no longer promises a 14-day NVC review', () => {
  const hub = read('public/guide.html');
  assert.doesNotMatch(hub, /~14 days per review/);
  assert.ok(hub.includes('Review about 70 days behind (23 November 2026)'));
});
```

- [ ] **Step 2: Run it.** Expected: both FAIL.
- [ ] **Step 3: Add the links:**
  - Guide hub, a `<p>` before the table: `Filing now? See <a href="/guide/how-long">how long it will take</a>.`
  - Homepage, after the "Browse by section" label: `<p class="home-nav__lead">Filing now? See <a href="/guide/how-long">how long it will take</a>.</p>`, with `.home-nav__lead { margin-bottom: var(--space-5); }` beside `.home-nav__label` in the page's styles.
  - Wait times, end of the note: `Filing now? See <a href="/guide/how-long">how long to plan for</a>.`
  - I-130 status box, end of the last paragraph: `<a href="/guide/how-long">What this means for your whole timeline →</a>`
- [ ] **Step 4: Change the hub's NVC cell, the sitemap (`lastmod` 2026-11-29) and the redirect.**
- [ ] **Step 5: Run `npm test`.** Expected: only the 3 baseline failures.
- [ ] **Step 6: Commit** `Link to the timeline page and correct the hub's NVC wait`.

### Task 3: Check it in the browser

- [ ] **Step 1: Serve the worktree's `public/`** through a `.claude/launch.json` entry, and open `/guide/how-long.html`.
- [ ] **Step 2: At 1280px and 320px:** no sideways page scroll (`document.documentElement.scrollWidth <= innerWidth`); tables scroll inside their card; range visible on the first desktop screen; sidebar marks the page; no console errors.
- [ ] **Step 3: Check every link on the page** opens a page with the expected title, and that each figure matches the spec.
- [ ] **Step 4: Run `npm run build:search`** and confirm `how-long` is indexed. Don't commit generated files unless they're already tracked.
- [ ] **Step 5: Show Erin screenshots** of both widths. Ask before pushing the branch or opening a PR.
- [ ] **Step 6: After Erin merges:** confirm `https://www.americanvisaguide.com/guide/how-long` has the title `How long will it take? | American Visa Guide`. If it looks stale, retry with `?cb=1`.

# Margins, Curve and Track Record on the Site (PR 3 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the margin, the letter wait curve and how our past estimates did, in plain words, and put the same rules on the site and Zenodo.

**Architecture:** The backtest is a pure function in `api/_lib/phases.js`, returned by `/api/data?methods=1` with the margins and curve. `refresh.mjs` copies those results into the dated snapshots on `/data/wait-times` and `/data/interview-letters`. The dashboard is live, so `/api/dashboard` works out one margin, for the letter wait.

**Tech Stack:** Node ES modules, `node --test`, d3 in `public/js/av-charts.js`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-19-statistical-methodology-design.md`

## Global Constraints

- Branch `claude/margins-on-site`, from `origin/main`. Ask Erin before pushing, opening a PR or merging. Never run `npm run zenodo` with `--publish`.
- Plain words on the site: "margin", "middle half", "members we can't account for". Never "confidence interval", "Kaplan-Meier", "censored" or "bootstrap".
- A percentage marked `do_not_quote` never appears as a number in text, a table, a tooltip or an aria label.
- No usernames, exact waits or results for one batch on a page, page source included.
- Every figure has an as-of date. Change history on every page changed: these are updates, not corrections.
- Bump `?v=` on every page that loads a changed CSS or JS file. No em dashes. Every Track My Visa mention links to https://trackmyvisa.com.
- Joining after a letter does not change a wait. Never say it does (Erin, 19 December 2026).

## Review Focus

1. Snapshot, prose and tables on a page must agree after a refresh (Task 2).
2. A reader on a phone, or using a screen reader, must get the same facts as the chart (Task 3).
3. An unquotable point must not leak its number through a tooltip, table or label (Task 3).
4. A missing margin must read as a sentence, never "null to null" (Task 2).
5. The backtest must use only what was known the day before each batch (Task 1).

## Backtest trial (19 December 2026)

For each regular batch with at least 5 members, rebuild the DQ to letter median from letters sent before that batch, then compare it with the median wait in the batch. Skip batches where the earlier figure had fewer than 10 members.

| Result | Value |
|---|---|
| Batches compared | 14, from 21 July 2025 to 14 July 2026 |
| Batch waited longer / the same (within a day) / shorter | 11 / 3 / 0 |
| Typical miss (median) | 12.5 days |
| Members inside our middle half | 55 of 164 (34%); about half if waits had held steady |

It uses today's records, so it shows what the method would have said, not what the site printed at the time.

---

### Task 1: The backtest

**Files:** Modify `api/_lib/phases.js`, `api/data.js`, `scripts/fair/methods.mjs`, `scripts/fair/methods-doc.mjs`, `scripts/fair/lib.mjs`; Test `test/phases.test.js`, `test/api-data.test.js`, `test/methods.test.js`, `test/fair.test.js`

**Interfaces (produces):** `letterBacktest(standard): { batches, longer, same, shorter, typical_miss_days, members, in_middle_half, first_batch, last_batch }`, returned as `body.methods.backtest`. Null when fewer than 5 batches can be compared.

- [ ] **Step 1: Write failing tests.** A letter, interview or medical dated on or after the batch day never changes that batch's earlier figure. Batches under 5 members and earlier figures under 10 are skipped. Fewer than 5 batches gives null. Equal waits in every batch give `same` = `batches` and a miss of 0. `checkMethods` stops the export when `backtest` is undefined.
- [ ] **Step 2: Run** `node --test test/phases.test.js test/api-data.test.js test/methods.test.js test/fair.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Rebuild each earlier figure with `londonIntervals`, so it uses the site's own window. Export `backtest.csv` (one row, the fields above) with dictionary entries. Rule wording:
  - `backtest` plain: "We check our letter wait against what happened next, and say how far off it was."
  - `backtest` technical: "For each letter batch of 5 or more members, the DQ to letter median is rebuilt from letters sent before it and compared with the batch's own median. `backtest.csv` gives the result. It uses today's records, not the figures published at the time."
  - All 12 rules are live in both places. `METHODS_VERSION` is `1.2` for both. The README sentence about the site being behind goes.
- [ ] **Step 4: Run** `npm test`. Expected: only the methodology page rule list fails, until Task 4 rebuilds it.
- [ ] **Step 5: Commit** "Check past letter estimates against what happened".

### Task 2: Margins and the track record on wait times and the dashboard

**Files:** Modify `scripts/data-snapshots/refresh.mjs`, `api/_lib/dashboard-calcs.js`, `public/data/wait-times.html`, `public/data/dashboard.html`; Test `test/data-pages.test.js`, `test/av-charts.test.js`

**Interfaces:** Snapshot and dashboard data gain `letter_margin: [{ low, high, groups }]`. Snapshots also gain `step_margins: [{ step, label, low, high, approximate }]`, `letter_curve` (rows with `quarter`, `members`, `day`, and the percentages, which are null when `do_not_quote` is true, except for drawing: see Task 3) and `letter_backtest: [{...}]`.

- [ ] **Step 1: Write failing tests.** The margin, batch count and backtest numbers in each page's text equal its snapshot. A null margin shows "Too few letter batches for a margin". `refresh.mjs --check` reports a page whose margins are older than its other figures.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement.** `refresh.mjs` reads `/api/data?methods=1` as well as `/api/dashboard`. Days are rounded to whole days on the site. Wording for wait times, under the steps chart, as an H3 "How sure we are about the letter wait":
  > **Margin: 69 to 96 days.** London sends letters in batches, and only 7 batches are behind the 86 days. If chance had given us a different mix of batches, the middle wait could have landed anywhere in that range.
  >
  > **How it has done.** We checked this method against the last 14 regular batches. In 11 of them, members waited longer than the figure we would have shown the day before. In the other 3, the wait was within a day of it. The typical miss was about 12 days. The figure looks back, so when waits are growing it runs low. Plan for longer.
  >
  > A margin covers chance only. It doesn't cover who chose to join, wrong dates or missing updates. This is not a forecast. Member-reported, as of 19 December 2026.
  
  Then a folded table "Margins for every step" from `step_margins`. The dashboard card gets one line: "Margin: 69 to 96 days, from 7 letter batches."
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** "Show the margin and track record for the letter wait".

### Task 3: The curve on interview letters

**Files:** Modify `public/js/av-charts.js`, `public/css/av-charts.css`, `public/data/interview-letters.html`; Test `test/av-charts.test.js`, `test/data-pages.test.js`

- [ ] **Step 1: Write failing tests.** One small chart per quarter with at least 30 members, side by side on a desktop and stacked on a phone. Solid line and filled dot for quotable points; dashed line and hollow dot for the rest. A hollow dot's tooltip says "Not reliable enough to quote". The table gives days 30, 60, 90 and 120 for each quarter, and prints "Not reliable enough" in place of any `do_not_quote` figure. The snapshot keeps rounded percentages for drawing, with the flag beside each.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement** renderer `letter-curve` with the page's existing palette tokens. Shade the margin. Give the band for missing members in the table, not as a second shade. Section H2: "How quickly letters came after DQ". Opening text:
  > Each line shows the share of our members who had an interview letter by each day after DQ. A steep rise is a batch going out. The shading is the margin.
  >
  > A hollow dot means the figure isn't reliable enough to quote, usually because it depends on one or two batches.
  
  Then one sentence naming the quarters left out for having fewer than 30 members.
- [ ] **Step 4: Run** the tests, then check the page in the browser at 375 and 1280 pixels, with a keyboard, and in print.
- [ ] **Step 5: Commit** "Show how quickly letters came after DQ".

### Task 4: One set of rules, then hand over

- [ ] **Step 1:** Run `npm run build:fair`. The methodology page shows all 12 rules at version 1.2. Add plain entries for margins, the curve and the track record under "How we calculate wait times".
- [ ] **Step 2:** Add change history to each page changed and to the methodology page. Bump `?v=`.
- [ ] **Step 3:** Run `npm test` and `npm run lint`. Expected: 0 failures. Lint is not configured.
- [ ] **Step 4:** One fresh review of the branch. Fix what matters.
- [ ] **Step 5:** Show Erin the pages and wording. Ask before pushing.

## After this PR is live

Rerun `refresh.mjs --check`, run a test export, then ask Erin about publishing the new Zenodo version.

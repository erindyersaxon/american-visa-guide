# Margins and the Letter Wait Curve (PR 2 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Calculate margins, a batch check and the letter wait curve, and write them to the Zenodo export with a methods file.

**Architecture:** `api/_lib/uncertainty.js` holds pure statistics with no knowledge of visas. `api/_lib/phases.js` picks the members behind each published figure. `/api/data?methods=1` returns the results for the export only, so normal page loads do no extra work and no page changes. `export-dataset.mjs` writes the files.

**Tech Stack:** Node ES modules, `node --test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-19-statistical-methodology-design.md` (approved 19 December 2026, with the results of the PR 2 trial added)

## Global Constraints

- Branch `claude/margins-and-curve`, from `origin/main`. Ask Erin before pushing, opening a PR or merging. Never run `npm run zenodo` with `--publish`.
- No site page changes in this PR. Planned rules stay off the methodology page until PR 3.
- Headline figures do not change. `/api/data` without `?methods=1` returns exactly what it returns today.
- No usernames, exact waits or single-batch results in any file, test, commit or response.
- The old Google form workbook is never committed, quoted or read by code in the repository.
- No em dashes. Plain, direct sentences. Every Track My Visa mention links to https://trackmyvisa.com. Every figure has an as-of date.
- Do not commit `data/news-queue.json`, `data/private/` or `docs/handover-2026-12-19-data-review.md`.

## Review Focus

1. A margin must describe the figure beside it: the same members and the same statistic (Task 2).
2. A bulk-loaded record's load date must never count as proof that a member was still waiting (Task 2).
3. A curve value of 0% or 100% must not look certain (Task 1).
4. The same data must give the same margin on every run, whatever order the rows arrive in (Task 1).
5. An export from an API without the new results must stop, not write blank columns (Task 3).

## Trial results to reproduce (19 December 2026)

| Figure | Members | Groups | Margin | Removing any one group |
|---|---|---|---|---|
| DQ to interview letter, 86 days | 57 | 7 letter batches | 69 to 96 | 76 to 92.5 |
| Interview letter to interview, 51 days | 60 | 6 letter batches | 40 to 66 | 47 to 57.5 |
| Interview letter to medical, 36 days | 70 | 7 letter batches | 27 to 48 | 32 to 42 |
| Interview to passport, 5 days | 58 | 26 interview dates | 3 to 6 | 5 to 5 |

The margins can move by a day if the random number generator or row order differs. The members, groups and last column cannot. The trial had no NVC or rescheduled interview dates, so the other steps have no trial figure.

| DQ'd in | Members | Day 30 | Day 60 | Day 90 | Day 120 |
|---|---|---|---|---|---|
| April to June 2025 | 28 | 36% | 89% | 96% | 96% |
| July to September 2025 | 38 | 16% | 87% | 97% | 97% |
| October to December 2025 | 55 | 0% | 13% | 94% | 98% |
| January to March 2026 | 63 | 2% | 4% | 65% | 100% |

`do_not_quote` is true for day 30 (first two quarters), day 60 (July to September 2025), and every day shown for January to March 2026. The review later made this stricter: see the trial notes at the top of the design.

---

### Task 1: The statistics

**Files:** Create `api/_lib/uncertainty.js`; Test `test/uncertainty.test.js`

**Interfaces (produces):**
- `BOOT = { runs: 5000, seed: 20261219 }`
- `medianMargin(cases, { runs, seed }): { groups, low, high, approximate, drop_low, drop_high }`, where `cases` is `[{ days, group }]`
- `waitCurve(cases, days, { runs, seed }): [{ day, share, band_low, band_high, accounted, margin_low, margin_high, do_not_quote }]`, where `cases` is `[{ days, done, group, done_by }]`. `done` means the letter date is known. `done_by` is the day of a later step when the letter date is missing, else null. Shares run from 0 to 1.

- [ ] **Step 1: Write failing tests**

```js
test('curve matches a worked Kaplan-Meier example', () => {
  // 6 members: letters on days 1, 3, 3 and 5; last known waiting on days 2 and 4.
  // Share without a letter: 5/6, then 5/6 * 2/4, then 0.
  const c = waitCurve([[1,1],[2,0],[3,1],[3,1],[4,0],[5,1]].map(([days, d], i) => ({ days, done: !!d, group: `g${i}`, done_by: null })), [1, 2, 3, 4, 5]);
  assert.deepEqual(c.map(p => +p.share.toFixed(4)), [0.1667, 0.1667, 0.5833, 0.5833, 1]);
});
```

  Also: everyone finished gives the plain share, with band equal to share; nobody finished gives share 0; a case with `done_by: 40` counts in `band_low` from day 40 and in `band_high` from day 0; a case last known waiting on day 0 changes `band_high` but not `share`; the same cases in reverse order give identical margins; a second run gives identical margins; 4 groups give `low: null, high: null` with `groups: 4`; 5 groups give a margin with `approximate: true`; 10 groups give `approximate: false`; all cases in one group give null for the margin and for `drop_low`/`drop_high`.

  `do_not_quote` cases: margin 0.60 to 0.90 is true; 0.60 to 0.89 at share 0.87 is false; 0.00 to 0.10 at share 0.04 is true (wider than 130% of the share); 0.02 to 0.06 at share 0.02 is false (under 5 points); share 1 with band 0.89 to 1 is true; share 0 with band 0 to 0.02 is false; fewer than 5 groups is true.

- [ ] **Step 2: Run** `node --test test/uncertainty.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Sort cases by `days`, `done` and `group`, and groups by key, before any random draw. Use mulberry32 for random numbers. The median uses the same linear interpolation as `robustStats`, unrounded. Margins are the 2.5th and 97.5th percentiles. In `waitCurve`, redraw whole groups of finished cases and, separately, unfinished cases one by one. A share of 0 or 1 gets a null margin, and `do_not_quote` is then true if the band is 5 points wide or more.
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** "Add margins, batch check and wait curve".

### Task 2: The members behind each figure

**Files:** Modify `api/_lib/phases.js`, `api/data.js`; Test `test/phases.test.js`, `test/api-data.test.js`

**Interfaces:**
- Consumes: Task 1.
- Produces: `letterBatches(standard): Map<row id, batch key>`; `phaseCases({ deduped, standard, intervals, phases, now }): { [phase key]: [{ days, group }] }`; `letterCurveCohorts(standard): [{ quarter: '2026Q1', cases }]`; and on `/api/data?methods=1` only, `body.methods = { as_of, runs, seed, margins: { [phase key]: medianMargin result }, curve: [{ quarter, members, letters, batches, points }] }`.

- [ ] **Step 1: Write failing tests**
  - For every phase, `robustStats(phaseCases(...)[key].map(c => c.days), min)` gives the same `n`, `median`, `p25` and `p75` as `buildPhases`. This is Review Focus 1.
  - Letters on days 1, 3 and 5 of a month share a batch; a letter on day 8 starts another.
  - Groups: letter batch for `dq_to_il`, `il_to_interview`, `il_to_medical` and `medical_to_interview` (the member, if they logged no letter); interview date for `interview_to_passport`; one group per member for the four NVC steps.
  - A member with `update_type: 'Historic import'` and no letter has `days: 0`. A form member with no letter has the days from DQ to `submitted_at`. A member with no letter but an interview has `days: 0` and `done_by` set to the first later step.
  - A letter on or before the DQ date is left out of the cohort.
  - A quarter with 9 members is not returned. A point is not returned where fewer than 80% are accounted for.
  - `/api/data` with no query still matches the golden file and has no `methods` key. With `query: { methods: '1' }` it has one, every `points[].day` is a multiple of 10 from 10 to 120, and no username from the fixture appears in it.
- [ ] **Step 2: Run** `node --test test/phases.test.js test/api-data.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use one shared function for batches, and make the batch list in `api/data.js` use it, so the site and the margins cannot define a batch differently. Read the query with `req.query?.methods === '1'`. Correct the comment above `GROUPS` that still says most long gaps are typing mistakes.
- [ ] **Step 4: Run** `npm test`. Expected: 0 failures, golden file unchanged.
- [ ] **Step 5: Commit** "Report margins and the letter wait curve for the export".

### Task 3: The Zenodo files

**Files:** Modify `scripts/fair/methods.mjs`, `scripts/fair/lib.mjs`, `scripts/fair/export-dataset.mjs`; Test `test/methods.test.js`, `test/fair.test.js`

**Interfaces:**
- Consumes: `body.methods`.
- Produces: each rule's `live` becomes `{ site: boolean, dataset: boolean }`, read through `liveRules('site' | 'dataset')`. `METHODS_VERSION` becomes `{ site: '1.0', dataset: '1.1' }`.

- [ ] **Step 1: Write failing tests**
  - `margin`, `curve` and `percent-margin` are live in the dataset only. `backtest` is live in neither. The site block is unchanged.
  - `phases.csv` gains `margin_low_days`, `margin_high_days`, `groups`, `group_type` (`letter batch`, `interview date` or `member`) and `margin_approximate`. Margins are blank where the median is withheld.
  - `letter_wait_curve.csv` has `dq_quarter, members, letters, batches, day, share_pct, band_low_pct, band_high_pct, accounted_pct, margin_low_pct, margin_high_pct, do_not_quote`.
  - `method_checks.csv` has `figure, value, n, groups, group_type, margin_low, margin_high, drop_one_low, drop_one_high, runs, seed`. It names no batch or date.
  - `METHODS.md` holds every dataset rule in technical wording, the formulas, the batch definition, how unfinished cases are handled, the trial checks, known weaknesses, and the four references, each with how far it was checked.
  - The export stops with "Deploy the current api/ code, then export" when `methods` is missing.
  - Every new column is in the data dictionary, and `npm run build:fair -- --check` passes.
- [ ] **Step 2: Run** `node --test test/methods.test.js test/fair.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** `loadApi` asks for `/api/data?methods=1`. The technical wording of the three rules, exactly:
  - `margin`: "95% percentile interval from a cluster bootstrap of the published median (5,000 runs, fixed seed). Groups are letter batches, interview dates or members, as `group_type` says. No interval with fewer than 5 groups; marked approximate with fewer than 10. It covers chance only, not who joined, wrong dates or missing updates."
  - `curve`: "One minus the Kaplan-Meier estimate, by quarter of DQ, every 10 days. The band is a worst case: none, then all, of the members we cannot account for had a letter. A point needs at least 10 members, with at least 80% accounted for."
  - `percent-margin`: "`do_not_quote` is true when the interval is 30 points wide or more, or over 5 points and over 130% of the estimate (after Parker et al., 2017, which uses Clopper-Pearson intervals). It is also true with fewer than 5 groups, or when an estimate of 0% or 100% has a band 5 points wide or more."
- [ ] **Step 4: Run** `npm test` and `npm run lint`. Expected: 0 failures. Lint is not configured.
- [ ] **Step 5: Commit** "Export margins, the letter wait curve and the methods file".

### Task 4: Check it independently, then hand over

- [ ] **Step 1:** Run the real handler with `?methods=1` on current rows held only in the scratchpad. Compare with the trial tables. Explain any difference in members, groups or curve shares before going on.
- [ ] **Step 2:** Check the curve with R's `survival` package or Python's `lifelines`. Neither is installed on this Mac, so ask Erin before installing one. If Erin says no, record the exact-fraction check instead and say in `METHODS.md` that no published package was used.
- [ ] **Step 3:** Time a `?methods=1` request. If it takes over 3 seconds, reduce the work without lowering the 5,000 runs.
- [ ] **Step 4:** Run a local export and read `METHODS.md` as a stranger would. Upload nothing.
- [ ] **Step 5:** Show Erin `METHODS.md` and the tables. Ask before pushing.

## Left for PR 3

- The margin and curve on the site, the planned rules on the methodology page, and the check of our estimates against what happened.
- Zenodo: hold the next version until PR 3 is live, so the dataset and the site state the same rules.

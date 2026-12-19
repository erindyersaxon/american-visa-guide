# One Set of Rules, Disclosure and Fixes (PR 1 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The methodology page and the Zenodo README state the same rules, disclose the bulk-loaded records, and publish who is missing.

**Architecture:** `scripts/fair/methods.mjs` holds every rule once, in plain and technical wording. `build-fair.mjs` writes the plain rules into the methodology page, and `export-dataset.mjs` writes the technical rules into the README. Two new counts come from `api/_lib/phases.js`, which the API, the dashboard and the export already share.

**Tech Stack:** Node ES modules, `node --test`, static HTML. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-19-statistical-methodology-design.md` (approved 19 December 2026)

## Global Constraints

- Branch `claude/statistical-methodology`, which is based on `origin/main` and holds the design and this plan. Ask Erin before pushing, opening a PR or merging. Never run `npm run zenodo` with `--publish`.
- Publish only rules that are already true. Rules 4 (margin), 6 (curve), 8 (percentage margin) and 11 (backtest) wait for PRs 2 and 3.
- No em dashes. Plain, direct sentences. Every Track My Visa mention links to https://trackmyvisa.com. Use "Erin" only on the site.
- No usernames or single-member details in files, tests, commits or page source.
- Every figure has an as-of date. Corrections go in the page history and the corrections log.
- Headline medians must not change (checked in the database on 19 December 2026): DQ to interview letter stays 86 days, middle half 71 to 96, 57 members.
- Do not commit `data/news-queue.json`, `data/private/` or `docs/handover-2026-12-19-data-review.md`.

## Review Focus

1. A member with a later step but no letter logged is not "unaccounted for": they moved on (Task 1).
2. No letters at all: the unaccounted count is 0, with no crash (Task 1).
3. A gap exactly on the limit counts; one day over is left out and counted (Task 1).
4. A planned rule must never appear on the site or in the README (Task 2).
5. The combined outcome falling below 5 could be worked out from the total: the export stops (Task 4).

---

### Task 1: Count who is missing

**Files:**
- Modify: `api/_lib/phases.js` (`londonIntervals`, `buildPhases`), `api/_lib/dashboard-calcs.js` (`phases` calc), `scripts/fair/lib.mjs` (`phases.csv`)
- Test: `test/phases.test.js`, `test/api-dashboard.test.js`, `test/fair.test.js`

**Interfaces:**
- Produces: `intervals.dq_to_il.unaccounted: number`. Each phase gets `unaccounted: number | null` (null except `dq_to_il`) and `over_limit: number | null` (null for steps with no cap). Dashboard phase rows and `phases.csv` carry both names.

Definitions:
- `unaccounted`: standard rows with a DQ date inside the window used (`window_end` minus `window_days`, to `window_end`, inclusive), no letter, no interview and no later milestone. Reuse `passed`, `since` and `laterThan`.
- `over_limit`: rows whose start is inside the window used and whose gap is longer than `cap`.

- [ ] **Step 1: Write failing tests** in `test/phases.test.js`, using the existing `member`, `daysAgo` and `plus` helpers:
  - `unaccounted counts passed DQ dates with no letter`: 35 finished members, plus one with the letter and all later steps null and a DQ date inside the window. `assert.equal(iv.dq_to_il.unaccounted, 1)`, and `censored` is 0.
  - `a member who reported a later step is not unaccounted for`: same, with `passport_in_hand` set. Expect 0.
  - `unaccounted is 0 when no letter exists`: `londonIntervals({ deduped: [], standard: [], now: NOW }).dq_to_il.unaccounted === 0`.
  - `over_limit counts gaps past the cap, not on it`: 35 normal members, one with fees 90 days after the welcome letter and one with 91. On `welcome_to_fees`, expect `over_limit === 1` and `n === 36`.
  - `steps with no cap have no over_limit`: `dq_to_il.over_limit === null`.
- [ ] **Step 2: Run** `node --test test/phases.test.js`. Expected: the five new tests fail on `undefined`.
- [ ] **Step 3: Implement** in `api/_lib/phases.js`, then pass both fields through `dashboard-calcs.js` and `lib.mjs`.
- [ ] **Step 4: Add** to `test/api-dashboard.test.js`, in the shared-window test: `assert.equal(ph.unaccounted, iv.dq_to_il.unaccounted)`. Add both columns to the `phases.csv` dictionary in `lib.mjs`:
  - `unaccounted`: "dq_to_il only: members whose DQ date is inside the window and on or before window_end, with no letter or later step recorded. Their status is unknown. Not counted in the statistics."
  - `over_limit`: "Members left out of the statistics because the gap is longer than this step's limit. Some may be real. Blank for steps with no limit."
- [ ] **Step 5: Run** `npm test`. Expected: 0 failures. The existing dictionary test covers the new columns.
- [ ] **Step 6: Check against live data (read only).** With `mcp__supabase__execute_sql`, confirm the DQ to letter window holds 57 finished and 7 unaccounted members, and the median is 86. Stop and tell Erin if any differ.
- [ ] **Step 7: Commit** "Count members we can't account for and gaps over the limit".

### Task 2: One source for the rules

**Files:**
- Create: `scripts/fair/methods.mjs`, `test/methods.test.js`
- Modify: `scripts/fair/metadata.json`

**Interfaces:**
- Produces: `METHODS_VERSION = '1.0'`; `RULES: { id, plain, technical, live }[]`; `liveRules(): RULES` subset; `importNote(meta): string`.
- `metadata.json` gains `"imported_records": { "count": 148, "london_total": 279, "together": 144, "loaded": "2026-05-13", "as_of": "2026-12-19" }`.

Ids in order: `evidence`, `members-only`, `median`, `margin`, `missing`, `curve`, `small-samples`, `percent-margin`, `long-gaps`, `changes-in-waits`, `backtest`, `versions`. `live` is false for `margin`, `curve`, `percent-margin` and `backtest`.

Wording comes from the design's table, with these four changes, because margins are not built yet:
- `small-samples` plain: "We label figures from fewer than 30 members. Under 10, we leave out the middle half, and the download leaves out the median too."
- `small-samples` technical: "Our own rule for waits: withhold under 10, flag under 30. The US National Center for Health Statistics suppresses proportions based on fewer than 30 cases (Parker et al., 2017), but sets no threshold for medians or percentiles."
- `long-gaps` technical: built from `PHASES` in `api/_lib/phases.js`, listing each capped step and its days, then "Some gaps over the limit may be real. `over_limit` in phases.csv counts them."
- `changes-in-waits` technical: "No claim that a wait changed is made from two medians alone."

`importNote` returns: "148 of our 279 London records, as of 19 December 2026, are form entries that members submitted and Erin cleaned in a spreadsheet. 144 of them were loaded together on 13 May 2026. Imported records carry a load date, not the date the member last updated them, so some may be out of date."

- [ ] **Step 1: Write failing tests** in `test/methods.test.js`:
  - the 12 ids are unique and in the order above; `liveRules()` has 8
  - every rule has non-empty `plain` and `technical`, with no em dash
  - no `plain` text matches `/confidence interval|Kaplan|censored|bootstrap|quartile/i`
  - no live rule matches `/margin/i`
  - `long-gaps` technical contains every capped `PHASES` label and its number of days
  - `importNote(META)` equals the text above
- [ ] **Step 2: Run** `node --test test/methods.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `methods.mjs` and the metadata entry.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** "Add one source for the statistical rules".

### Task 3: Methodology page

**Files:**
- Modify: `scripts/fair/build-fair.mjs`, `public/data/methodology.html`, `public/about/corrections.html`
- Test: `test/fair.test.js`

**Interfaces:**
- Consumes: `liveRules`, `importNote`, `METHODS_VERSION` from Task 2.
- Produces: generated blocks `<!-- fair:rules -->` and `<!-- fair:import -->`, kept current by `npm run build:fair`.

- [ ] **Step 1: Write failing tests** in `test/fair.test.js`:
  - the page holds each live rule's `plain` text exactly, in order, and no planned rule's text
  - the page holds `importNote(META)`
  - the page does not match `/cap as entry errors|The 30-case mark comes from/`
- [ ] **Step 2: Run** `node --test test/fair.test.js`. Expected: the new tests fail.
- [ ] **Step 3: Generate the blocks.** Put the rules in a new section, "The rules we follow" (`id="rules"`), straight after "In short": an ordered list, then "Methods version 1.0." Put the import note in "Where member data comes from", after the paragraph about the form. For this page only, `build-fair.mjs` fills both with the existing `upsert`.
- [ ] **Step 4: Edit the hand-written text.**
  - Long gaps: "Six steps have a length limit. We leave out gaps longer than the limit, because most are typing mistakes. Some may be real. The limit for I-130 approval to the NVC welcome letter is 90 days, for example." Keep the sentence on steps with no limit.
  - 30 cases: "The 30-case label is our own rule. The National Center for Health Statistics hides percentages based on fewer than 30 cases, but sets no limit for medians." Keep the existing link to the report.
  - Missing letter updates, add: "We also count members whose DQ date a batch has passed but who have no letter logged. We don't know if they are still waiting."
- [ ] **Step 5: Log it.** Set Last updated to the build date. Page history: one correction (the page described only the form and Discord posts, called every long gap an entry error, and credited the 30-case label to NCHS) and one update (the rules section). Add a corrections log entry in the format of `c-2026-12-19-row-files`, linked to `/data/methodology`.
- [ ] **Step 6: Run** `npm run build:fair`, then `npm test`. Expected: 0 failures and `npm run build:fair -- --check` reports up to date.
- [ ] **Step 7: Commit** "Methodology: state the rules and disclose the imported records".

### Task 4: Zenodo README and outcomes

**Files:**
- Modify: `scripts/fair/export-dataset.mjs` (`readme`), `scripts/fair/lib.mjs` (`OUTCOMES`, `checkOutcomes`, `buildTables`)
- Test: `test/fair.test.js`

**Interfaces:**
- Consumes: Task 2 exports.
- Produces: `outcomes.csv` rows `approved`, `cleared`, `not_approved`, `paused_or_refused`, `total`. `checkOutcomes` still validates the six API categories.

- [ ] **Step 1: Write failing tests:**
  - with the test file's existing `API`, `outcomes.csv` has `{ outcome: 'paused_or_refused', count: 6 }`, no `visa_pause`, `denied` or `public_charge` row, and its rows still add up to 195. Replace the current public charge test.
  - `checkOutcomes` throws `/paused_or_refused.*fewer than 5/` when the three add up to 1 to 4, and passes at 0
  - a test export (`--input`, `--no-zip`) writes a README with every live rule's `technical` text, no planned rule's text, `importNote(META)` and "Methods version 1.0"
- [ ] **Step 2: Run** `node --test test/fair.test.js`. Expected: the new tests fail.
- [ ] **Step 3: Implement.** Add a "Rules" section before "Methods" in the README. In method 1, add `importNote`. In method 5, replace "as entry errors" for the six capped steps with "because most are typing mistakes; some may be real". In method 9, replace the NCHS sentence with the `small-samples` technical text. Update the `outcome` dictionary entry: "paused_or_refused (visa pause, denied, or refused as a public charge, combined because each count is small)".
- [ ] **Step 4: Run** `npm test`. Expected: 0 failures.
- [ ] **Step 5: Commit** "Zenodo: same rules as the site, and combine three small outcomes".

### Task 5: Show who is missing beside the letter wait

**Files:**
- Modify: `public/data/wait-times.html`, `public/data/interview-letters.html`, `public/data/dashboard.html`
- Test: `test/av-charts.test.js`

- [ ] **Step 1: Write failing tests:** both frozen pages contain "Another 7 members DQ'd in the same period have no letter logged. We don't know if they are still waiting (member-reported, as of 19 December 2026)." The dashboard has a cell with `data-source="phases"`, `data-field="unaccounted"` and `data-unavailable="Unavailable"`.
- [ ] **Step 2: Run** `node --test test/av-charts.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Put the sentence directly under the DQ to interview letter figure, as dated text: the page snapshots come from the live API, which has no `unaccounted` field until this PR deploys. On the dashboard, select the row with `data-where="step=5"`. Add a page history update to each page and set Last updated.
- [ ] **Step 4: Run** `npm test` and `npm run lint`. Expected: 0 failures. Lint is not configured.
- [ ] **Step 5: View** the methodology, corrections, wait times, interview letters and dashboard pages at 1366px and on a phone: no sideways scroll, nothing clipped. The dashboard cell may say "Unavailable" locally.
- [ ] **Step 6: Commit** "Show members we can't account for beside the letter wait".

### Task 6: Hand over

- [ ] **Step 1:** Run a local export to the scratchpad and read the README as a stranger would. Upload nothing.
- [ ] **Step 2:** Refresh the 148, 279, 144 and 7 counts if the build date has moved, and change their as-of dates.
- [ ] **Step 3:** Show Erin the wording of the rules, the import note and the corrections entry. Ask before pushing.
- [ ] **Step 4 (after merge):** Check the live page titles, the new text and the dashboard count. Delete nothing.

## Left for later PRs

- PR 2: margins, curve, batch check, `METHODS.md`, `letter_wait_curve.csv`, `method_checks.csv`, first submission dates from Fillout.
- PR 3: margins and the curve on the site, and the four planned rules.

# Shared Facts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Type each fee and NVC date once, and have one command update every page that uses it.

**Architecture:** Fees live in `data/facts.json`. NVC dates stay in `data/official-stats/nvc_timeframes.csv`. `scripts/facts/fill.mjs` writes both into `data-fact` marks in the pages and lists, and records the change on each page. A test fails when a page and the stored figure differ.

**Tech Stack:** Node standard library, `node --test`, the existing fill scripts.

**Spec:** `docs/superpowers/specs/2026-12-30-shared-facts-design.md`

## Global Constraints

- Two pull requests: Tasks 1 to 4 (fees), then Tasks 5 and 6 (NVC dates). Ask Erin before each push.
- Page text is identical before and after marking. Adding marks gets no history entry (approved by Erin, 30 December 2026).
- Never change "Last reviewed", old history entries, news, the corrections log or member quotes.
- The command never runs during a deploy.
- History wording says "update", not "correction". Dates read "30 December 2026". No em dashes.
- `#sec-uscis-immigrant-fee-235` keeps its name.
- Bump `?v=` when a file in `public/js` changes. Never edit the workbook xlsx.

## Review Focus

1. NVC dates that cross a year (as of 4 January 2027, reviewing 15 October 2026): the earlier date shows its year. Task 5.
2. A second change on the same day: the new entry starts "Later on", and the first entry is unchanged. Task 2.
3. A misspelled mark name: the command stops, names the page and mark, and writes nothing. Task 1.
4. An NVC update where only the as-of date moves: the entry says the waits did not change. Task 5.
5. Amounts of $1,000 or more, or with cents: `$1,440` and `$52.50`, never `$1440` or `$52.5`. Task 1.

## Files

| File | Job |
|---|---|
| `data/facts.json` | Every fee: amount, source, dates |
| `scripts/facts/values.mjs` | Turns the stored figures into display text |
| `scripts/facts/fill.mjs` | Fills marks, records changes, runs from the command line |
| `test/facts.test.js` | Unit tests, and the check that pages match |
| `docs/shared-facts.md` | How to change a fee, add a mark or add an exception |

---

### Task 1: Stored fees and the filler

**Files:** Create `data/facts.json`, `scripts/facts/values.mjs`, `scripts/facts/fill.mjs`, `test/facts.test.js`

**Interfaces, produces:**
- `money(amount: number, currency: 'USD'|'GBP'): string`
- `feeValues(facts): Map<string, {text: string, label: string}>`
- `fillMarks(source: string, values: Map, where: string): {source: string, changes: {name, label, from, to}[], review: string[]}`

Fee names, amounts and labels:

| Name | Amount | Label |
|---|---|---|
| `fee.i130.online` | $625 | I-130 online fee |
| `fee.i130.paper` | $675 | I-130 paper fee |
| `fee.nvc.visa` | $325 | NVC visa fee |
| `fee.nvc.support` | $120 | Affidavit of Support fee |
| `fee.uscis.immigrant` | $235 | USCIS Immigrant Fee |
| `fee.london.total` | worked out: visa + support + immigrant | total through London |
| `fee.n400.online` | $710 | N-400 online fee |
| `fee.n400.paper` | $760 | N-400 paper fee |
| `fee.n400.reduced` | $380 | N-400 reduced fee |
| `fee.acro` | £70 | ACRO certificate fee |
| `fee.medical.45plus` | £400 | medical fee at 45 and over |
| `fee.medical.25to44` | £430 | medical fee at 25 to 44 |
| `fee.medical.18to24` | £450 | medical fee at 18 to 24 |

Each stored fee has `label`, `amount`, `currency`, `source` (https), `checked` (YYYY-MM-DD) and optional `effective`. The total has `label` and `sum` (a list of names).

- [ ] **Step 1: Check each fee against its official source.** G-1055 for USCIS fees, State Department Fees for Visa Services, ACRO, VisaMedicals. Read them in a browser and do not work around a bot check. If one can't be read, use the date the page already states for that source. If neither exists, stop and ask Erin. If an amount differs from the site, stop and tell Erin: that is a separate change.
- [ ] **Step 2: Write the failing tests**

```js
assert.equal(money(325, 'USD'), '$325');
assert.equal(money(1440, 'USD'), '$1,440');
assert.equal(money(52.5, 'USD'), '$52.50');
assert.equal(money(70, 'GBP'), '£70');
assert.equal(feeValues(facts).get('fee.london.total').text, '$680');

const v = new Map([['fee.a', { text: '$330', label: 'A fee' }]]);
const r = fillMarks('Pay <span data-fact="fee.a">$325</span> now, not $325.', v, 'x.html');
assert.equal(r.source, 'Pay <span data-fact="fee.a">$330</span> now, not $325.');
assert.deepEqual(r.changes, [{ name: 'fee.a', label: 'A fee', from: '$325', to: '$330' }]);
assert.deepEqual(fillMarks(r.source, v, 'x.html').changes, []);
// Escaped quotes, as in public/js/checklist-data.js
assert.match(fillMarks('"<span data-fact=\\"fee.a\\">$325</span>"', v, 'x.js').source, /\$330/);
assert.throws(() => fillMarks('<span data-fact="fee.b">$1</span>', v, 'x.html'), /x\.html.*fee\.b/);
// Listed for Erin, and not edited
const s = 'About <span data-fact-review="fee.a">£400–530</span>.';
assert.equal(fillMarks(s, v, 'x.html').source, s);
```

Also: every stored fee has a label, an https source and a `checked` date that is not in the future.

- [ ] **Step 3: Run `node --test test/facts.test.js`.** Expected: FAIL, module not found.
- [ ] **Step 4: Write `facts.json`, `money`, `feeValues` and `fillMarks`.** Repeated changes to one name on a page count once. `data-fact-review` holds one or more names separated by spaces, and its sentence is returned in `review`. `&pound;` in a mark equals `£`, so it is not a change.
- [ ] **Step 5: Run the test again.** Expected: PASS. Commit.

### Task 2: Record the change on the page, and the command

**Files:** Modify `scripts/facts/fill.mjs`, `package.json` (`"facts": "node scripts/facts/fill.mjs"`), `test/facts.test.js`

**Interfaces**
- Consumes: Task 1.
- Produces: `recordChange(html: string, sentence: string, today: string): string`, and `run({root, today, check, values}): {changed: string[], review: {page, text}[]}`

- [ ] **Step 1: Write the failing tests** on a small page with a dates line and a page history:
  - "Last updated" becomes `today`, in both the text and `datetime`. "Last reviewed" is unchanged.
  - The new first entry is `30 December 2026, update: the NVC visa fee is now $330 (was $325).`
  - A second change that day starts `Later on 30 December 2026, update:`, and the first entry is unchanged.
  - JSON-LD `dateModified`, the sitemap `lastmod` and the printed date line at the foot of /tools/process-summary move to `today`.
  - `check: true` writes nothing. An unknown mark on any page means nothing is written on any page.
  - A page that holds a mark but has no history block throws, naming the page.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write `recordChange` and `run`.** Read every file first, then write. `run` covers `public/**/*.html` and `public/js/*.js`, except news and the corrections log. When a list in `public/js` changes, bump its `?v=` on the pages that load it, then run `build:lists` and `build:checklists`. When `n400-checklist.js` changes, also run `scripts/build-naturalization-printables.js`, because the checklist PDF shows the N-400 fees and the page's dates. When a marked `h2` or `h3` changes, run `build:contents`. A page whose text changed only through a rebuilt list also gets `recordChange`.
- [ ] **Step 4: Run the tests.** Expected: PASS. Commit.

### Task 3: Mark the fees

**Files:** Modify `public/guide/i130/before-you-file.html`, `public/guide/nvc.html`, `public/guide/after-interview.html`, `public/guide/us-entry.html`, `public/guide/waiting.html`, `public/guide/medical.html`, `public/life.html`, `public/tools/process-summary.html`, `public/tools/checklist-nvc.html`, `public/tools/checklist-medical.html`, `public/naturalization/file-n400.html`, `public/js/checklist-data.js`, `public/js/n400-checklist.js`, `test/facts.test.js`

- [ ] **Step 1: Save each page's visible text** from `origin/main` to the scratch folder.
- [ ] **Step 2: Write the failing site checks**
  - `run({check: true})` reports no changes.
  - Every fee is used by at least one mark.
  - No mark sits inside a page history.
  - Any stored amount typed without a mark fails, unless `EXCEPTIONS` in the test lists it as `{page, text, why}`. Contents boxes and page histories are skipped. Known exceptions: NEXUS $120, the clinic's £70 tests, members' £430, the sample £450 rent.
- [ ] **Step 3: Run it.** Expected: FAIL, listing the unmarked fees.
- [ ] **Step 4: Add the marks.** Use `data-fact-review` for "£400–530" on the medical checklist and "at fees as of 7 December 2026" on Before you file the I-130. Bump `?v=` for both lists and run `build:lists`.
- [ ] **Step 5: Compare visible text with Step 1.** Expected: no differences on any page. Run `npm run build:workbook` and compare the Tasks, Documents and Costs text the same way.
- [ ] **Step 6: Trial change on a scratch copy.** Set `fee.nvc.visa` to 330 and run the command. Expected: the NVC stage, Before you file the I-130 and the process summary change, the total becomes $685, and no other page changes.
- [ ] **Step 7: Run the tests.** Expected: PASS. Commit.

### Task 4: Guide, full checks and the fees pull request

**Files:** Create `docs/shared-facts.md`. Modify `docs/style-guide.md` with one line that links to it.

- [ ] **Step 1: Write the guide:** change a fee, mark a new figure, add an exception, and what the command leaves to Erin.
- [ ] **Step 2: Run in parallel:** `npm test`, `npm run lint`, and `npm run test:pages` in four shards with one worker each. Expected: no failures.
- [ ] **Step 3: Look at** the NVC stage, the process summary and the medical checklist at 390px and 1366px. Expected: they look the same as the live site.
- [ ] **Step 4: Commit, then ask Erin before pushing and opening the pull request.**

---

### Task 5: NVC values

Starts from `origin/main` after the fees pull request merges.

**Files:** Modify `scripts/facts/values.mjs`, `scripts/facts/fill.mjs`, `test/facts.test.js`

**Interfaces, produces:** `nvcValues(csv: string): Map<string, {text, label, datetime?}>`, `nvcSentence(before: Map, after: Map): string`

| Name | Text on 28 December 2026 |
|---|---|
| `nvc.asof` | 28 December 2026 |
| `nvc.creation.date`, `nvc.creation.days` | 14 December, 14 |
| `nvc.review.date`, `nvc.review.days` | 10 October, 79 |
| `nvc.review.short` | 10 Oct 2026 |
| `nvc.review.weeks` | 11 |
| `nvc.inquiry.date`, `nvc.inquiry.days` | 16 December, 12 |

- [ ] **Step 1: Write the failing tests**
  - Every value in the table, from the real CSV.
  - As of 2027-01-04 with documents from 2026-10-15: `nvc.review.date` is `15 October 2026` and the days are 81.
  - A `<time>` mark also gets its `datetime` updated.
  - The history sentence is `data update: NVC figures are now as of 4 January 2027. Document review went from 79 days to 81.` It lists only the waits that page shows.
  - If only the as-of date moved, it ends `The waits did not change.`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write `nvcValues` and `nvcSentence`.** Weeks are days divided by 7, rounded to the nearest whole week. A page gets one NVC entry, not one for each mark.
- [ ] **Step 4: Run the tests.** Expected: PASS. Commit.

### Task 6: Mark the NVC dates and join up the commands

**Files:** Modify `public/data/dashboard.html`, `public/data/wait-times.html`, `public/data/how-long.html`, `public/guide/nvc.html`, `public/guide/nvc/dq.html`, `scripts/official-stats/record-nvc.mjs`, `docs/shared-facts.md`, `test/facts.test.js`

- [ ] **Step 1: Write the failing checks:** each of the five pages has an `nvc.asof` mark, and the newest as-of date never appears without a mark in a sentence that names NVC, outside page histories.
- [ ] **Step 2: Add the marks.** Use `data-fact-review` for "3–4 months" on /data/how-long, and for the comparisons with earlier weeks and the list of past updates on /guide/nvc, /guide/nvc/dq and /data/wait-times.
- [ ] **Step 3: Make `nvc:record` finish the job:** after the CSV and chart markers, run `refresh.mjs --fill`, then the facts command. Print the sentences left for Erin. Keep the SQL output.
- [ ] **Step 4: Trial run on a scratch copy** with as-of 2027-01-04 and made-up dates. Expected: all five pages update, October and December dates show 2026, and only the listed sentences are left to edit.
- [ ] **Step 5: Compare visible text** with `origin/main`. Expected: no differences.
- [ ] **Step 6: Full checks as in Task 4,** then commit and ask Erin before pushing and opening the pull request.

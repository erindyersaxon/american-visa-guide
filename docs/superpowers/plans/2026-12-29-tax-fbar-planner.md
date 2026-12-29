# Tax and FBAR Planner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish a tested spreadsheet, one per tax year, that gives a couple rough US tax estimates by filing route and sorts their foreign accounts for FBAR and Form 8938.

**Architecture:** Figures live in JSON data files. A small JavaScript model states the rules. A generator writes the same rules as spreadsheet formulas. Tests recalculate the finished file and compare it with the model and with hand-worked answers.

**Tech Stack:** Node 22, ExcelJS (already installed), `node:test`, HyperFormula 3.0.0 as a dev dependency for tests only.

**Spec:** `docs/superpowers/specs/2026-12-29-tax-fbar-planner-design.md`

## Global Constraints

- Work on branch `tax-planner` in `.claude/worktrees/tax-planner`. Ask Erin before pushing, merging or opening a PR.
- Run `npm ci --cache <scratchpad>/npm-cache` first, then `npm test`. Record tests that already fail.
- HyperFormula must be exactly `3.0.0` (GPL-3.0). Version 4 needs a paid license. It is never shipped to readers.
- Formulas must work in Excel and Google Sheets: no `LET`, `LAMBDA`, `FILTER`, `XLOOKUP`, dynamic arrays, macros or `TEXT` date formats.
- No tax figure inside a formula. Formulas read the Data tab.
- Do not copy formulas or text from the two spreadsheets Erin supplied. The 2026 planner adds full rates across brackets, so its federal tax is wrong.
- Every tab with a figure says "Rough estimate, not tax advice". No route is highlighted, ranked or called best.
- Copy: American spelling, dates as "7 December 2026", no em dashes, no "below" or "above". Site pages also follow `docs/style-guide.md`.
- Commits end with a `Co-Authored-By:` line and no `Claude-Session:` line.

## Review Focus

1. Exchange rate typed upside down (1.32 instead of 0.76): the cell rejects anything outside 0.4 to 1.0. Task 3.
2. Blank or half-filled file: messages, never `#DIV/0!`, `#VALUE!` or a "No" on FBAR. Tasks 3 and 4.
3. Residence date outside the tax year: a later year gives a message; an earlier year uses later-year rules. Task 2.
4. Text, or a negative number, in an amount cell: rejected on entry; pasted text gives "Check your entries". Task 3.
5. A joint account: counts in full for each owner's FBAR but once on a joint Form 8938. Task 4.

## Files

| File | Responsibility |
|---|---|
| `data/tax-planner/federal-2026.json`, `federal-2027.json` | Brackets, deductions, thresholds, dates, sources |
| `data/tax-planner/states-2026.json` | State rates, notes, agency links |
| `data/tax-planner/account-types.json` | Account types and form answers |
| `scripts/tax-planner/import-states.mjs` | Turns Tax Foundation's file into the state JSON |
| `scripts/tax-planner/model.mjs` | The rules in plain JavaScript |
| `scripts/tax-planner/sheets.mjs` | Builds each tab |
| `scripts/build-tax-planner.mjs` | Writes both files at deploy |
| `test/helpers/recalc.js` | Recalculates a workbook for tests |
| `public/tools/tax-planner.html` | Download page |
| `docs/tax-planner.md` | Yearly update steps |

---

### Task 1: Tax data

**Files:** Create the four data files and `import-states.mjs`. Test: `test/tax-planner-data.test.js`.

**Produces:**

- Federal: `{ taxYear, asOf, sources: [{title, url}], standardDeduction: {joint, separate, head}, brackets: {joint, separate, head}, fbarThreshold, form8938: {us: {joint: [yearEnd, anyTime], other: [...]}, abroad: {...}}, dueDate, extendedDate }`. Each bracket is `[from, rate]`.
- States: `{ taxYear, asOf, credit, states: [{ code, name, kind, single, joint, deduction: {single, joint}, exemption: {single, joint, dependent}, notes: [string], localTax, agencyUrl }] }`. `kind` is `none`, `flat`, `graduated` or `gains-only`. Amounts are `{amount, as}` with `as` `deduction` or `credit`, or `null`.
- Accounts: `[{ key, label, fbar, form8938, note, fundFlag }]`. Answers are `yes`, `no` or `ask`.
- `parseStates(rows): State[]` from `import-states.mjs`.

**Federal values** (Rev. Proc. 2025-32 and Rev. Proc. 2026-35; rates are 10, 12, 22, 24, 32, 35, 37%):

| Year, status | Deduction | Bracket starts |
|---|---|---|
| 2026 joint | 32,200 | 0; 24,800; 100,800; 211,400; 403,550; 512,450; 768,700 |
| 2026 separate | 16,100 | 0; 12,400; 50,400; 105,700; 201,775; 256,225; 384,350 |
| 2026 head | 24,150 | 0; 17,700; 67,450; 105,700; 201,750; 256,200; 640,600 |
| 2027 joint | 33,200 | 0; 25,600; 104,050; 218,250; 416,650; 529,100; 793,650 |
| 2027 separate | 16,600 | 0; 12,800; 52,025; 109,125; 208,325; 264,550; 396,825 |
| 2027 head | 24,925 | 0; 18,250; 69,650; 109,100; 208,300; 264,550; 661,350 |

FBAR threshold: 10,000. Form 8938, living in the US: joint 100,000 and 150,000; other 50,000 and 75,000. Living abroad: joint 400,000 and 600,000; other 200,000 and 300,000. Filing dates: 15 April and 15 October after the tax year, moved to the next business day if needed. For the FBAR, print the dates the IRS page gives.

- [ ] **Step 1: Write the failing data tests**

```js
test('the top of each bracket matches the IRS cumulative tax', () => {
  // Rev. Proc. tables print these totals; a mistyped bracket breaks them.
  assert.equal(taxAt(f2026.brackets.joint, 768700), 206583.5);
  assert.equal(taxAt(f2026.brackets.separate, 384350), 103291.75);
  assert.equal(taxAt(f2026.brackets.head, 640600), 191171);
  assert.equal(taxAt(f2027.brackets.joint, 793650), 213290.5);
  assert.equal(taxAt(f2027.brackets.separate, 396825), 106645.25);
  assert.equal(taxAt(f2027.brackets.head, 661350), 197360);
});
test('50 states and DC, with Washington kept apart from Virginia', () => {
  assert.equal(states.length, 51);
  assert.equal(by('WA').kind, 'gains-only');
  assert.equal(by('VA').single.length, 4);
  assert.deepEqual(by('MA').single, [[0, 0.05], [1083150, 0.09]]);
  assert.deepEqual(by('CA').exemption.single, { amount: 153, as: 'credit' });
  assert.equal(by('TX').kind, 'none');
  for (const s of states) for (const b of [s.single, s.joint])
    b.forEach((x, i) => i && assert.ok(x[0] >= b[i - 1][0] && x[1] >= b[i - 1][1], s.code));
});
test('every state has an official agency link', () => {
  for (const s of states) assert.match(s.agencyUrl, /^https:\/\//, s.code);
});
test('account answers follow the IRS chart, and gaps say ask', () => {
  assert.deepEqual(pick('bank'), { fbar: 'yes', form8938: 'yes' });
  assert.deepEqual(pick('shares-direct'), { fbar: 'no', form8938: 'yes' });
  assert.deepEqual(pick('property'), { fbar: 'no', form8938: 'no' });
  assert.deepEqual(pick('state-pension'), { fbar: 'no', form8938: 'no' });
  for (const k of ['premium-bonds', 'workplace-pension', 'sipp']) assert.deepEqual(pick(k), { fbar: 'ask', form8938: 'ask' });
  assert.equal(type('stocks-isa').fundFlag, true);
});
```

`taxAt` is a local test helper that sums each bracket's slice. `states.length` counts 50 states plus DC.

- [ ] **Step 2: Run `node --test test/tax-planner-data.test.js`.** Expected: FAIL, files missing.
- [ ] **Step 3: Write the federal files** from the table. Check each figure against the PDFs at `irs.gov/pub/irs-drop/rp-25-32.pdf` and `rp-26-35.pdf`.
- [ ] **Step 4: Write `parseStates` and run it** on sheet `2026` of `https://taxfoundation.org/wp-content/uploads/2026/02/2026-State-Individual-Income-Tax-Rates-Brackets.xlsx`. A state starts at a row whose first cell is a state abbreviation, including `Wash.`, whose rate cell is text. Footnote letters can sit in the first cell of the next row. `(a)` sets `localTax`. Store each footnote's text in `notes`. Commit the JSON, not the xlsx.
- [ ] **Step 5: Add agency links** by opening each state tax agency's site. Do not guess an address.
- [ ] **Step 6: Write `account-types.json`** from the IRS comparison chart's rows, plus these UK entries: `bank` (current or savings account), `cash-isa`, `stocks-isa`, `premium-bonds`, `workplace-pension`, `sipp`, `state-pension`.
- [ ] **Step 7: Spot-check** MA, CA, NY, TX, FL, PA, OH and WA against their agencies. Record each result and link in `docs/tax-planner.md`. If a state differs, stop and ask Erin which figure to use.
- [ ] **Step 8: Run the tests** (PASS) **and commit** `Tax planner: federal, state and account data`.

---

### Task 2: The rules in JavaScript

**Files:** Create `scripts/tax-planner/model.mjs`. Test: `test/tax-planner-model.test.js`.

**Consumes:** Task 1's data shapes.

**Produces:**

- `bracketTax(amount, brackets): number`
- `estimate(input, federal, state): { mode, routes }`, where `mode` is `before`, `move-year` or `later`, and `routes` has `joint`, `separate` and `head`, each `{ federal, state, total, left, available, problems: string[] }`
- `accounts(input, federal, types): { fbar: {citizen, arrival}, form8938: {joint, citizen, arrival} }`, each `File`, `No on these numbers`, `Ask a preparer` or `Fill in your accounts`

**Input shape:**

```js
{ residenceDate: 'YYYY-MM-DD', state: 'MA', children: 0, rate: 0.8, yearEndRate: 0.8,
  marriedAtYearEnd: true, earlierJointChoice: false, earlierUsVisits: false, twoStates: false, usIncomeBefore: false,
  livedAbroad: { citizen: false, arrival: false },
  head: { residentAllYear, qualifyingPerson, halfCosts, spouseApartSixMonths },
  people: { citizen: P, arrival: P }, accounts: [A] }
// P: { rows: { wages, selfEmployment, interest, dividends, gains, fundGains, pensions, other }, withheldFederal, withheldState }
// each row: { ukBefore, ukAfter, taxBefore, taxAfter } in pounds, and us in dollars
// A: { owner: 'citizen'|'arrival'|'joint', type, currency: 'GBP'|'USD', highYear, highSince, yearEnd }
```

**Rules:**

- `mode` is `move-year` when the residence date falls in the tax year after 1 January; `later` when it is 1 January or earlier; `before` when it is after the tax year. If `earlierJointChoice` is true, the mode is always `later`: Publication 519 says the choice carries on, with worldwide income for both, until it is suspended or ended.
- Joint counts all income for both. In a move year, separate and head routes leave out the arrival's `ukBefore` and `taxBefore`, and give the arrival no federal or state deduction. In later years the arrival gets the separate deduction.
- The head route taxes the citizen at head rates and the arrival at separate rates.
- UK tax credit, per return, in two groups: investment (`interest`, `dividends`, `gains`) and everything else. Each is the smaller of UK tax paid and `tax × UK income in the group ÷ total income`.
- State tax is the state tax on the return's full income × income after the move ÷ total income. The joint route uses joint amounts; the others use single amounts. Children count on the joint return, or on the citizen's.
- `problems` holds a reason for each of: self-employment income, fund gains, US income before residence, two states, long earlier US visits, not married at year end, missing rate or date. Any problem makes `total` and `left` `null`. Two states alone makes only `state`, `total` and `left` `null`.
- `head.available` in a move year needs `residentAllYear`, `qualifyingPerson` and `halfCosts`; a later year also needs `spouseApartSixMonths`.
- FBAR adds the `highYear` of each owner's `yes` and `ask` accounts, with joint accounts in full. If it passes 10,000 only because of `ask` accounts, the answer is `Ask a preparer`.
- Form 8938 uses `highSince` for the arrival's separate return and `highYear` for the joint return and the citizen. Joint accounts count once on a joint return and in full on each separate return. It applies the same `ask` rule. The abroad thresholds apply only when `livedAbroad` is true for that person, or for either person on a joint return.

- [ ] **Step 1: Write the failing tests** around this couple: moved 1 July 2026, rate 0.8. Citizen has $90,000 US wages. Arrival has £32,000 UK wages before the move, £4,800 UK tax on them, and $20,000 US wages after.

```js
test('move year, Massachusetts: three routes', () => {
  const { mode, routes: r } = estimate(couple({ state: 'MA' }), f2026, ma);
  assert.equal(mode, 'move-year');
  near(r.joint.federal, 11249.33);     // 15,340 less a 4,090.67 credit
  near(r.separate.federal, 13122);     // 10,970 + 2,152
  near(r.head.federal, 9700);          // 7,548 + 2,152
  near(r.joint.state, 5177.33);        // 7,060 x 110/150
  near(r.separate.state, 5280);        // 4,280 + 1,000
});
test('Texas has no state tax', () => near(estimate(couple({ state: 'TX' }), f2026, tx).routes.joint.state, 0));
test('the credit never exceeds UK tax paid', () => near(estimate(couple({ state: 'TX', ukTax: 800 }), f2026, tx).routes.joint.federal, 14340));
test('investment and earnings credits stay apart', () => { /* £4,000 untaxed ISA interest after the move, wages heavily taxed: the separate-route arrival gets a zero credit on interest */ });
test('dates pick the mode', () => {
  for (const [d, m] of [['2026-01-01', 'later'], ['2026-01-02', 'move-year'], ['2026-12-31', 'move-year'], ['2025-06-01', 'later'], ['2027-01-01', 'before']])
    assert.equal(estimate(couple({ residenceDate: d }), f2026, ma).mode, m);
});
test('an earlier joint choice means both are residents all year', () => {
  const { mode, routes: r } = estimate(couple({ state: 'TX', earlierJointChoice: true }), f2026, tx);
  assert.equal(mode, 'later');
  near(r.separate.federal, 12643.33); // 10,970 + (5,020 less a 3,346.67 credit)
});
test('no income gives zero, not NaN', () => near(estimate(couple({ empty: true }), f2026, ma).routes.joint.total, 0));
test('head needs every answer', () => { /* loop: each answer false or missing gives available === false */ });
test('each problem hides the total', () => { /* loop over the listed problems */ });
test('a £9,000 joint account counts in full for each owner', () => {
  const r = accounts(withAccounts([joint(9000)]), f2026, types); // $11,250 each
  assert.deepEqual(r.fbar, { citizen: 'File', arrival: 'File' });
});
test('exactly $10,000 is not over the threshold', () => { /* citizen £8,000: 'No on these numbers' */ });
test('Form 8938 counts a joint account once on a joint return, in full on separate ones', () => { /* £60,000 joint = $75,000 year end: joint 'No on these numbers', citizen 'File' */ });
test('a pension alone gives Ask a preparer', () => { /* arrival workplace pension £40,000 */ });
```

Turn each comment into assertions with the numbers it states.

- [ ] **Step 2: Run** `node --test test/tax-planner-model.test.js`. Expected: FAIL, module missing.
- [ ] **Step 3: Implement** the three functions. No rounding inside the model.
- [ ] **Step 4: Run the tests** (PASS) **and commit** `Tax planner: rules and worked examples`.

---

### Task 3: Input tabs, routes and state tab

**Files:** Create `scripts/tax-planner/sheets.mjs`, `scripts/build-tax-planner.mjs`, `test/helpers/recalc.js`. Modify `package.json` (dev dependency). Test: `test/tax-planner-workbook.test.js`.

**Consumes:** Task 1's data. Task 2's `estimate` for comparison in tests only.

**Produces:**

- `buildPlanner({ federal, states, types, generatedAt }): { book: ExcelJS.Workbook, refs }`. `refs` maps input and result paths to cells, for example `refs['people.arrival.wages.ukBefore'] = { sheet: 'Income', cell: 'C22' }` and `refs['routes.joint.total']`.
- `recalc(book, refs, input): (path) => value` in the test helper. It copies the workbook into HyperFormula with `{ licenseKey: 'gpl-v3', useArrayArithmetic: true }`, sets the inputs, and reads results.

**Decisions:**

- Tab order: `Start here`, `Income`, `Filing routes`, `State`, `Accounts`, `Summary`, `About`, `Data`.
- Bracket tax uses increments on the Data tab, which also handles any state without moving ranges: `SUMPRODUCT((codes=state)*(statuses=status)*(x>from)*(x-from)*increment)`.
- The exchange rate label is "Pounds per US dollar, for example 0.76". 2026 and 2027 start empty, with the IRS yearly average page linked.
- Yes/No cells are lists. Amounts allow numbers from 0. Dates allow real dates only. Only yellow input cells are unlocked; sheets are protected with no password.
- Messages: `Fill in Start here`, `Check your entries`, `Incomplete: ask a preparer`, `Not on your answers`, and, for `before`, `This edition covers the year you move, or later`.
- Set `book.calcProperties.fullCalcOnLoad = true`.
- The Filing routes tab lists what the estimate leaves out beside the totals, copied from the spec's "Left out" list.

- [ ] **Step 1: Write the failing tests**

```js
test('the workbook agrees with the model', () => {
  // every Task 2 couple x MA, TX, CA, NY, UT x 2026, 2027
  for (const c of cases) for (const route of ['joint', 'separate', 'head'])
    for (const part of ['federal', 'state', 'total'])
      agree(get(`routes.${route}.${part}`), model.routes[route][part]); // null matches a message
});
test('an empty file shows messages, never an error', () => {
  for (const v of allCells(recalc(book, refs, {}))) assert.ok(!isErrorValue(v));
  assert.equal(recalc(book, refs, {})('routes.joint.total'), 'Fill in Start here');
});
test('text in an amount says Check your entries', () => { /* wages.us = 'abc' */ });
test('the exchange rate rejects an upside-down rate', () => {
  assert.deepEqual(validation('rate').formulae, [0.4, 1]);
});
test('no formula contains a bracket or deduction figure', () => { /* scan all formulas for every federal amount over 1,000 */ });
test('no formula uses a function Google Sheets or older Excel lacks', () => { /* banned list from Global Constraints */ });
test('no route is called best', () => { /* no cell matches /best|cheapest|recommend/i */ });
```

- [ ] **Step 2: Run them.** Expected: FAIL, module missing.
- [ ] **Step 3: Install** `npm i -D hyperformula@3.0.0 --save-exact` and write the helper.
- [ ] **Step 4: Build** the `Data`, `Start here`, `Income`, `Filing routes` and `State` tabs. The State tab shows the kind, brackets, amounts, notes, local tax warning, agency link and, in the 2027 file, "2026 state rates".
- [ ] **Step 5: Run the tests** (PASS) **and commit** `Tax planner: income, routes and state tabs`.

---

### Task 4: Accounts, summary and sources

**Files:** Modify `sheets.mjs`, `build-tax-planner.mjs`, `test/tax-planner-workbook.test.js`.

**Consumes:** `buildPlanner`, `refs`, `recalc`, and Task 2's `accounts`.

**Produces:** refs `fbar.citizen`, `fbar.arrival`, `form8938.joint`, `form8938.citizen`, `form8938.arrival`; 40 account rows as `accounts.0.owner` and so on; `OUTPUTS`, the two file paths, from `build-tax-planner.mjs`:

- `public/downloads/american-visa-guide-tax-planner-2026.xlsx`
- `public/downloads/american-visa-guide-tax-planner-2027.xlsx`

- [ ] **Step 1: Write the failing tests**

```js
test('account answers agree with the model', () => { /* every Task 2 account case */ });
test('a half-filled account row does not say No', () => {
  assert.equal(get({ owner: 'citizen', type: 'bank' })('fbar.citizen'), 'Fill in your accounts');
});
test('a Stocks and Shares ISA shows the fund warning', () => { /* row message links to /life/tax#life_7a */ });
test('Summary fits one printed page and repeats the route totals', () => {
  assert.equal(sheet('Summary').pageSetup.fitToHeight, 1);
});
test('About lists every source with its date, and credits Tax Foundation', () => {
  assert.match(text('About'), /Tax Foundation.*CC BY-NC 4\.0.*reformatted/s);
});
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Build the three tabs** to the spec's sections 5 to 7. Beside the FBAR result, state that it uses the whole calendar year and that the IRS page does not address a part-year resident.
- [ ] **Step 4: Run** `node scripts/build-tax-planner.mjs`, then the tests (PASS).
- [ ] **Step 5: Open both files** in Numbers or Excel and upload one to Google Sheets, if Erin agrees. Enter the Task 2 couple and check the three totals. Report which apps were checked.
- [ ] **Step 6: Commit** `Tax planner: accounts, summary and sources`.

---

### Task 5: Site page and deploy

Start after the Stage 8 ISA fix has merged, then rebase: both edit `before-you-leave.html` and `life/tax.html`.

**Files:** Create `public/tools/tax-planner.html`, `docs/tax-planner.md`, `test/tax-planner-page.test.js`. Modify `vercel.json`, `package.json`, `.gitignore`, `public/js/section-nav.js`, `public/tools.html`, `public/sitemap.xml`, `public/life/tax.html`, `public/guide/before-you-leave.html`, `public/guide/us-entry.html`, `docs/site-labels.md`.

- [ ] **Step 1: Write the failing tests**

```js
test('the deploy builds the planner before the search index', () => { /* order in vercel.json buildCommand */ });
test('both generated files are git-ignored', () => { /* two .gitignore lines */ });
test('the page links both files', () => { /* both hrefs, matching OUTPUTS */ });
test('the page says what stays private and what is left out', () => {
  assert.match(page, /nothing you type reaches this site/i);
  assert.match(page, /rough estimate/i);
});
test('Tools, Tax after you move and Stage 8 link to the planner', () => { /* href="/tools/tax-planner" */ });
test('the master workbook gains exactly one planner task', () => { /* loadStages(PUBLIC), filter /tax planner/i, length 1 */ });
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the page** from the layout of `public/tools/workbook.html`: title "Tax and FBAR planner", a download button per year, the tabs, what it leaves out, the filing routes with links to IRS Publications 519 and 501, sources and page history. Do not show a Google Sheets button until Erin supplies a copy.
- [ ] **Step 4: Wire it in.** Add `node scripts/build-tax-planner.mjs` to `buildCommand` after the master workbook, and `build:tax-planner` to `package.json`. Add the tool to `SECTIONS`, `TOOLS` and `RELATED_TOOLS`. Bump `section-nav.js?v=` on every page that loads it.
- [ ] **Step 5: Add the Stage 9 task** under "Either of you", and raise the page's task count: "Plan your first US tax return and FBAR: list each person's income and foreign accounts in the tax planner." Update dates and page history on each edited page.
- [ ] **Step 6: Write `docs/tax-planner.md`:** autumn IRS update, February Tax Foundation update, yearly IRS exchange rate, the license check if the site takes sponsors or ads, and Erin's Google Sheets step.
- [ ] **Step 7: Run** `npm test`, `npm run lint` and `npm run test:pages`. View the page at 1366px and phone width.
- [ ] **Step 8: Commit** `Add the tax and FBAR planner page`, then ask Erin about a PR.

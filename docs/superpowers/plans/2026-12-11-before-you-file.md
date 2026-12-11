# Before you file the I-130 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `/guide/i130/before-you-file`, the first Stage 1 child page, and move or align the pre-filing advice now spread across `while-you-wait`, `nvc/documents` and the Stage 1 Action list.

**Architecture:** A static HTML child page built from the `while-you-wait.html` template (right rail, `child-sec` sections, `page-notes`, `page-history`). Registration follows the 8 December 2026 split pattern: `section-nav.js` menu and related tools, sitemap, the Stage 1 `stage-pages` list, and the test registries in `guide-split.test.js` and `stage-pages.test.js`. Every new claim is researched into a notes file before copy is written.

**Tech Stack:** Static HTML/CSS/JS in `public/`, Node's built-in test runner (`npm test`), `scripts/build-workbook.mjs` (needs `exceljs`).

**Spec:** `docs/superpowers/specs/2026-12-11-before-you-file-design.md`

## Global Constraints

- `docs/style-guide.md` governs. Sentence-case headings; no skipped heading levels; five H3s per H2 at most; paragraphs of 60 words at most; a sentence listing three or more items becomes a list; no em dashes; no "below"/"above"; dates as "7 December 2026"; callout title ≤ 55 characters, body ≤ 300; fold only sources and page history.
- Every official figure and legal claim links a primary source: State Department, FAM, USCIS, NVC, CBP, US Embassy London, INA (uscode.house.gov), CFR (ecfr.gov), GovInfo, Federal Register; plus ACRO, GOV.UK/HMCTS and IRS for UK records and US tax. Blogs, law firms and AI summaries are leads only.
- Member-reported data carries the label and case count. The 28 to 38 month figure is AVG's estimate, not member-reported.
- No member usernames or personal details anywhere, page source included. Erin's court-record experience goes in as a general point.
- Every Track My Visa mention links to https://trackmyvisa.com.
- Every touched page gets a page-history entry, worded as an update (not a correction), and its "Last updated" date set to the day of the change.
- Bump `?v=` on any changed CSS or JS file, in every page that loads it.
- Never edit the generated workbook xlsx by hand.
- Branch `claude/optimistic-planck-321s06`. Commit Co-Authored-By line, no `Claude-Session:` trailer. Ask Erin before each push or PR.
- Already failing before this work: `test/workbook-build.test.js` (`Cannot find module 'exceljs'`). Report it; fix only by installing dependencies (`npm ci`).

## Review Focus

1. A reader following an old link to `/guide/i130/while-you-wait#visiting-while-pending` for visa advice expects to find it. That anchor stays, and the section keeps a line linking to `/guide/i130/before-you-file#visitor-visa`. Test in Task 3.
2. A reader who is not British but lives in the UK must not read "use ESTA" as applying to them. The visa section states that ESTA depends on nationality and links to the nationality caveat. Test in Task 2.
3. On a phone, the police certificate timing table must still read. Every body cell except a row's first carries `data-label`. Test in Task 2.
4. The 28 to 38 month figure drifts if `/data/how-long` changes. The test reads the figure from both pages and compares them. Test in Task 2.
5. A legal claim without a source. Every `fnref-N` has a matching `fn-N`, and every external link in Notes points to an allowed primary-source domain. Test in Task 2.

---

### Task 0: Research the primary sources

**Files:**
- Create: `docs/superpowers/research/2026-12-11-before-you-file-sources.md`

**Interfaces:**
- Produces: one table row per claim: `claim | source title | URL | exact quote | date checked | verdict (holds / drop)`. Task 2 writes copy only from rows marked "holds".

- [ ] **Step 1: Fetch the sources this environment can reach** (curl through the proxy works for these): 9 FAM 302.11 (unlawful presence), 9 FAM 302.3 (crimes), 9 FAM 504.4 (police and court records), INA 212(a)(9)(B), 212(a)(6)(C)(i), 216 and 101(b)(1)(B) on uscode.house.gov, 8 CFR 204.2(i)(3) on ecfr.gov, ACRO's police certificate service page, GOV.UK/HMCTS guidance on court records from closed courts, IRS guidance for US citizens living abroad.
- [ ] **Step 2: Read the sources Erin supplies** (travel.state.gov, uscis.gov and uk.usembassy.gov return 403 to this environment): the Visa Denials PDF already in hand, plus the list in the hand-off message. Record each one's date as the date the copy was saved.
- [ ] **Step 3: Fill the table** for these claims: the 3-year and 10-year bars and that filing does not lift them; misrepresentation is permanent; I-601 and extreme hardship to a qualifying relative; which countries need a police certificate (6 months residence, nationality, 12 months elsewhere, any arrest); certificates from countries other than the UK do not expire unless you go back to live there; ACRO lasts 12 months; ACRO offers no priority service now and its standard time; court records needed for each conviction; how to get records from a closed court; the Rehabilitation of Offenders Act does not apply and cautions count; the I-864 needs the most recent federal tax return or transcript; conditional residence turns on marriage age at admission; F2A converts on naturalization; stepchild marriage before 18; each child needs their own I-130; UK decree absolute or final order; the 2025 rule on applying in your country of nationality or residence (lead).
- [ ] **Step 4: Commit**

```bash
git add docs/superpowers/research/2026-12-11-before-you-file-sources.md
git commit -m "Research notes for the Before you file page"
```

### Task 1: Register the new page

**Files:**
- Create: `public/guide/i130/before-you-file.html` (skeleton: head, breadcrumb, header, empty `stage-content`, empty Notes, page history)
- Modify: `public/js/section-nav.js` (Stage 1 group; `RELATED_TOOLS`), `public/sitemap.xml`, `public/guide/i130.html` (`stage-pages` list, "six more pages" → "seven more pages", page history), every page that loads `section-nav.js` (`?v=` bump)
- Test: `test/guide-split.test.js`, `test/stage-pages.test.js`, `test/fixtures/stage-ids.json`

**Interfaces:**
- Produces: URL `/guide/i130/before-you-file`; file `public/guide/i130/before-you-file.html`; menu entry `{ href: '/guide/i130/before-you-file', text: 'Before you file', sub: true }`, first under Stage 1; `RELATED_TOOLS['/guide/i130/before-you-file'] = ['/tools/checklist-i130', '/tools/worksheet-i864', '/tools/worksheet-ds260']` (check the DS-260 worksheet's real path in `TOOLS`).

- [ ] **Step 1: Write the failing tests.** In `guide-split.test.js`, put `'/guide/i130/before-you-file'` first in `CHILDREN['/guide/i130']`. In `stage-pages.test.js`, add `'i130/before-you-file'` first in the Stage 1 child list of `PAGES`.
- [ ] **Step 2: Run** `node --test test/guide-split.test.js test/stage-pages.test.js`. Expected: FAIL ("each overview lists its child pages in order", "child pages are in the sitemap…", missing file).
- [ ] **Step 3: Implement.** Copy the head and body chrome from `while-you-wait.html`. Title "Before you file the I-130 | American Visa Guide"; description and og tags to match; canonical URL; breadcrumb Home > Guide > Stage 1: I-130 > Before you file the I-130; eyebrow "Stage 1: I-130"; `page-dates` set to today. Add the menu entry, related tools, sitemap URL and the `stage-pages` link (first, with a one-line description in the existing style). Bump `section-nav.js?v=` everywhere it loads. Add the new page's ids to `stage-ids.json`.
- [ ] **Step 4: Run** `npm test`. Expected: all pass except `workbook-build.test.js` (pre-existing).
- [ ] **Step 5: Commit** `git commit -m "Register the Before you file page in Stage 1"`

### Task 2: Write the page

**Files:**
- Modify: `public/guide/i130/before-you-file.html`
- Create: `test/before-you-file.test.js`
- Modify: `test/fixtures/stage-ids.json`

**Interfaces:**
- Consumes: the Task 0 research table; the visa and cost paragraphs from `while-you-wait.html` lines 65 to 82 (moved here, minus the member 214(b) line).
- Produces: section ids in this order, which Tasks 3 to 5 link to: `wait`, `immigration-history`, `police-certificates`, `visitor-visa`, `where-to-finish`, `petitioner-taxes`, `two-year-marriage`, `other-checks`.

- [ ] **Step 1: Write the failing tests** in `test/before-you-file.test.js`:

```js
test('sections appear in the agreed order', () => {
  assert.deepEqual(sectionIds(page), ['wait', 'immigration-history', 'police-certificates', 'visitor-visa',
    'where-to-finish', 'petitioner-taxes', 'two-year-marriage', 'other-checks']);
});
test('the wait figure matches /data/how-long', () => {
  const fig = (h) => h.match(/about (\d+) to (\d+) months from filing the I-130/)[0];
  assert.equal(fig(page), fig(read('data/how-long.html')));
  assert.match(text('#wait'), /estimate/i);
  assert.doesNotMatch(text('#wait'), /member-reported/i);
});
test('the visa section says ESTA depends on nationality', () => {
  assert.match(text('#visitor-visa'), /nationality/i);
});
test('the member 214(b) claim did not move', () => {
  assert.doesNotMatch(page, /In members' experience, most applicants/);
});
test('table cells carry data-label for phones', () => {
  for (const row of bodyRows(page)) for (const td of row.slice(1)) assert.match(td, /data-label="/);
});
test('every footnote reference has a note, and notes cite primary sources', () => {
  for (const n of fnrefs(page)) assert.ok(page.includes(`id="fn-${n}"`), `fn-${n}`);
  const ALLOWED = /^https:\/\/([a-z0-9-]+\.)*(state\.gov|uscis\.gov|usembassy\.gov|uscode\.house\.gov|ecfr\.gov|govinfo\.gov|federalregister\.gov|acro\.police\.uk|gov\.uk|irs\.gov|trackmyvisa\.com)\//;
  for (const href of externalLinks(notes(page))) assert.match(href, ALLOWED, href);
});
```

Helpers (`sectionIds`, `text`, `bodyRows`, `fnrefs`, `notes`, `externalLinks`) are plain regex readers over the HTML, local to this file.

- [ ] **Step 2: Run** `node --test test/before-you-file.test.js`. Expected: FAIL.
- [ ] **Step 3: Write the eight sections** to the spec's "The page" section, using `<section class="child-sec" id="…">` with an H2 each. Section 3's timing table has three rows, as in the spec (other countries; UK ACRO later; UK ACRO and court records now if you have any record or caution), each with `data-label="When to order"` and `data-label="Why"` on its second and third cells. Section 8 is a list of "link: description" lines. Lead (`child-lead`): some decisions get harder or impossible once the petition is in. Notes: one `fn-N` per source used. Page history: "Added 11 December 2026: new page." (use the real date).
- [ ] **Step 4: Run** `npm test`. Expected: all pass except `workbook-build.test.js`.
- [ ] **Step 5: Commit** `git commit -m "Write the Before you file page"`

### Task 3: Move the visa and cost material out of while-you-wait

**Files:**
- Modify: `public/guide/i130/while-you-wait.html` (lines 65 to 82; Notes; page history; Last updated)
- Modify: `test/fixtures/stage-ids.json` (if `fnref-1` moves)
- Test: `test/before-you-file.test.js`

- [ ] **Step 1: Write the failing test**

```js
test('while-you-wait keeps the anchor and points to the new page', () => {
  const w = read('guide/i130/while-you-wait.html');
  assert.match(w, /id="visiting-while-pending"/);
  assert.match(w, /href="\/guide\/i130\/before-you-file#visitor-visa"/);
  assert.doesNotMatch(w, /Already in the US on a student or work visa/);
  assert.doesNotMatch(w, /In members' experience, most applicants/);
});
```

- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement.** Remove the "Need a visa to visit or study?" block through the cost list and the paragraph after it. Keep the ESTA rules, the address-reporting change, the no-work warning and the I-601 member report. Add one line in their place: getting a visitor or student visa, and choosing where to finish, are decisions to make before you file, linking to `#visitor-visa` and `#where-to-finish` on the new page. If footnote 1 belonged only to the moved text, move it and renumber. Page history: an update entry naming what moved and where. Update the snapshot. The moved paragraphs carry no ids, so `moved-anchors.js` needs no entry; confirm with `grep -n ' id="' ` over lines 65 to 82 before you skip it.
- [ ] **Step 4: Run** `npm test`. Expected: all pass except `workbook-build.test.js`.
- [ ] **Step 5: Commit** `git commit -m "Move pre-filing visa advice to Before you file"`

### Task 4: Align the NVC documents page

**Files:**
- Modify: `public/guide/nvc/documents.html` (line 75; page history; Last updated)
- Test: `test/before-you-file.test.js`

- [ ] **Step 1: Write the failing test**

```js
test('nvc/documents agrees: order other-country certificates before filing', () => {
  const d = read('guide/nvc/documents.html');
  assert.doesNotMatch(d, /near the end of the I-130 wait or early at NVC/);
  assert.match(d, /href="\/guide\/i130\/before-you-file#police-certificates"/);
});
```

- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Rewrite line 75**: certificates from countries you do not live in now can take months and may need a visit; order them before you file if you can, or as soon as you can if you have already filed. Link to `#police-certificates`. Page history: update entry.
- [ ] **Step 4: Run** `npm test`. Expected: all pass except `workbook-build.test.js`.
- [ ] **Step 5: Commit** `git commit -m "Align NVC police certificate timing with Before you file"`

### Task 5: Stage 1 Action list, guide overview and workbook

**Files:**
- Modify: `public/guide/i130.html` (Action list lines 141 to 175; `action-jump` count line 58; page history), `public/guide.html` (one line pointing planners to the new page)
- Regenerate: workbook via `npm run build:workbook`
- Test: `test/workbook-extract.test.js`, `test/stage-pages.test.js`

**Interfaces:**
- Consumes: section ids from Task 2.

- [ ] **Step 1: Write the failing test** in `test/before-you-file.test.js`:

```js
test('the Stage 1 Action list links each pre-filing task to the new page', () => {
  const s = read('guide/i130.html');
  for (const id of ['police-certificates', 'visitor-visa', 'petitioner-taxes'])
    assert.match(s, new RegExp(`href="/guide/i130/before-you-file#${id}"`), id);
  assert.match(read('guide.html'), /href="\/guide\/i130\/before-you-file"/);
});
```

- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement.** Add to the Action list, in the existing role markup: Beneficiary: order police certificates from other countries you lived in, and court records if you have any record (`#police-certificates`). Beneficiary: need a visitor or student visa? Get it first (`#visitor-visa`). Petitioner: living abroad? Make sure your US tax returns are filed (`#petitioner-taxes`). Update the `action-jump` counts to match. Add the `/guide` line. Run `npm ci` if `exceljs` is missing, then `npm run build:workbook`.
- [ ] **Step 4: Run** `npm test` and `npm run lint`. Expected: all pass, including `workbook-build.test.js` once `exceljs` is installed. If any test still fails, report it with its output.
- [ ] **Step 5: Commit** `git commit -m "Add pre-filing tasks to the Stage 1 Action list"`

### Task 6: Check the page in a browser

- [ ] **Step 1:** Serve `public/` locally (`npx serve public` or `python3 -m http.server -d public`). With Playwright, load `/guide/i130/before-you-file` at 390px and 1280px wide and take screenshots (deviceScaleFactor 1). Check that the rail lists the eight sections, the table shows as blocks on the phone, and the sidebar shows "Before you file" first under Stage 1.
- [ ] **Step 2:** Load `/guide/i130/while-you-wait#visiting-while-pending` and confirm the pointer line shows.
- [ ] **Step 3:** Hand off: list sources used, claims dropped, the held-back member 214(b) line, the myProgress follow-up, and ask Erin before pushing or opening a PR.

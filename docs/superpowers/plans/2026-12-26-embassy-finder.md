# Embassy finder and "Not interviewing in London?" page: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `/guide/other-embassies`, a page that names the US embassy for an IR or CR case and gives readers a one-page worksheet of questions to ask it.

**Architecture:** One data file holds every country, embassy, notice and check date. One script turns two answers into a result, with the rules in pure functions that Node can test. A Mac command compares a newly saved copy of the official list with the last one.

**Tech stack:** Static HTML, CSS and plain JavaScript. `node --test`, Playwright. No new dependency.

**Spec:** [the approved design](../specs/2026-12-26-embassy-finder-design.md). The approved words and behavior are in [the mockup files](../research/2026-12-26-embassy-finder/): `mockup-finder.js`, `mockup-page.html`, `places-and-posts.json` and `read-list.js`. Copy text from them exactly unless this plan changes it.

## Needed from Erin before it goes live

Erin supplied the Abu Dhabi, Baghdad, Kinshasa and Jerusalem pages and the opening paragraph on 26 December 2026. They confirm all five warnings and the Jerusalem answer. One page is left:

- **Abu Dhabi's [notice about visa services resuming](https://ae.usembassy.gov/important-notice-resumption-of-routine-visa-services/).** If it says immigrant visas have restarted, remove the Abu Dhabi warning. If nobody has opened it, keep the warning, which stays true because it gives the dates of both alerts.

The opening in `mockup-page.html` is Erin's own words. Don't edit it. It is split into two paragraphs for the 60-word rule, and three links were added.

## Global constraints

- No cost, account, database or AI feature. Answers are never sent, stored or put in the page address.
- `<html data-no-trackers>` on the page, and the page is on the privacy policy's list.
- Never say embassies are "routine" or "back to normal". Baghdad's notice may say routine processing *isn't* available.
- Wording that is fixed: "This nationality is affected by the travel ban".
- Dates read "26 December 2026". American spelling. No em dashes. Every Track My Visa mention links to https://trackmyvisa.com/.
- Colors come from `tokens.css`. Gaps are 8, 12, 20, 24, 40 or 64px. No inline styles. `calm.css` loads last.
- Store the end of each instruction address, not the full link.
- "Erin" only, and no member details, in any file. The repository is public.
- Ask Erin before pushing, opening a PR or merging. Pushing to main deploys.

## Review focus

1. Someone changes a menu after getting an answer: the old answer must disappear, so it can't be read as the new one. (Task 3)
2. The finder is hidden: "On this page" must not link to it. (Task 3)
3. The data file fails to load, or is an old copy: the finder stays hidden, and the rest of the page works. (Task 3)
4. Someone prints after using the finder: the answer, with a nationality in it, stays off the worksheet. (Task 3)
5. An embassy with a warning comes up through nationality, not residence: the warning still shows. (Task 2)

## Files

| File | Job |
|---|---|
| `public/js/embassy-data.js` (new) | Countries, embassies, travel ban list, notices, check dates |
| `public/js/embassy-finder.js` (new) | The rules, then the page behavior |
| `public/guide/other-embassies.html` (new) | The page |
| `public/css/other-embassies.css` (new) | Form and worksheet styles |
| `scripts/finder/read-list.js`, `scripts/finder/compare-list.mjs` (new) | Reads a saved PDF of the list and compares it |
| `data/embassy-list.json` (new) | The last list compared |
| `docs/embassy-finder.md` (new) | The monthly routine |
| `scripts/links/summary.mjs` | The 30-day reminder |
| `public/js/section-nav.js`, `public/guide.html`, `public/sitemap.xml`, `public/privacy.html` | Register the page |

---

### Task 1: The data

**Files:** create `public/js/embassy-data.js`, `test/embassy-finder.test.js`.

**Interfaces:** produces a global `EMBASSY_DATA`, also `module.exports` in Node (follow the end of `section-nav.js`):

```js
{ checked: { list: '2026-12-26', ban: '2026-12-26', notices: '2026-12-26' },
  maxDays: 60,
  posts:   { ABD: { city: 'Abu Dhabi', country: 'United Arab Emirates', page: 'ABD-Abu-Dhabi.html' } },
  places:  { 'Zambia': ['JHN'] },
  alsoKnownAs: { 'Burma': 'Myanmar' },
  notes:   { 'Russia': '…' },
  ban:     ['Afghanistan'],
  notices: { KIN: { text: '…', url: 'https://…', link: '…' } } }
```

- [ ] **Step 1: Create the branch in its own folder**, because other sessions share the main checkout: `git worktree add -b embassy-finder .claude/worktrees/embassy-finder origin/main`, then `npm ci` there. Copy in the design, this plan and the mockup folder. Leave the brief out: it holds visitor counts.
- [ ] **Step 2: Write the failing tests**

```js
const D = require('../public/js/embassy-data.js');
test('the lists are whole', () => {
  assert.equal(Object.keys(D.places).length, 233);
  assert.equal(Object.keys(D.posts).length, 114);
  assert.equal(new Set(D.ban).size, 39);
});
test('every place leads to an embassy with a city, country and page', () => {
  for (const [place, codes] of Object.entries(D.places)) {
    assert.ok(codes.length, place);
    for (const c of codes) for (const k of ['city', 'country', 'page']) assert.ok(D.posts[c]?.[k], `${place} ${c} ${k}`);
  }
  assert.equal(D.posts.LIB.country, 'Gabon');
});
test('every other list uses names and codes that exist', () => {
  for (const n of [...D.ban, ...Object.keys(D.notes), ...Object.keys(D.alsoKnownAs)]) assert.ok(D.places[n], n);
  for (const c of Object.keys(D.notices)) assert.ok(D.posts[c], c);
});
test('notices link to official sites and make no promise', () => {
  for (const { text, url } of Object.values(D.notices)) {
    assert.match(new URL(url).hostname, /(^|\.)(usembassy|state)\.gov$/);
    assert.doesNotMatch(text, /back to normal|has reopened/i);
  }
});
test('no full instruction address is stored', () =>
  assert.doesNotMatch(JSON.stringify(D), /Supplements_by_Post/));
```

- [ ] **Step 3: Run** `node --test test/embassy-finder.test.js`. Expected: fails, module not found.
- [ ] **Step 4: Write the data file.** Convert `places-and-posts.json`. Take `alsoKnownAs`, `notes`, `ban` and the five notices from `mockup-finder.js`. Add `'Palestinian territories': ['JRS']` with "West Bank and Gaza" in brackets, and `'Nauru': 'Naoero'`.
- [ ] **Step 5: Run the tests.** Expected: pass. **Commit.**

### Task 2: The rules

**Files:** create `public/js/embassy-finder.js`; extend `test/embassy-finder.test.js`.

**Interfaces:** consumes `EMBASSY_DATA`. Produces, exported in Node before any page code runs:

- `isFresh(data, now: Date) → boolean`: true when all three `checked` dates are present, valid and at most `maxDays` old.
- `answer(data, live: string, nat: string) → { flag, live, nat, same }`
  - `''` means not chosen, `'?'` means "Not on this list".
  - `live` and `nat` are `null` or `{ place, codes, kind }`, where `kind` is `'listed'`, `'unlisted'` or `'ask-nvc'`. `nat` is `null` when it is empty or equals `live`.
  - `same` is true when both are listed and give the same embassies. A `'?'` or the Palestinian territories as a nationality is never `same`.
  - `flag` is `null` or `{ kind, place }`, first match wins: `'nationality'` (nationality on the ban list), `'documents'` (Palestinian territories in either answer), `'residence'` (lives in a listed country, no nationality given), `'other-nationality'` (lives in one, has another nationality).

- [ ] **Step 1: Write the failing tests**

```js
const { answer, isFresh } = require('../public/js/embassy-finder.js');
const codes = (l, n) => { const a = answer(D, l, n); return [a.live?.codes, a.nat?.codes ?? null]; };
test('residence first, then nationality', () => {
  assert.deepEqual(codes('Zambia', 'Ukraine'), [['JHN'], ['KEV']]);
  assert.deepEqual(codes('Ghana', ''), [['ACC'], null]);
  assert.deepEqual(codes('Ghana', 'Ghana'), [['ACC'], null]);
  assert.equal(answer(D, 'Norway', 'Finland').same, true);
  assert.equal(answer(D, '', 'Ghana').live, null);
});
test('several embassies, and the unlisted', () => {
  assert.deepEqual(codes('India', '')[0], ['BMB', 'NWD']);
  assert.deepEqual(codes('Iran', '')[0], ['ANK', 'YRV']);
  assert.equal(answer(D, '?', 'Brazil').live.kind, 'unlisted');
});
test('Palestinian territories', () => {
  assert.deepEqual(codes('Palestinian territories', '')[0], ['JRS']);
  assert.equal(answer(D, 'Israel', 'Palestinian territories').nat.kind, 'ask-nvc');
  assert.equal(answer(D, 'Israel', 'Palestinian territories').same, false);
});
test('exactly 39 nationalities get the firm warning', () => {
  const hit = Object.keys(D.places).filter((n) => answer(D, 'United Kingdom', n).flag?.kind === 'nationality');
  assert.deepEqual(hit.sort(), [...D.ban].sort());
});
test('the other flags', () => {
  const kind = (l, n) => answer(D, l, n).flag?.kind ?? null;
  assert.equal(kind('Nigeria', ''), 'residence');
  assert.equal(kind('Nigeria', 'Ghana'), 'other-nationality');
  assert.equal(kind('Jordan', 'Palestinian territories'), 'documents');
  assert.equal(kind('Palestinian territories', 'Syria'), 'nationality');
  assert.equal(kind('Ghana', 'France'), null);
});
test('an embassy with a notice can come up through nationality', () =>
  assert.deepEqual(codes('Belgium', 'Republic of the Congo')[1], ['KIN']));
test('hides after 60 days, or when any date is missing', () => {
  const on = (d) => isFresh(D60, new Date(d));
  const D60 = { ...D, checked: { list: '2026-12-26', ban: '2026-12-26', notices: '2026-12-26' } };
  assert.equal(on('2027-02-24T12:00:00Z'), true);
  assert.equal(on('2027-02-26T12:00:00Z'), false);
  assert.equal(isFresh({ ...D60, checked: { ...D60.checked, ban: '2026-10-01' } }, new Date('2026-12-27')), false);
  assert.equal(isFresh({ ...D60, checked: { list: '2026-12-26' } }, new Date('2026-12-27')), false);
});
```

- [ ] **Step 2: Run.** Expected: fails, module not found.
- [ ] **Step 3: Implement both functions.** Count whole UTC days, so 60 days old still shows and 61 doesn't.
- [ ] **Step 4: Run.** Expected: pass. **Commit.**

### Task 3: The page

**Files:** create `public/guide/other-embassies.html`, `public/css/other-embassies.css`, `test/pages/embassy-finder.spec.mjs`; extend `public/js/embassy-finder.js`; modify `public/js/section-nav.js`, `public/guide.html`, `public/sitemap.xml`, `public/privacy.html`, `test/stage-pages.test.js`, `test/fixtures/stage-ids.json`, `test/pages/pages.spec.mjs`.

**Interfaces:** consumes `answer` and `isFresh`. Element ids: `finder` (starts `hidden`), `finder-form`, `f-live`, `f-nat`, `f-flag`, `f-out`, `f-checked`, `print-worksheet`.

- [ ] **Step 1: Write the failing browser tests.** Use the `site` fixture and request blocking from `pages.spec.mjs`, with the clock fixed at `2026-12-27T12:00:00Z`.

| Test | Asserts |
|---|---|
| Gives an answer | Zambia and Ukraine show "Johannesburg, South Africa" then "Kyiv, Ukraine", each linked to its page under `Supplements_by_Post/` |
| London | United Kingdom links to `/guide` |
| Embassy notices | Yemen shows Riyadh's line and link; Belgium with Republic of the Congo shows Kinshasa's |
| Travel ban | United Kingdom with Nigeria shows "This nationality is affected by the travel ban" above the embassy, with the proclamation link |
| Every answer | Ends with the embassy website, uneven restart, holiday and `#nationality` lines |
| Nothing chosen | "Choose where they live first." |
| Menu changed | After an answer, changing either menu empties `f-flag` and `f-out` |
| Keyboard | Tab, arrow keys and Enter reach an answer |
| Out of date | At `2027-03-05` the finder is hidden, no contents link points to `#find`, and `#ask` is visible |
| Data blocked | With `embassy-data.js` blocked, the finder is hidden, there is no page error, and `#ask` is visible |
| Nothing kept | After an answer, the address and local storage are unchanged and no request was made |
| Print | After an answer, `page.pdf()` gives one page, and in print media `#finder` is hidden and the worksheet is visible |

- [ ] **Step 2: Run** `npx playwright test embassy-finder`. Expected: all fail, page not found.
- [ ] **Step 3: Build the page.** Copy the `<head>`, wrapper and closing scripts of `public/guide/domicile.html`, with the title "Not interviewing in London? | American Visa Guide". Take the body from `mockup-page.html`, without its mock bar and inline styles. Add dates under the H1, a pager, Sources and Page history as the style guide sets out. Load `embassy-data.js`, then `embassy-finder.js`, at the end of `<body>`.
- [ ] **Step 4: Check every claim and link on the page against its source,** and list each official source on the page. Remove anything not confirmed. Only then set "Last reviewed".
- [ ] **Step 5: Add the page behavior** from `mockup-finder.js` to `embassy-finder.js`, using `answer()`. Four changes: clear the result when a menu changes; fill `f-checked` with the oldest of the three check dates; stay hidden when the data is missing or `isFresh` is false; use a click listener for the print button. Build the page with text nodes, never `innerHTML`.
- [ ] **Step 6: Keep hidden sections out of "On this page".** In `pageContents()` in `section-nav.js`, skip any element inside `[hidden]`.
- [ ] **Step 7: Register the page.** In `section-nav.js`, add it to the guide's "Related" group as "Not interviewing in London?" and give it the related tools `/tools/relationship-evidence`, `/tools/worksheet-ds260` and `/tools/worksheet-i864`. Add it to "Topics across stages" on `/guide`, the sitemap, the privacy policy's no-tracking list, the `PAGES` list in `stage-pages.test.js` with its ids fixture, and `PAGES` in `pages.spec.mjs`. Bump `section-nav.js?v=` on every page. Add a history entry to `/guide` and the privacy policy.
- [ ] **Step 8: Run** `npm test`, `npm run lint` and `npm run test:pages`. Expected: all pass, or only failures already on `origin/main`, named in the report. Look at the page at phone and desktop width. **Commit.**

### Task 4: The monthly check

**Files:** create `scripts/finder/read-list.js`, `scripts/finder/compare-list.mjs`, `data/embassy-list.json`, `docs/embassy-finder.md`, `test/embassy-list.test.js`; modify `scripts/links/summary.mjs`, `test/link-check.test.js`, `package.json`.

**Interfaces:** `read-list.js` (from the research folder) prints `{ cols, links }` from a PDF, using macOS's own PDF reader. `compare-list.mjs` exports:

- `entries(cols: string[]) → string[]`: distinct, normalized text up to each `(ABC)` code.
- `pages(links: string[]) → string[]`: distinct ends of the instruction addresses.
- `compare(last, next) → { added, removed, pagesAdded, pagesRemoved }`, for `{ entries, pages }` objects.
- `assertWhole(last, next) → void`: throws when `next` has under 90% of the last entries or pages.

`summary.mjs` exports `finderReminder(checked, now: Date) → string`, empty at 30 days or less.

Read the PDF one column at a time, split at 184 points. Read straight across, the text of the two columns mixes together. On the copy saved on 26 December 2026 this gives 238 entries and 114 pages.

- [ ] **Step 1: Write the failing tests**

```js
const last = JSON.parse(fs.readFileSync('data/embassy-list.json', 'utf8'));
const cols = ['Afghanistan - See Pakistan -\nIslamabad (ISL)\nAngola - Luanda (LUA)'];
test('line breaks and accents make no difference', () =>
  assert.deepEqual(entries(['Côte d’Ivoire -\nAbidjan (ABJ)']), entries(['Cote d\'Ivoire - Abidjan (ABJ)'])));
test('finds a moved, an added and a removed country', () => {
  const was = { entries: entries(cols), pages: [] };
  const now = { entries: entries(['Afghanistan - See India - New Delhi (NWD)\nBelize - Belmopan (BLZ)']), pages: [] };
  const d = compare(was, now);
  assert.equal(d.added.length, 2);
  assert.equal(d.removed.length, 2);
  assert.deepEqual(compare(was, was), { added: [], removed: [], pagesAdded: [], pagesRemoved: [] });
});
test('refuses a broken page', () => {
  assert.throws(() => assertWhole(last, { entries: last.entries.slice(0, 100), pages: last.pages }));
  assert.throws(() => assertWhole(last, { entries: last.entries, pages: [] }));
});
test('the site data uses the same pages as the last list compared', () =>
  assert.deepEqual(Object.values(D.posts).map((p) => p.page).sort(), [...last.pages].sort()));
```

  In `link-check.test.js`: `finderReminder` is empty at 30 days, and at 31 days names `docs/embassy-finder.md` and the oldest date.

- [ ] **Step 2: Run.** Expected: fails, module not found.
- [ ] **Step 3: Implement.** Add `"finder:compare": "node scripts/finder/compare-list.mjs"`. With a PDF path it prints what was added, removed and which pages changed, and writes nothing. With `--accept 2027-01-26` it also replaces `data/embassy-list.json`. It never edits the site's data file: a person does that, from the printed changes. Pass the path as an argument, never through a shell string.
- [ ] **Step 4: Check it on the real file.** Expected: no changes against the saved list, 238 entries, 114 pages.
- [ ] **Step 5: Print the reminder** at the top of the weekly link summary.
- [ ] **Step 6: Write `docs/embassy-finder.md`** as this monthly list:
  1. Open the [official list](https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/list-of-posts.html) in a browser and save it as a PDF, the same way each time.
  2. Run the comparison, and fix the data file for each change.
  3. Open the State Department's [travel ban page](https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html) and confirm the 39 countries.
  4. Open each embassy's newest alert and read "Operational Status". Update or remove its warning, and look for embassies that need one.
  5. Open the Jerusalem immigrant visa page.
  6. Change the three check dates, bump `?v=`, add a page history line and open a PR.
- [ ] **Step 7: Run** `npm test`. Expected: pass. **Commit.**

### Task 5: Review and hand over

- [ ] **Step 1: Read the whole diff against the design.** Search it for em dashes, full names and member details, and check each use of "routine".
- [ ] **Step 2: Apply what Erin has supplied** from "Needed from Erin".
- [ ] **Step 3: Run** `npm test`, `npm run lint` and `npm run test:pages` once more, and record the results.
- [ ] **Step 4: Show Erin** the page at both widths and the printed worksheet, and ask before pushing or opening a PR.
- [ ] **Step 5: After a merge,** wait 15 seconds, then check the live page's title and one finder answer.

## Not in this plan

- The pilot of five embassy pages. It is research, and doesn't hold this up.
- "London only" and "Check your post" labels on other pages, and a line on the homepage. Those are separate ideas in the brief.
- Jersey, Guernsey, the Isle of Man and Western Sahara. They stay under "Not on this list".

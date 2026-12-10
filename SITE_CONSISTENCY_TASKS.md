# Site consistency task log: bringing every section to the hub style

**Date:** 8 December 2026
**Baseline:** branch `ccr-7ba6b806-u29nit` (PR #314), after #312 (hub layout) and the `/guide` rebuild.
**Standard:** `EDITORIAL_STANDARDS_REVIEW.md` (H1 to H13), `GUIDE_HUB_REVIEW.md` (G1 to G6), and the patterns #312 and #314 set up on the guide pages:

| Pattern | What it means on a page |
|---|---|
| Right rail | `body.has-snav.has-srail`: text on the left; "On this page" and "Related tools" on the right; section list in the "In this section" fold-out |
| Article components | `<main class="main guide-article">`, breadcrumb, `article-header` with H1 and `page-dates` |
| Open sections | Real H2/H3 headings; no closed accordions, no Expand all / Collapse all |
| Fewer boxes | Information and good-news callouts as a left rule; only warnings and alerts boxed |
| Dates | "Last reviewed" and "Last updated" on every content page |
| One notice | At most one notice above the H1 |
| Sentence case | One case for every heading and label |
| Hubs outline | A section's landing page lists its pages; it does not repeat figures kept elsewhere |

**Method:** a script over `<main>` on all 101 HTML pages in `public/` (layout classes, dates, headings, callouts, accordions, notices, inline styles, word counts); desktop renders of one page from each of six sections (interview, public charge, naturalization, tools, data, `/life`); a side-by-side of stage names on the homepage, `/guide`, the sidebar and each H1.

## Where each section stands

| Section | Pages | On `guide-article` | Right rail | Left sidebar | "Last reviewed" | Closed accordions | Inline styles |
|---|---|---|---|---|---|---|---|
| Guide | 22 | 22 | 22 | — | 22 | 0 | 1 |
| Interview | 12 | 11 | 0 | fold-out only, no `has-snav` | 6 | 0 | 3 |
| Naturalization | 14 | 13 | 0 | 14 | 13 | 0 | 11 |
| Public charge | 9 | 1 | 0 | fold-out only, no `has-snav` | 0 (8 show "Last updated" only) | 0 | 73 |
| Tools | 22 | 10 | 0 | 21 | 0 | 0 | 141 |
| Data | 11 | 2 | 0 | 11 | 1 | 0 | 71 |
| `/life` | 1 | 0 | 0 | none | 0 | 30, plus 5 Expand all | 273 |
| About, privacy, glossary, news, search, home | 10 | 4 | 0 | none | 0 | 0 | 8 |

Only the guide section matches the hub style today. The other sections show four page layouts between them.

## Task log

Status key: `todo`, `decide` (needs Erin's call first), `done`. Size: S (under an hour), M (a session), L (several sessions).

### Phase 1: decisions

Erin accepted every recommendation on 8 December 2026. `test/style-decisions.test.js` holds D2 to D5.

- **D1, decided:** interview, public charge and naturalization take the right rail; tools and data keep the left sidebar. T3, T4 and T5 carry it out.
- **D2, done:** one name per stage, in sentence case, in the sidebar, homepage, `/guide`, each H1, breadcrumbs, prev/next links, the `/tools` groups and the public charge and domicile tables: "National Visa Center (NVC)", "Interview letter (IL) received", "Medical exam", "Embassy interview". Breadcrumbs and labels may still shorten Stage 2 to "NVC".
- **D3, done:** the London notice mounts once on Stages 3 to 7 (`waiting`, `interview-letter`, `medical`, `interview`, `after-interview`) and `/interview`. Removed from 7 interview and tool pages, `/news`, and the second mount on `/guide/medical`; `live-notice.js` no longer loads on pages without a mount.
- **D4, done:** `nav.js` loads the survey on `/` and `/news` only.
- **D5, done:** all 31 em dashes in page text are gone (the "Tools for this stage" lists now read "link: description"). The two left in `/data/tracker-vs-uscis` are empty-cell placeholders in a table script.


| ID | Status | Task | Evidence | Size |
|---|---|---|---|---|
| D1 | decided | Which sections take the right rail. Recommendation: interview, public charge and naturalization (articles read top to bottom, like stage pages). Tools and data keep the left sidebar, because readers switch between sibling tools and datasets. | 35 article pages use the left sidebar or no sidebar; the guide uses the rail | S |
| D2 | done | One name per stage across the homepage, `/guide`, the sidebar and the H1. Mismatches: sidebar "5: Medical" and "6: Interview" against "Medical exam" and "Embassy interview" everywhere else; "Interview Letter (IL) received" on four surfaces against "Interview letter (IL) received" on `/guide` (introduced in #314). Recommendation: sentence case, full names, sidebar included. | `public/js/section-nav.js` lines 52 to 58 (lines 228 and 280 already use "Stage 6: Embassy interview"); `public/index.html`; `public/guide.html` | S |
| D3 | done | Where the London live notice appears. It now mounts on 10 pages: `/interview`, 6 interview child pages, `/tools/checklist-interview`, `/guide/interview`, and `/guide/medical` twice (the `medical` and `doc-check` mounts render the same line). Recommendation: the stage pages where London status changes what you do (3 to 7) and `/interview`, once per page. | `grep '<div data-live-notice'` | S |
| D4 | done | Survey banner on every page until 1 January 2027, or `/` and `/news` only (H1). | `public/js/nav.js` line 353 | S |
| D5 | done | Em dashes. No repo file bans them; your own writing rules do. If they apply to the site, add the rule to the style guide (T1) and clear them: 31 in the main text of 9 guide pages, most on `/guide/interview` (8). | Audit count | S |

### Phase 2: foundations

| ID | Status | Task | Evidence | Size |
|---|---|---|---|---|
| T1 | done | `docs/style-guide.md`: reader, page layout (D1), headings and stage names (D2), text (bold, paragraph length, directional words, em dashes: D5), callouts and folded sections, notices (D3, D4), dates and review cadence, sources, and a pre-publish check. Each rule names its source (H1 to H13, G1 to G6) and says whether `npm test` holds it. The review cadence keeps the editorial policy's triggers and adds the 60-day backstop T15 uses. `docs/site-labels.md` links to it. | No written standard beyond labels | S |
| T2 | done | `test/style-rules.test.js`: (a) every content page shows "Last reviewed" with a `<time>`; (b) no heading skips a level; (e) no `sub-acc-trigger` or "Expand all" outside tools; plus one `<main>` and one H1 per page. Each rule lists the pages that break it today (58, 7 and 1); a listed page fails once fixed, so the lists only shrink as T14, T16 and T8 land. (c) and (d) were already covered: `style-decisions.test.js` (D3) and `section-nav.test.js` (rail). | Today only the guide section is tested | M |

### Phase 3: layout migrations

| ID | Status | Task | Pages | Size |
|---|---|---|---|---|
| T3 | done | Interview section to the right rail. All 12 pages carry `has-snav has-srail`, so nothing shifts on load; a new rule in `section-nav.css` places a `<main>` that sits straight in `<body>`, which public charge and naturalization will reuse. `RELATED_TOOLS` already covered every page. `/interview` shows the London notice under its header, as stage pages do. `/interview/questions` stays on `design-system.css` (moving it to `guide-article` would restyle its flashcard controls) but lines up with the rail, takes a sentence-case H1, and its note becomes a left rule. `section-nav.test.js` now requires the rail on every interview page. | 12 | M |
| T4 | done | Public charge to article components and the right rail. The 8 pages outside `guide-article` now load `article-base.css` and `guide-article.css` in place of `design-system.css` and their own `<style>` blocks (about 100 lines each). They use `article-header`, `callout-info`, `callout-good` and `callout-alert`, `table-card` and `article-table`, `figure-centred`, and the guide's previous/next links. The statement builder, already on `guide-article`, joins the rail. All 9 pages carry `has-snav has-srail`, and the 73 inline styles are gone. A new `public-charge.css` holds what only these pages use: the templates and copy buttons, the builder call to action, folded sections, and tables that restack on phones. On phones the evidence pack shows one line per file ("P01 · Petitioner") with the evidence under it: 3,934px tall on an iPhone 13, against 9,393px on main. On the overview, the topic list uses the shared `stage-pages` list, "On this page" becomes the `toc` the rail reads, and "What changed" moves into the date line and points at `#page-history`, as on interview pages; old `#changes` links still open it. The "Part of public charge" line under each child page's H1 is gone, because the breadcrumb says the same. The three `h4` subheadings are now `h3`. Checked: text and IDs match main apart from those lines; the template copy button, `#template` and `#asked` deep links and the builder's toggles work; no overlap, clipping or sideways scroll at 1366px, 1680px or phone. Left open: six child pages (evidence, questions, sponsors, template, refused, sources) have no H2, so the rail's "On this page" is empty there and sponsors still jumps from H1 to H3. Giving them section headings belongs with T10, T16 and T19. | 9 | L |
| T5 | done | Naturalization to the right rail. All 14 pages carry `has-snav has-srail`; the step list moved into the "In this section" fold-out, as on stage pages. `RELATED_TOOLS` already covered every page. `/naturalization/english-test` stays on `design-system.css`: it already shows a last-updated date, so moving it to `guide-article` would change nothing a reader sees. Its centred containers now give way to the rail column, and its H1 reads "Naturalization English test". The rail test in `test/section-nav.test.js` now covers naturalization. Found while checking: `/naturalization/good-moral-character` scrolls sideways on phones because the closed nav menu sits off-canvas; main has the same fault, so it is logged here, not fixed. | 14 | M |
| T6 | done | Data pages keep the `dsx-hero` header by decision (option b in `docs/t6-data-pages.md`): it already shows the breadcrumb, H1 and dates like `guide-article`, with the left sidebar. The 57 inline styles and three page `<style>` blocks moved to `data-section.css`; the skip link uses the shared class. No visible change. | 11 | M |
| T7 | done | Tool pages keep their header markup by decision (R2 in `docs/t7-tool-pages.md`). The five interview tools use the left sidebar (D1). Inline styles moved to `tool-utils.css` (#379); the 23 page `<style>` blocks moved to stylesheets (`checklists.css`, `relationship-evidence-examples.css` and one file per single-use page). No visible change. | 22 | L |
| T8 | done | `/life` split into an overview and seven pages with the rail (`docs/t8-life-split.md`): first 30 days, first year, tax, keeping your green card, visiting the UK, citizenship, and Find your people with the community data. Accordions open, styles in `life.css`, 42 old anchors redirected. Text moved unchanged. | 8 | L |
| T9 | done | The 11 open accordion wrappers on `/guide/crba` (6), `/guide/nvc` (4) and `/guide/us-entry` (1) are now `<section class="sub-sec">` with their H3, keeping each section id (`#crba_0`, `#nvc_rfe`, `#other-entry` and the rest). The inner `-body` ids went with the wrappers; nothing linked to them, and `test/fixtures/stage-ids.json` drops them. `section-nav.js` lists these sections in the rail as it listed the accordions, so the rail and page height match `main` on all three pages. Only `/life` keeps accordion markup (T8); the `.sub-acc-item.sub-sec` rules in `guide-article.css` can go when T8 lands. | 3 | S |
| T10 | done | Reviewed all 50 `<details>` blocks (`docs/t10-details-review.md`). Opened 12 that held rules: the domicile note on 5 guide stage pages, and 7 public charge sections (dependents, self-employed, four sponsor sections, the written questionnaire), which keep their ids. Kept 38 folded: source lists, page history, templates, two worked examples, chart tables and two method notes. Test (f) in `test/style-rules.test.js` holds folds to those kinds. | 9 pages | M |

### Phase 4: hubs

| ID | Status | Task | Evidence | Size |
|---|---|---|---|---|
| T11 | done | Hubs against the `/guide` pattern, audited in `docs/t11-hub-review.md`. `/interview` closed in #351. `/data` lists `/data/how-long`; `/tools` cards are one sentence each; `/naturalization` drops the UK-born figures and moves the fee details to `/naturalization/file-n400#fee`. | `/guide` done in #314 | M |
| T12 | done | The interview-letter status stays on `/data`, where `public/js/data-status.js` builds it from the snapshot. The homepage Stage 3 line keeps "DQ to letter averaged 77 days" and links to it (`/data#data-status`) in place of its own hand-written sentence. | `public/data.html`, `public/index.html` | S |
| T13 | done | `/public-charge` kept as an article hub (option a in `docs/t11-hub-review.md`): its factors, risks, benefits and submission sections appear on no other page. The "Then do these four things" list is gone. Revisit a split with T8. | Audit | S |

### Phase 5: dates and review

| ID | Status | Task | Pages | Size |
|---|---|---|---|---|
| T14 | done | Add "Last reviewed" to every content page that lacks it: tools (22), data (11), public charge (9, which show "Last updated" only), interview tools (6: green sheet, history worksheet, dates, day sheet, questions, templates), `/life`, `/glossary`, `/news`, `/about`, `/about/corrections`, `/about/funding`, `/privacy`, `/naturalization/english-test`, `/about/editorial-policy`, and `/data/methodology` (its review date is a sentence at the foot of the page, not the dated line under the H1). The full list is `NO_REVIEW_DATE_YET` in `test/style-rules.test.js`. | 58 | M |
| T15 | done | Nine pages checked and signed off 8 December 2026: `docs/t15-source-check.md`. Fixed 2 factual errors on the CRBA page (the unmarried mother rule, a child already in the US), a citation typo and 9 smaller points; 6 entries in the corrections log. `/guide/delayed-i130/mandamus` and `/guide/after-interview/221g` (formerly `/interview/221g`) checked and signed off 9 December 2026 (second pass in the same file; the federal filing fee is now $411). Re-review pages last reviewed over 60 days ago: `/guide/after-interview`, `/guide/before-you-leave`, `/guide/crba`, `/guide/delayed-i130`, `/guide/us-entry` (27 September); `/naturalization/checklist`, `/naturalization/when-can-i-apply` (27 September); `/interview/221g/administrative-processing` (1 October); `/interview/reinterview` (2 October); `/guide/delayed-i130/mandamus` (16 October); `/interview/221g` (22 October). | 11 | M |

### Phase 6: headings and copy

| ID | Status | Task | Pages | Size |
|---|---|---|---|---|
| T16 | done | No page skips a heading level; `HEADING_SKIPS_YET` in `test/style-rules.test.js` is empty. The six tool checklists put section headings at H3 under the H1: they are now H2, and their sub-headings H3. The page `<style>` rules follow the tags, so spacing is unchanged; the headings take the site's H2 type (24px to 30px on desktop), as section headings do elsewhere. `checklist.js` copies H2 section headings, so "Copy for Google Docs" gives the same text on all five checklists. `/public-charge/sponsors` puts an H2 inside each of its four "In detail" summaries, which also gives its rail four entries. (`/public-charge/children-and-parents` was fixed in T4.) | 7 | S |
| T17 | done | Sentence case for the 9 tool H1s and 27 section headings: `/tools/worksheet-ds260` (6), `/tools/worksheet-i864` (8; "Part 1, About the Sponsor" also takes the colon the other parts use), `/tools/checklist-binder`, `/tools/master-checklist`, `/tools/checklist-nvc`, `/privacy` (H1 and 9 headings), and "USCIS immigrant fee" on `/guide/after-interview`. Each tool keeps one name everywhere: the H1, `<title>`, the sidebar and rail labels in `section-nav.js` (including "Master checklist", "Interview binder layout", "I-864 household decision tree", "Interview question bank" and "Relationship evidence template"), `/tools` and in-text links. The footer and `docs/site-labels.md` say "Privacy policy". `/about/corrections` keeps the old names inside its dated entries. Kept as proper nouns: GP Summary Care Record, Certificate of Naturalization, Documentarily Qualified, Direct Consular Filing, Requests for Evidence, the Technology Alert List, Affidavit of Support. `/interview/questions` and `/naturalization/english-test` were fixed in T3 and T5. | 14 pages, about 35 headings | S |
| T18 | done | "On this page" box under the intro on 14 long pages that lack the rail: `/data/escalations`, `/tools/checklist-i130`, `/tools/worksheet-i864`, `/tools/relationship-evidence`, its nine examples, and `/privacy`. Tools and data keep the left sidebar (D1). `/tools/i864-household` (a question flow with one H2) and `/about/corrections` (a dated log with two H2s) checked and left without a list. See `docs/t18-on-this-page.md`. | 14 | S |
| T19 | done | A browser scan found 33 bold labels on their own line acting as headings (the other 1,127 bold starts are list-item labels, field labels, notes and bold first sentences). 25 are now H2 or H3 headings with ids on 8 pages; one sentence lost its bold; two group labels inside the folded source list on `/public-charge/sources` stay. Test (g) in `test/style-rules.test.js` keeps them out. The 135 bold first sentences on 57 pages move to T20. See `docs/t19-bold-leadins.md`. | 9 | L |
| T20 | done | All nine batches done 10 December 2026. Test (h) now holds on every content page with no pending list; see `docs/t20-copy-pass.md`. Copy pass, page by page as each is next reviewed: 297 paragraphs over 60 words; 133 uses of "below" or "above"; 14 "This page covers/explains" openers; 15 "Please" or "Note:"; 135 bold first sentences on 57 pages, one bold warning per section at most (from T19). Heaviest: `/tools/relationship-evidence` (13 long paragraphs), `/interview/221g` (11), `/guide/us-entry` (10), `/public-charge/template` and `/tools/i864-household` (10 directional words each). | site-wide | L |
| T21 | done | Removed the 12 "↑ Back to top" text links on 11 guide stage pages (two on `/guide/delayed-i130`). Every one of those pages keeps the floating back-to-top button, and the rail stays in view on desktop. Text and ids are otherwise unchanged. The unused `.section-top-link` rule in `stage.css` can go with the next `stage.css` change, to avoid a version bump on 20 pages for dead CSS alone. | 11 | S |

## Order of work

1. D1 to D5 (decisions).
2. T1 and T2, so every later change has a rule and a test.
3. T9, T16, T17, T21 (small, independent).
4. T3, T5, then T4 (layout, one section per PR).
5. T14 and T15 (dates), then T11 to T13 (hubs).
6. T6, T7, T8 (largest).
7. T18 to T20 as each page comes up for review.

## Sources

- `EDITORIAL_STANDARDS_REVIEW.md` (H1 to H13).
- W3C WAI, [Headings tutorial](https://www.w3.org/WAI/tutorials/page-structure/headings/).
- GOV.UK, [Style guide A to Z](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style) ("Headings"; "Bold").
- Nielsen, J., [10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (4: consistency and standards).

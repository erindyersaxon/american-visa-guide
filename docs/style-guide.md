# Style guide

The rules every page on americanvisaguide.com follows. Use it when you write a page, edit one, or ask an agent to. Section names and link labels live in [site-labels.md](site-labels.md). The voice behind these rules, with examples and the playful lines in use, lives in [brand-voice.md](brand-voice.md). The public promises about sources, dates and corrections live on [/about/editorial-policy](../public/about/editorial-policy.html); this guide does not change them.

Sources for the rules: `EDITORIAL_STANDARDS_REVIEW.md` (H1 to H13), `GUIDE_HUB_REVIEW.md` (G1 to G6) and the decisions D1 to D5 in `SITE_CONSISTENCY_TASKS.md`. A rule marked **(test)** fails `npm test` when a page breaks it.

## 1. Who you write for

One reader, on a phone, with one question about one stage of their own case. They often arrive from a Reddit or Facebook link, mid-page. Most are in a UK case through US Embassy London. Write for each of these readers too:

- the US citizen or green card holder who files the petition, not only the relative who moves;
- other family categories, such as parents, children and CRBA cases;
- people who have already arrived, on the Life in the USA and Naturalization pages.

Say who a page is for near the top when it isn't everyone.

### Voice

- **Erin speaks as "I" on every page.** Write "I checked this against the State Department page", not "we checked". The site has one author, and the byline says so.
- **Members are "members", never "we".** Member data and member reports belong to the people who sent them: "Members report…", "In member timelines…". Keep Erin's own experience and the members' data clearly apart.
- **Warm and candid.** Write like someone who has been through it and will tell you the truth. Name the stress where it is real (delays, a 221(g), a refusal), then say what to do.
- **Playful, never mocking.** A line of snark is welcome where it fits, at most one a section. Aim it at the process (waiting, forms, portals, fees) or at Erin herself, never at readers, members, officers or anyone's choices. Two checks: delete the joke and the sentence must still say everything the reader needs, and a literal reading must still be true. No jokes in headings, action lists, figures, legal statements, tool messages or templates, and none on refusal, 221(g), delay or public charge pages. No exclamation marks, emoji or puns (decided 21 December 2026).
- Address the reader as "you".
- Lead with the answer. No "This page covers…" or "This page explains…" openers (H11).
- Use "they" for a person whose pronouns you don't know.

## 2. Page layout

| Pattern | Rule | Where |
|---|---|---|
| Right rail | `<body class="has-snav has-srail">`. Text sits on the left; "On this page" and "Related tools" on the right; the section's pages in the "In this section" fold-out. **(test)** | Guide, interview, public charge, naturalization (D1) |
| Left sidebar | `<body class="has-snav">`. Readers switch between sibling pages, so the list stays in view. | Tools, data (D1) |
| Article components | `<main class="… guide-article">`, a breadcrumb, then `<header class="article-header">` holding the H1 and the `page-dates` line. Load `guide-article.css` before `readability.css`. | Every article page |
| Related tools | Add the page to `RELATED_TOOLS` in `public/js/section-nav.js`. | Every rail page |
| Tables on a phone | Below 600px wide, `stage.css` shows each row as a block, every cell under its column name. Give each body cell `data-label="<column heading>"`; leave it off a row's first cell when that cell is the row's title, which then reads bold. A short table that fits a phone takes `class="wrap-table"` and stays a table, as does a `fee-table`, which has two columns only. Never a sideways scroll box. **(test)** | Every page that loads `stage.css` |
| Action list | One list of what to do per stage page, at the foot of the page text (before the Notes or Sources). Near the top, straight after the header, one line counts the tasks and links to it: `<p class="action-jump"><a href="#action-list-title">Your action list</a>: 10 tasks, 5 for the petitioner, 4 for the beneficiary and 1 for either of you.</p>`. Inside the section, one H3 and `<ol class="article-actions">` per role, in this order: Petitioner, Beneficiary, Either of you (CRBA: US citizen parent, Either parent, Other parent). Each item starts with its role tag, then any Domicile or Public charge tag, then the text. Then `<div class="stage-verify">` with an H3 "Before you move on" (`id="before-you-move-on-title"`) and the checks that show the stage is done. A check that only confirms an action is cut. Each action says what to do in about 20 words, plus a link to the section that explains why; a page averages 25 words an item at most. The workbook reads every `<ol>` in the section. **(test)** | Guide stage pages |
| On this page | The rail builds it from the page's H2s, or from a `div.toc` if the page has one. Below 1,100px wide, where the rail is hidden, `section-nav.js` puts the same list in a box after the action-list line or the header, with a "Contents" button that returns to it. On the pages listed in `scripts/fill-contents.mjs` the box is written into the HTML, so the text doesn't move as the page opens: after changing a heading there, run `npm run build:contents`. **(test)** A left-sidebar page gets the box once it passes 1,000 words (lowered from H3's 1,500 on 20 December 2026, so checklists with 5 to 7 sections get one). A list of more than 8 entries starts folded. A page with fewer than 3 H2s lists its H3s too (outside the action list and notes); with fewer than 2 entries in all it gets no box. Give a long page H2s that name its parts. | Every page |

Put styles in a stylesheet, never in a `style` attribute. When only one section uses a component, it goes in that section's stylesheet (`public-charge.css` is the model). Every change to a file in `/css` or `/js` needs a new `?v=` on every page that loads it, so browsers fetch the new copy at once. Browsers keep these files for five minutes, set in `vercel.json`. Keep that short: during a deploy a new page can load for a few seconds with the old file, and a long limit leaves that reader stuck with it.

### Sizes and gaps: the Calm style

Erin chose the Calm style on 22 December 2026, and every page uses it since 23 December 2026. `calm.css` loads last on each page. The sizes are the `--main-*` values in `tokens.css`; `calm.css` applies them to the main area, so the header and footer keep their own. Tools pages carry `calm-tools` on `<body>` and load `calm.css` with `media="screen"`, so a checklist or worksheet prints as it did before. On the data pages, `av-charts.js` redraws wide charts for paper and the print rules in `av-charts.css` and `data-section.css` fit charts and tables to the page; `test/pages/print.spec.mjs` checks it. The homepage (`home.css`) opens with the reader's own situation, then popular pages and the nine stages.

| Use | Phone | From 800px | Weight |
|---|---|---|---|
| H1 | 30px | 44px | 700 |
| H2, large figures | 25px | 32px | 700 |
| H3, callout titles | 20px | 23px | 700 |
| Lead paragraph | 20px | 23px | 400 |
| Body, lists, tables, steps | 18px | 19px | 400 |
| Dates, captions, notes, labels, menus | 16px | 16px | 400 |

- Use gaps of 8, 12, 20, 24, 40 or 64px only. **(test)**
- Set sizes and gaps in `public/css/calm.css`, never on a page. Chart lettering and footnote numbers are the exceptions. **(test)**
- A page on Calm has `calm` in its body class and loads `calm.css` last. **(test)**
- A heading inside a small panel, such as "Tools for this stage", uses the H3 size with no gap above it.
- Never put two warnings back to back. **(test)** Keep the one that can cost the reader most as a warning, and make the other `callout-info`. If both only describe something, make both `callout-info`.

## 3. Headings

- **Sentence case** for every heading, label, button and link text: "Interview letter (IL) received", not "Interview Letter (IL) Received". Proper nouns keep their capitals (H12; GOV.UK style guide, "Headings").
- **One H1** per page.
- **No skipped levels.** An H3 sits under an H2, an H4 under an H3 (H5; W3C WAI Headings tutorial). **(test)**
- **Descriptive headings, no FAQ sections.** Write the question's answer as the heading.
- **Five H3s per H2 at most.** A section that outgrows five H3s, or about 1,200 words, becomes its own page with a breadcrumb, a previous/next pager and a redirect for the old anchor (`public-charge-anchors.js` is the template) (H2).

### Stage names (D2)

Use these in the sidebar, homepage, `/guide`, each H1, breadcrumbs, pagers and tables:

1. USCIS / I-130
2. National Visa Center (NVC); breadcrumbs and short labels may say "NVC"
3. Waiting for the interview letter
4. Interview letter (IL) received
5. Medical exam
6. Embassy interview
7. After the interview
8. Before you leave the UK
9. US entry

Check the live list in `SECTIONS` in `public/js/section-nav.js` before you add a stage name anywhere; `test/style-decisions.test.js` holds it.

## 4. Text

- **Paragraphs:** 60 words at most. A sentence that lists three or more items becomes a list (H8).
- **Bold:** for one critical warning per section, and for the "You are here / What happens" summary labels. Stage pages have no "Do this first": the Action list is the place for what to do. A bold label that introduces a block of text is a heading: make it an H3 with an id (H4; GOV.UK style guide, "Bold").
- **No "below" or "above".** The layout changes between phone and desktop, and folded sections hide text. Link to the anchor instead (H10).
- **"Please" and "Note:"** once per page at most, for something critical and easy to miss (H13).
- **No em dashes** in page text (D5). **(test)** Use a full stop, a colon or a semicolon. Lists of links read "link: description".
- **Lists:** order by sequence or by risk, never alphabetically by default.
- **Dates:** "7 December 2026": day, month, year.
- **Spelling:** American ("color", "organization", "license"). Write "US", not "U.S.", except inside an official name or title quoted word for word, such as a form title or a source's headline. "Driving licence" stays, as the UK document's official name. **(test)**
- **Medians:** member figures are medians. Never call them averages. **(test)**
- **Track My Visa:** every mention in body copy and news notes links to trackmyvisa.com. **(test)**
- **News notes:** start with what the news means for the reader and link to the guide page that says what to do. Put the details in labeled points. Keep the references a reader needs to look it up: case and cable numbers, court filing numbers (ECF) and links. Decided 26 December 2026. The 60-word limit holds for each note. **(test)**
- **Links to a news story:** use its month page, `/news/2026-12#<id>`, because `/news` keeps only the ten newest. Stories from before August 2026 are on `/news/earlier`. Inside news notes, write `/news#<id>`; the build turns it into the right address. **(test)**
- **London only:** a step, address or report that holds only for cases at the US Embassy London starts with `<span class="london-only">London only</span>`. A page that uses the label explains it once, in `<p class="london-key">` at the end of the article header. A heading that starts "London:" covers its section and needs no label. Use the words, never a flag: a flag reads as nationality, while the label is about where the case is processed, and Windows shows flag emoji as letters (decided 21 December 2026).

## 5. Callouts and folded sections

| Kind | Class | Looks like | Use for |
|---|---|---|---|
| Information | `callout callout-info` | Text with a blue rule on the left | Context the reader should know |
| Good news, or what to do | `callout callout-good` | Text with a green rule on the left | A next step or a reassurance |
| Warning | `callout callout-warn` | Amber panel | A risk to the case that the reader can avoid |
| Alert | `callout callout-alert` | Red panel | A change or rule that refuses cases now |

- **On a page in the Calm style** no callout has a panel. Information and good news read as normal text under their title, a warning has a 6px amber rule on the left, and an alert has a red one.
- On those pages the title is a heading one level under the heading it follows: `<h3 class="callout-title">` in an H2 section, `<h4 class="callout-title">` in an H3 section. A callout before the first H2 keeps `<span class="callout-title">`, so no level is skipped.
- On other pages, start each callout with `<span class="callout-title">`. On every page: title 55 characters at most, body 300 (H1).
- Information and good news stay unboxed; only warnings and alerts get a panel (fewer boxes).
- **Open sections:** no closed accordions and no "Expand all". Fold content in a `<details>` only for source lists, worked examples, templates and page history. A rule the reader must see stays open (page length rule). **(test)**

## 6. Notices

- One notice above the H1 at most, the cookie dialog included (H1).
- No London live notice. It showed on Stages 3 to 7 until 20 December 2026; London news lives in the weekly roundups on `/news` (D3). **(test)**
- No survey banner. The reader survey closed on 26 December 2026 (D4). **(test)**

## 7. Dates and review

Every content page shows its dates straight after the H1, in the `article-header`:

```html
<p class="page-dates">Last reviewed <time datetime="2026-12-07">7 December 2026</time> <span aria-hidden="true">·</span> Last updated <time datetime="2026-12-07">7 December 2026</time> <span aria-hidden="true">·</span> <a href="#page-history">What changed</a></p>
```

- **Last reviewed:** the date the page was last checked against its sources. Change it only when every source behind a claim was read. In the Friday review, Claude does the comparing and Erin approves the result (`docs/friday-email.md`, "Page checks").
- **Last updated:** the date the content last changed. A wording change moves it; a fix to a wrong fact also goes in the corrections log.
- **What changed:** optional. If present, it points at `id="page-history"`. **(test)**
- **Page history:** every page that gets reviewed has one. It is one closed `<details class="page-history" id="page-history">` near the foot of the page, with the summary "Page history". Newest entry first, and one `<p>` for each dated entry. `nav.js` opens it when a reader follows "What changed". **(test)**
- **Problem link:** `nav.js` adds "Something wrong on this page?" under the page history. Its wording is in `PROBLEM_HTML` in that file. Pages don't hold it, and a page with no history and no previous and next links gets none. **(test)**
- Both dates use `<time datetime>`, and the reviewed date is on or before the updated date. **(test)**
- The line ends with `<span aria-hidden="true">·</span> General information, not legal advice`. Every page with a page-dates line carries it, so the disclaimer sits under the H1 and adds no notice above it. **(test)**

**When to review** (the editorial policy's triggers, plus a backstop):

- When a rule, form edition or fee changes; when news affects London cases; when a reader flags a problem.
- Any page whose "Last reviewed" is more than 60 days old goes on the review list (T15). The Friday review checks the 15 oldest pages each week, or 20 when that is needed to stay inside 60 days. `/about/up-to-date` makes this public and lists the ten pages next in line. Every deploy rebuilds it from the stored dates (`scripts/freshness/build.mjs`), so never edit its lists. A new content page needs a "Last reviewed" date, or the build stops. **(test)**

## 8. Sources

- Link every rule, form, fee and deadline to its official source, with a source badge naming its kind: Official, Organization, Press, Community or My analysis. **(test)**
- Where an official source and applicants' reports disagree, show both and say so.
- Guide pages put citations in a "Notes" section of numbered footnotes; article pages may use a "Sources" list.
- Type a fee once, in `data/facts.json`, and record NVC's dates once, with `npm run nvc:record`. Mark each one on the page. [shared-facts.md](shared-facts.md) says how. **(test)**

## 9. Before you publish

1. `npm test` passes, apart from known failures listed in the PR. GitHub also runs it on every pull request.
2. Render the page at 1366px and on a phone: no overlap with the rail, nothing clipped, no sideways scroll. `npm run test:pages` checks ten main pages for clipped text and sideways scroll, among other things (run `npx playwright install chromium` once first). GitHub also runs it on every pull request.
3. Every `?v=` is bumped for the files you changed.
4. Anchor ids are unchanged, or the old ones redirect.

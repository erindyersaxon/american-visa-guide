# Editorial and navigation review against general editorial standards

**Date:** 8 December 2026
**Scope:** all 93 pages under `public/`, measured against general editorial standards for content governance and plain-language web writing (GOV.UK, plainlanguage.gov, W3C WAI, Nielsen Norman Group).
**Method:** a script over the text inside `<main>` on every page (word counts, heading levels, bold, directional words, dates), plus a phone render of `/guide/nvc` and `/guide/i130` in Playwright at iPhone 13 size. Severity uses Nielsen's 0 to 4 scale.
**Builds on:** `SITE_ARCHITECTURE_REVIEW.md` (nav, URLs, search: done) and `READABILITY_REVIEW.md` (type, links, breadcrumbs: done). This review does not repeat them.

## 1. The reader these standards serve

The standards in this review assume one reader: someone on a phone who arrives with one question and often reaches for search first. That is your reader: a UK applicant on a phone, often from a Reddit link, asking one question about one stage. Three common style rules serve an institution's voice and do not fit (section 4).

## 2. What the site already meets

| Rule | Site status |
|---|---|
| No FAQ pages; use descriptive headings | No FAQ sections. The 7 "FAQ" hits are citations to official FAQ pages. |
| Alt text on every image (WCAG 2.2 SC 1.1.1) | 19 of 19 images have alt text. |
| Tables have a header row; no layout tables | 95 of 96 tables have `<th>`. |
| One H1 per page | 93 of 93. |
| Handbooks: sequential articles with outline and navigation | Guide stages, naturalization steps and public charge all have prev/next pagers and a section sidebar. |
| Only show a page overview on long pages | No page under 500 words carries an "On this page" box. |
| They/their for unspecified people | Followed. |

## 3. Findings

### Severity 3: blocks the reader from the answer

**H1. On a first phone visit, the first screen holds no content.** *(Selective Attention; Krug's "goodwill")*
On `/guide/nvc` at 390px, the first 844px hold the disclaimer bar (4 lines), the header, the breadcrumb, a survey banner ("Survey: please help!") and the cookie dialog. After both are dismissed, the H1 starts 330px down and the "You are here" summary starts below the fold. The site has no cap on notices or callout length, so notices stack.
**Recommendation:**
- Set a notice budget: one dismissible notice per page above the H1, never two. The cookie dialog counts.
- Cut the disclaimer bar to one line on phones ("Independent guide. Not legal advice. How pages are checked") and keep the full text on `/about`.
- Show the survey on the homepage and the News page only, or after the reader scrolls past the summary.
- Cap any callout: headline 55 characters, body 300, link text 40.

**H2. Ten pages run past 3,000 words; `/guide/i130` is 30 phone screens.** *(Page length rule: more than five H3s means a new page; Miller's Law)*
| Page | Words |
|---|---|
| `/life` | 12,313 |
| `/guide/i130` | 7,499 (25,386px tall on a phone) |
| `/guide/delayed-i130` | 6,940 |
| `/guide/interview` | 5,886 |
| `/guide/nvc` | 5,825 (12,700px) |
| `/tools/relationship-evidence` | 4,269 |
| `/guide/i130/rfe` | 4,026 |
| `/interview/221g` | 3,799 |
| `/guide/medical` | 3,180 |
| `/public-charge/template` | 3,173 |

The rule is concrete: when a section outgrows five H3s (about 2.5 Word pages), it becomes its own page. You already did this for `/public-charge` in step 7 of the architecture review: overview plus seven children with a pager. That pattern works.
**Recommendation:** apply the same split to `/life` and `/guide/i130` first. Any H2 section with more than five H3s, or more than about 1,200 words, becomes a child page with its own URL, breadcrumb and a redirect for the old anchor (`public-charge-anchors.js` is the template).

### Severity 2: costs time on every visit

**H3. 26 pages over 1,500 words have no "On this page" box.** *(Page overview rule)*
Every long article needs in-page navigation. The site does this on some long pages and not others. The gaps include `/guide/i130` (7,499 words), `/guide/medical` (3,180), `/public-charge/template` (3,173), `/guide/waiting` (2,729), `/tools/checklist-i130` (2,614) and `/guide/after-interview` (2,388).
**Recommendation:** make the rule mechanical. Every page over 1,500 words gets the existing `div.toc` + `page-contents.js` box; add a test in `test/` that fails when a page crosses the threshold without one.

**H4. Bold does the work headings should do.** *(GOV.UK style guide, "Bold")*
The site has 1,664 `<strong>` tags; `/life` has 190 and `/guide/nvc` has 80. 153 of them are bold lead-in labels that act as headings: "What happens:", "Do this first:", "Required (USCIS I-864 checklist):", "W-2 employed:". These labels do not appear in the heading outline, so screen reader users cannot jump to them, the "On this page" box cannot list them, and readers cannot link to them. When most paragraphs carry bold, none of it stands out (Von Restorff). GOV.UK's style guide says the same: "using too much will make it difficult for users to know which parts of the content they need to pay the most attention to."
**Recommendation:** promote recurring lead-ins ("What happens", "Do this first", "If…") to H3 with an id. Keep bold for one critical warning per section at most.

**H5. Eight pages skip a heading level.** *(W3C WAI Headings tutorial)*
`/public-charge/children-and-parents`, `/public-charge/sponsors`, `/tools/master-checklist` and the five `/tools/checklist-*` pages jump from H2 to H4 (or H1 to H3). The W3C advises against skipped ranks because screen reader users navigate by them.
**Recommendation:** fix the eight pages and add the check to the test suite.

**H6. 31 pages show no "last reviewed" date.** *(Content governance: a guide is a living resource, not an archive)*
Stage pages carry "Last reviewed" and "Last updated". These do not: the homepage, `/life`, `/data/how-long`, `/data/escalations`, `/glossary`, `/news`, `/tools`, every checklist and worksheet, and all nine relationship-evidence examples. A reader cannot tell if a checklist reflects the current fee or form edition. Larger sites solve this with named owners and an approval step; on a one-person site the equivalent is a review date and a cadence.
**Recommendation:** add the date line to all 31 pages. Write a review cadence into the style guide (H9): stage and interview pages monthly, tools and checklists when a form edition or fee changes, `/life` quarterly.

**H7. Cross-topic pages have no "related" links.** *(Related articles via key terms; IA cross-linking)*
A content system can link articles that share a key term or a parent. The site links siblings with prev/next pagers (29 pages) but has no topic links across sections. The I-864 appears in Stage 2, public charge, `/tools/worksheet-i864`, `/tools/i864-household` and the interview pages; none of those pages point to the others in a consistent place.
**Recommendation:** give each page 2 to 4 key terms in a small JSON file (`i864`, `221g`, `police-certificate`, `joint-sponsor`), and have a script render a "Related" list of up to 4 pages at the end of `<main>`. Pagefind can read the same terms as filters.

**H8. 284 paragraphs exceed 60 words; 40 exceed 100.** *(Rogers and Lasky-Fink, *Writing for Busy Readers*, 2023: "Say less")*
The median paragraph is 28 words, which is fine. The long tail sits on the stage pages and `/life`. On a phone, a 100-word paragraph fills a screen.
**Recommendation:** split any paragraph over 60 words, and turn any sentence listing three or more items into a list.

### Severity 1: polish

**H9. No written editorial standard beyond labels.** `docs/site-labels.md` fixes section names. A single page should also fix voice, case, bold, notices, list style, page length limits and review dates. Extend `docs/site-labels.md` into `docs/style-guide.md` with the rules in this review, so each future edit (by you or an agent) applies them.

**H10. Directional words: 136 uses of "below" or "above".** Limit them, because layout shifts between devices (WCAG 2.2 SC 1.3.3: instructions should not rely on location). On this site the sidebar collapses into a fold-out and `<details>` blocks close, so "the documents listed above" can point at nothing visible. `/guide/i130` has 14, `/public-charge/template` and `/tools/i864-household` 10 each. Replace with a link to the anchor.

**H11. 41 self-referential openers.** "This page covers…" and "This page explains…" (no "on this page, you'll find"). `/guide/delayed-i130` has 4. Start with the answer.

**H12. 26 headings in title case among 505 in sentence case.** Use one case everywhere. Your house style is sentence case, which GOV.UK also uses. Some of the 26 are proper nouns ("GP Summary Care Record"); fix the rest, such as "USCIS Immigrant Fee ($235)" and "The Technology Alert List".

**H13. "Please" and "Note:" appear 21 times.** Allow one "Please note" per page at most, for content that is critical and easy to miss. Most of these can go; keep the one per page that carries a real risk.

## 4. Common rules not to adopt

| Rule | Why it does not fit | Evidence |
|---|---|---|
| No "you", "we" or "us" | Institutional style guides write as an organisation to its own staff. You write to one applicant about their own case; "you" is clearer. The site uses "you" 5,178 times, correctly. | Federal Plain Language Guidelines: "Address the user… use 'you'" (plainlanguage.gov); GOV.UK content design: "Address the user as 'you' where possible" |
| Lists in alphabetical order by default | Your lists are documents to gather and steps to take. Order by sequence or by risk. | Serial Position Effect: readers remember the first and last items |
| Headings in title case | Sentence case reads faster and is already your standard on 95% of headings. Keep the principle (one case everywhere), not that choice. | GOV.UK style guide; NN/g on sentence case for scanning |

## 5. Order of work

| Step | Findings | Effort |
|---|---|---|
| 1 | H1 notice budget and one-line phone disclaimer | Small: `nav.js`, `live-notice.js`, CSS |
| 2 | H5 heading skips + H3 TOC rule, both enforced in `npm test` | Small |
| 3 | H6 dates on 31 pages + H9 style guide | Small |
| 4 | H2 split `/guide/i130` and `/life` using the public-charge pattern | Large |
| 5 | H4 bold lead-ins to H3 on stage pages | Medium |
| 6 | H7 key terms and "Related" block | Medium |
| 7 | H8, H10 to H13 copy pass, page by page as each is next reviewed | Ongoing |

## Sources

- Rogers, T. and Lasky-Fink, J., *Writing for Busy Readers*, Penguin Random House, 2023.
- GOV.UK, [Style guide A to Z](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style) ("Bold"; "Headings") and [Content design: writing for GOV.UK](https://www.gov.uk/guidance/content-design/writing-for-gov-uk).
- plainlanguage.gov, [Federal Plain Language Guidelines](https://www.plainlanguage.gov/guidelines/).
- W3C WAI, [Headings tutorial](https://www.w3.org/WAI/tutorials/page-structure/headings/); [WCAG 2.2 SC 1.3.1](https://www.w3.org/TR/WCAG22/#info-and-relationships).
- Nielsen Norman Group, [Severity ratings for usability problems](https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/).

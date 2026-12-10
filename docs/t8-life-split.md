# T8: splitting /life

Audit of `public/life.html` on 10 December 2026, for Erin's sign-off before any change.

## What the page holds now

12,621 words on one page. `page-hero` header, no section nav, no rail. 29 accordions behind five "Expand all" buttons. One 209-line `<style>` block and 274 inline styles. The map and the timeline table load d3 and topojson from cdnjs.

| Section | Id | Words | Accordions | Inline styles |
|---|---|---|---|---|
| Intro and "Find your people" | `#community` | 406 | 0 | 0 |
| Your first 30 days | `#first-weeks` | 3,457 | 10 | 33 |
| Your first year (includes the Tax block) | `#first-year` | 3,063 | 9 | 67 |
| Keeping your green card | `#keeping` | 1,277 | 3 | 48 |
| Visiting the UK as a green card holder | `#visiting-uk` | 2,810 | 5 | 75 |
| Getting ready for citizenship | `#citizenship` | 1,224 | 2 | 26 |
| Community data (map, entry airports, green card and SSN timelines) | `#community-data` | 326 | 0 | 8 |

The longest accordions: renewing a British passport from the US (1,358 words), preparing for US credit (1,011), the Child Citizenship Act (825), the I-751 (634), the library card (612).

10 links inside the site point at `/life` anchors: `#life-cca` (3), `#life-address` (2), and one each to `#settled`, `#life_3b`, `#life_3`, `#life_2a`, `#life-i751` and `#life-dual-travel`. Discord posts and bookmarks may use others.

## Proposed split (the public charge pattern)

`/life` becomes an overview: the intro, "Find your people", and one card per child page with its timing ("Weeks 1 to 4" and so on). Each child page uses `guide-article` with the left section nav and the right rail, like `/public-charge/evidence`.

| Page | Holds | Words |
|---|---|---|
| `/life/first-30-days` | AR-11, carrying the card, biometrics, Selective Service, health cover, ID and Real ID, AAA, library, banking | 3,457 |
| `/life/first-year` | UK driving record and insurance, US credit, degree evaluation | about 1,940 |
| `/life/tax` | US tax obligations, FBAR, FATCA, Form 3520, PFICs, tax preparation | about 1,125 |
| `/life/keeping-your-green-card` | I-751, pending cases, keeping residence | 1,277 |
| `/life/visiting-the-uk` | which passport to show, British passport renewal, British citizenship for a US-born child, NHS, Global Entry | 2,810 |
| `/life/citizenship` | N-400 habits, Child Citizenship Act | 1,224 |
| `/life/community` | map, entry airports, timelines (member-reported) | 326 plus the charts |

How the move works:

- Each accordion becomes an open section with an H2, keeping its current id (`life-address`, `life_2a` and so on), so the rail lists it and old anchors still have a target. The "Expand all" buttons and the accordion script go.
- `moved-anchors.js` sends each old `/life#id` to the child page that holds it. Links inside the site point straight at the new pages.
- The `<style>` block and inline styles move to a new `life.css`, in the T6 and T7 way.
- Each child page gets `page-dates` and a history line. The overview keeps its own history.
- The words do not change in this PR. A script checks that every paragraph on the old page appears once across the new pages. Edits wait for T19 and T20.

## Decisions for Erin

1. **Tax as its own page.** Recommendation: yes. The tax block is a separate job (forms filed each year) and splitting it out brings "first year" down to about 1,940 words.
2. **The citizenship section.** It overlaps `/naturalization`: the Child Citizenship Act also appears on `/naturalization/paths` and `/naturalization/after-citizenship`. (a) Keep `/life/citizenship` as a child page with links to `/naturalization` (recommended for this PR, since it moves words without changing them). (b) Move both topics into `/naturalization` and leave a link on the overview. (b) means merging text, which belongs in a later review.
3. **Community data.** (a) Its own child page `/life/community` (recommended: the map scripts then load on one page only). (b) Keep it on the overview. (c) Move it to `/data`.
4. **First 30 days at 3,457 words.** Recommendation: keep as one page with the rail. Splitting the deadlines (AR-11, card, Selective Service, health) from the errands (ID, AAA, library, bank) is possible but would make two short pages that readers use in the same week.

## Checks

- Every paragraph, list item and table row of the old page appears once on the new pages (scripted text comparison).
- Every old anchor reaches its new page through `moved-anchors.js` (Playwright, each id).
- The map, the airports chart and the timeline table render on their new page, at 1280px and 390px.
- `npm test`, with the new pages added to the article-page and id snapshot tests.

## Erin's decisions, 10 December 2026

1 to 4 as recommended: tax gets its own page, citizenship stays as a `/life` child page, community data gets its own page, and the first 30 days stays one page.

## Applied 10 December 2026

One change from the plan: "Find your people" moved to `/life/community` with the map instead of staying on the overview. The map script reads the regional Signal groups from that list to match each state to its group, and fills the snapshot numbers under it. Keeping the list and the map on one page keeps all the d3 code on one page.

What changed:

- `/life` is an overview: the intro, "Just approved? What to do before you fly" as an open section, and a `stage-pages` list of the seven pages with their timing. It loads `moved-anchors.js` in the `<head>`.
- Seven child pages under `/life/`, each with `guide-article`, the left section nav, the right rail, `page-dates` and a history line. The 29 accordions are open H2 sections that keep their ids. The deadline tags sit under each heading, so the rail lists clean titles.
- `info-card` boxes became the shared callouts: plain and accent to `callout-info`, tip and handoff to `callout-good`, warning to `callout-warn`.
- The `<style>` block moved to `css/life.css`, without the page chrome that `guide-article.css` now supplies (body, wrap, hero, footer, accordions, contents box). The 274 inline styles became 46 `lf-*` classes; link colours that matched the default were dropped.
- `section-nav.js` has a `life` section and related tools for each page. `moved-anchors.js` sends 42 old `/life#id` links to their new pages. Twelve links on other pages and in `news.js`, `checklist-data.js`, `n400-checklist.js` and `n400-calculator.js` now point straight at the new pages. The sitemap lists the seven pages.

Checks:

- Text: every paragraph, list item and table cell of the old page appears once across the new pages. The only text that left is the accordion chrome ("Expand all", "Collapse all", the chevrons) and the old "On this page" box.
- Anchors: all 42 old anchors, loaded as `/life#id`, land on the right page with the section in place (Playwright).
- Rendering at 1280px and 390px: no console errors and no sideways scrolling. The map draws 52 shapes, and the snapshot and timeline cards fill from the data.
- Tests: `/life` joins the split checks in `test/guide-split.test.js` (redirects, sitemap, section menu, related tools, child list). `test/style-rules.test.js` no longer exempts `life.html` from the no-accordion rule.

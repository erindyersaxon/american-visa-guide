# `/guide` review against the HKS Hub standard

**Date:** 8 December 2026
**Page:** `public/guide.html` ("Your visa, step by step"), live snapshot of 8 December 2026 and the repo at `4f106ef`.
**Standard:** `HKS_PRINCIPLES_REVIEW.md` (H1 to H13) and the hub layout shipped in #312.
**Method:** word counts over `<main>`; Playwright renders at iPhone 13 and 1366×900; a side-by-side read against `public/index.html`.
**Constraint from Erin:** `/guide` must not repeat what the homepage already says.

## 1. The page's job

The homepage already answers "where am I and how long is this stage?" Its route list names nine stages, gives each a situation link ("NVC emailed me") and a one-line wait or status. `/data/how-long` owns the planning estimate.

`/guide` is the handbook's landing page. In HKS terms it is the parent article that outlines its children (HKS guide, p. 10). A reader on `/guide` wants three things the homepage does not give:

1. Does this guide fit my case? (category, exceptions, what is out of scope)
2. Every page inside each stage, so I can jump to "Filing the I-130" or "Step 10: DQ" without opening the stage first.
3. The checklist or tool for each stage, and the topics that cut across stages.

The current page spends most of its words elsewhere.

## 2. What the page does now

| Section | Words | Overlaps with |
|---|---|---|
| Hero, dates, intro | ~70 | — |
| Stage table (stage, what happens, typical wait, documents) | 396 | Homepage route list: same stages, same waits in different words |
| "What this guide covers" + 9 category cards in 2 accordions | 850 | Nothing. Unique, but 57% of the page and closed by default |
| "Across every stage" + Life in the USA promo | 193 | Partly the header "Guide" menu |
| **Total in `<main>`** | **1,494** | |

Rendered height: 8,828px on an iPhone 13 (about 10.5 screens), 5,317px at desktop width.

## 3. Findings

### Severity 3

**G1. The stage table repeats the homepage and contradicts it.** *(HKS "Say less", p. 14; Consistency and Standards, Nielsen heuristic 4)*
- The "Typical wait" column (109 words) restates the homepage route list in different words. Stage 1 reads "Moving slowly after a nine-month stall… In November 2026 USCIS reached petitions with priority dates around 6 March 2025" on the homepage and a longer variant here. Two wordings of one fact means two edits each week and a chance they drift.
- The homepage H1 says "in nine stages". `/guide` numbers Life in the USA as Stage 10 and lists two unnumbered rows (delayed I-130, CRBA) inside the sequence. A reader counting stages gets 9, 10 or 12.
- The table omits the child pages #312 created. Stage 1 now has six child pages and Stage 2 has three; the table links only the overviews.

**Recommendation:** drop the "Typical wait" column. Link to `/data/how-long` once. Replace the table with a stage outline that lists each stage's child pages (section 4).

**G2. Three notices stack above the H1.** *(H1 in the HKS review: one notice per page above the H1)*
At 1366px the survey banner, the "Latest London update" notice and the cookie dialog all sit above the stage list. On a phone the H1 starts 529px down. The H1 notice budget from the HKS review has not shipped: `nav.js` (line 353) still injects the survey on every page.

**Recommendation:** remove `data-live-notice` from `/guide` (the homepage and `/news` carry it). Limit the survey to `/` and `/news` as H1 recommended.

### Severity 2

**G3. The sidebar and the body list the same stages on desktop.** *(HKS page overview rule, p. 8; Aesthetic and minimalist design, heuristic 8)*
At 1100px and wider, the left "In this section" sidebar shows every stage and child page. The body table shows the same stages a second time beside it. Stage pages moved to the right rail in #312; `/guide` still uses the old left sidebar (`body.has-snav`), so the hub looks different from the pages it introduces.

**Recommendation:** give `/guide` the stage-page layout (`has-srail`): right rail with "On this page" and "Related tools", and the stage tree in the body. The body outline then becomes the only full list.

**G4. Accordions and Expand all / Collapse all survived #312.** *(HKS accordion rule, p. 15; #312 removed 24 accordions from stage pages)*
The visa category cards sit in two closed accordions with Expand all / Collapse all buttons. #312 removed both patterns from stage pages. The category detail is the only unique content on the page, and a reader cannot find it with Ctrl+F or Pagefind highlighting while it is closed.

**Recommendation:** replace the 9 cards with one table: category, who it covers, annual cap (yes/no), conditional green card (yes/no), official link. Move the "Evidence at filing" text per category to `/guide/i130/evidence`, where evidence lives. That page has no F-category evidence today (`grep` finds no F2A or F4 entries), so the move fills a gap.

**G5. The review date is stale.** *(H6: stage and hub pages reviewed monthly)*
"Last reviewed 27 September 2026" is 72 days old. Stage pages carry 7 December 2026. A hub older than its children signals neglect.

**Recommendation:** re-review on the redesign and stamp it.

### Severity 1

**G6. Style-guide breaks.**
- "Stage 10: Life in the USA: Practical First Steps" is title case with two colons (H12).
- "Across every stage" uses em dashes between link and description on seven items. No repo file bans them, but Erin's writing rules do; use a line break or a colon. (Corrected: an earlier version of this review called it house style.)
- "Core principle" is a boxed callout on an index page. The advice (overprepare, then answer a 221(g) exactly) belongs where the reader acts: the top of `/guide/i130` and `/interview/221g`.
- The intro says "Find the stage you are at and start there", which repeats the homepage's "Where are you in the process?" Start with scope instead.
- "Your documents" column holds tools, not documents ("date checker", "data tracker").

## 4. Proposed page

Target: under 600 words, under 5 phone screens, nothing that also appears on `/`.

```
H1  Your visa, step by step
    Last reviewed … · Last updated …
    One line: US family immigrant visas through the US Embassy London,
    from the I-130 to US entry. How we source pages.

H2  Is this guide for you?
    Table: category | who | annual cap | green card | official link
           IR1/CR1, IR2/CR2, IR5, F1, F2A, F2B, F3, F4
    Not covered: local (DCF) filing; adjustment of status.
    Your child is already a US citizen? → CRBA.
    F categories: wait for your priority date first (Visa Bulletin link).

H2  Stages and their pages
    1  USCIS / I-130: prove the relationship
       Evidence · Filing · While USCIS reviews it · RFE ·
       Petitioner interview · Mistakes and denials
       If your I-130 is delayed
       Tool: I-130 checklist
    2  NVC: fees, DS-260, financial and civil documents
       Steps 4–5: I-864 and finances · Steps 6–9: DS-260 and documents ·
       Step 10: DQ
       Tools: NVC checklist, I-864 worksheet, DS-260 worksheet,
              I-864 household calculator
    3 … 9  (one line each + their tools)
    After you land: Life in the USA (no stage number)

    How long will it take? → /data/how-long   (one link, no figures)

H2  Topics across stages
    Interview: start here · 221(g) · Petitioner domicile ·
    Public charge · News · Glossary · Data tracker
    (one short line each, no em dashes)

Right rail: On this page · Related tools (master checklist, workbook,
binder layout)
```

Each stage line uses a semantic `<ol>` with nested `<ul>` so the outline reads in order to screen readers and lists cleanly on a phone without the stacked-card table.

### What leaves the page, and where it goes

| Content | Destination |
|---|---|
| Typical wait column | Already on `/` and `/data/how-long` |
| Latest London update notice | Already on `/` and `/news` |
| Survey banner | `/` and `/news` only (H1) |
| Evidence at filing, per category | Dropped: `/tools/checklist-i130#family` already lists it per category, with citations and more cases (stepchild, adoption, legitimation). The hub links there |
| Core principle callout | "Prepare more than the minimum" line in the `/guide/i130` summary. The 221(g) half already exists on `/interview/221g/green-sheet` |
| CR1/IR1 set on the day of entry | `/guide/us-entry#two-year-card`, with 8 USC 1186a(g)(1) and the USCIS page cited. No other page stated it |
| Life in the USA promo box | One line at the end of the stage outline |
| Left sidebar | Replaced by right rail, as on stage pages |

`#visa-ir` and `#visa-f` land on the two halves of the new category table. `#interview-cancellations` (the old live notice's anchor) goes to `/news`; `#documents` goes to `/tools`.

## 5. Next steps

| Step | Work | Size |
|---|---|---|
| 1 | Move per-category evidence to `/guide/i130/evidence`; move the core principle to `/guide/i130` | Small |
| 2 | Rebuild `/guide` body: category table, stage outline with child pages, cross-stage list | Medium |
| 3 | Switch `/guide` to `has-srail`; drop `data-live-notice`; update anchor redirects | Small |
| 4 | Ship H1 notice budget site-wide (survey on `/` and `/news` only) | Small |
| 5 | Pick one stage count (nine, with Life after) and apply it on `/`, `/guide`, nav and sidebar | Small |
| 6 | Tests: `/guide` has no "Typical wait" text, no `data-live-notice`, every child page in `section-nav.js` appears in the body outline | Small |
| 7 | Re-review, stamp date, render at iPhone 13 and 1366px, compare heights | Small |

Step 6 keeps the hub honest: when a stage gains a child page, the test fails until the outline lists it.

## Sources

- Harvard Kennedy School, *HKS Hub Content Editors/Approvers Guide*, updated 30 June 2026, pp. 8, 10, 14–15 (as summarised in `HKS_PRINCIPLES_REVIEW.md`).
- Nielsen, J., [10 usability heuristics for user interface design](https://www.nngroup.com/articles/ten-usability-heuristics/), Nielsen Norman Group (heuristics 4 and 8).
- Nielsen Norman Group, [Accordions on desktop: when and how to use](https://www.nngroup.com/articles/accordions-on-desktop/) (hidden content and in-page search).
- W3C WAI, [Page structure: lists](https://www.w3.org/WAI/tutorials/page-structure/content/#lists).
- GOV.UK, [Style guide A to Z](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style) (sentence case headings).

## 6. Status (8 December 2026)

Built: steps 1, 2, 3, 6 and 7. Measured after the change at iPhone 13: H1 at 296px (was 529px), page 7,364px tall (was 8,828px including footer), about 750 words in `<main>` including the glossary box.

Not built:
- Step 4 (survey on `/` and `/news` only). The survey ends on its own on 1 January 2027 (`END_DATE` in `survey-banner.js`), and limiting it changes how many readers see it. Erin's call.
- Step 5 (one stage count). The hub now numbers nine stages and puts Life in the USA after them, matching the homepage. The guide sidebar still labels Life "Life in the USA →" without a number, which already agrees.
- The evidence move in step 1: the I-130 checklist already holds it (section 4).

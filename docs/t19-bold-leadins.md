# T19: bold lead-ins that act as headings

Audit of 10 December 2026, from `origin/main` after #387. Rule: "A bold label that introduces a block of text is a heading: make it an H3 with an id" (`docs/style-guide.md`, Bold; H4 in `EDITORIAL_STANDARDS_REVIEW.md`; GOV.UK style guide, "Bold").

## Method

I loaded every page in a browser and listed each `p`, `div`, `li` and `dt` in `<main>` that starts with `<strong>` or `<b>`. The scan leaves out the "You are here / What happens / Do this first" summaries, tables, navigation, print-only headings and callout titles. Each match is sorted by what it does:

| Kind | Count | Example | What it is |
|---|---|---|---|
| Label at the start of a list item | 891 | "**Birth:** the long-form certificate…" | A labelled list item. The label names that item only. |
| Bold first sentence of a paragraph | 135 on 57 pages (50 in callouts) | "**You can usually visit.** A British beneficiary can travel on ESTA…" | Emphasis on the key point. |
| Colon label running into its paragraph | 75 | "**Phone:** 020…", "**Note:** …", "**What to do:** …" | Field labels and inline notes. |
| Label on its own line, then a list or text | 33 on 15 pages | "**W-2 employed:**" then a list | A heading in bold. |

The T19 counts in the task log (guide 111, tools 70 and so on) came from an earlier text search. This browser scan replaces them.

## The 33 labels that act as headings

### Convert to headings (27)

| Page | Labels | Proposed |
|---|---|---|
| `/guide/nvc/financial` | "If you cannot get the transcript yet", "Required (USCIS I-864 checklist)", "Recommended (makes the case stronger…)" under Step 5; "Every joint sponsor needs", "W-2 employed", "Retired", "Military", "Using a household member's income (I-864A)", "Using assets instead of, or alongside, income", "If the sponsor is married and files jointly…" under "Joint sponsor: documents for each situation" | 10 H3s with ids, no trailing colon. The first three sit in callouts and stay there. |
| `/public-charge/questions` | "The petitioner and any joint sponsor", "Your work", "Money", "Health, insurance and housing", "The household" | 5 H2s with ids. They are the page's main content, so they also fill its "On this page" rail, which lists one entry today. They sit in one callout box; see decision 2. |
| `/guide/medical` | "Support resources", "Getting there from VisaMedicals" (in a callout) | 2 H3s. |
| `/public-charge/sources` | "Not published", "Practitioner analysis of the cable" | H2s, the level after the H1 on that page. The sentence after "Not published." becomes the first line of its section. |
| `/public-charge/refused` | "Build the reconsideration package" | H2 (the page has no H2 before it). |
| `/guide/i130/evidence` | "UK documents:" plus its sentence, then a list | H3 "UK documents", with the sentence as a plain paragraph. |
| `/life/first-30-days` | "How to file it online" | H3. |
| `/tools/checklist-binder` | "Organization tips" (in an info box) | H3. |
| `/tools/checklist-nvc` | "ACRO (UK)" (in an info box) | H3 or H4, by its place in the outline. |
| `/life/visiting-the-uk` | "You can apply if all of these apply:" | A sentence that introduces a list. Drop the bold; it stays a sentence. |

Heading levels follow each page's outline, so test (b) "no heading skips a level" still holds. Each new heading gets an id, and the rail picks up the new H2s.

### Keep as they are (6)

- `/data/wait-times` "Updated 7 December 2026…": the status line of a data callout.
- `/guide/nvc/dq` "**NOTE: Please do not reply…": quoted text from an NVC email.
- `/life/community` "JFK New York is the most common entry point (4 of 7).": a finding, written as a sentence.
- `/naturalization` "Track My Visa naturalization server": a card title.
- `/naturalization/delays-and-denials` (3): terms in a definition list. The `<dt>` already marks them as terms.
- `/public-charge/sources` "Earlier changes to the overview": a label inside the page history.

## What this leaves alone, and why

- **List-item labels (891):** each labels one item, as GOV.UK's own guidance pages do in lists. No change.
- **Field labels and inline notes (75):** "Phone:", "Hours:", "Case Number:" read as a form. "Note:", "Critical:" and "Check:" (13) are warnings, which the style guide allows once per section.
- **Bold first sentences (135 on 57 pages):** this is the "one bold warning per section" half of the rule. Fixing it means deciding, paragraph by paragraph, which sentence keeps the bold. Recommendation: do it in T20, the page-by-page copy pass, which already opens each of these pages.

## Test

A new check in `test/style-rules.test.js` fails on a paragraph whose only content is a bold label followed by a list, outside a short allowlist (the quoted NVC email and the definition list). It stops new bold headings from coming back.

## Decisions for Erin

1. Convert the 27 labels as listed, at the levels the outline gives. Recommendation: yes.
2. `/public-charge/questions`: (a) take the five groups out of the single callout box and make them plain H2 sections (recommended; a box around the whole page's content does not single anything out); or (b) keep the box with H2s inside it.
3. Leave the 135 bold first sentences to T20, page by page. Recommendation: yes.

## Also found

`/guide/nvc/financial` and `/guide/medical` load `stage.css`. If any heading inside a callout needs a style there, the unused `.section-top-link` rule from T21 can go in the same change.

## Applied (10 December 2026)

Erin approved all three decisions.

- **25 labels are now headings with ids** (the trailing colon dropped):
  - `/guide/nvc/financial`: 10 H3s.
  - `/guide/medical`: 2 H3s.
  - `/public-charge/questions`: 5 H2s, out of the callout box. They now fill the "On this page" rail with six entries.
  - `/public-charge/refused`: 1 H2.
  - `/guide/i130/evidence`: 1 H3; its sentence became a plain paragraph.
  - `/life/first-30-days`: 1 H3.
  - `/tools/checklist-binder` and `/tools/checklist-nvc`: 1 H3 each, inside their info boxes.
- **`/life/visiting-the-uk`:** "You can apply if all of these apply:" is no longer bold.
- **Not converted: the two labels on `/public-charge/sources`.** They sit inside the folded "Published authorities" source list, in small muted text. The page has no H2s, so a heading there would be an H2. The rail would then list it and point into a closed fold. They stay bold, and test (g) allows exactly these two.
- **Styles:** no CSS change. The new H3s take each page's existing H3 style. On article pages (`/life`, public charge) that style is the small accent-coloured label in `article-base.css` (0.9rem), the same as the H3s added in T10.
- **History:**
  - New lines on `/guide/medical` and `/guide/i130/evidence`.
  - Added sentences on `/guide/nvc/financial` and four `/life` and tool pages.
  - One entry on the public charge overview for the questions and refusal pages.
- **Tests:**
  - New test (g) in `test/style-rules.test.js`: no bold label on its own line introduces a list, apart from the two allowed. It fails on the old `/guide/medical`.
  - `test/fixtures/stage-ids.json` adds the 15 new ids on three guide pages.
- `npm test`: 580 pass, 1 skipped, 1 fails (`workbook-build`, which needs `exceljs`, as on main).
- **Left for T20:** the 135 bold first sentences on 57 pages.

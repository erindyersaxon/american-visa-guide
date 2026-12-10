# T18: "On this page" for long pages without the rail

Audit of 10 December 2026, from `origin/main` after #386. T18 lists eight long pages that have no "On this page" list (H3 in `EDITORIAL_STANDARDS_REVIEW.md`).

## How the rail works today

`section-nav.js` builds the right-hand rail when `<body>` has `has-snav has-srail`. It lists the page's H2s, or the links in a `div.toc` box if the page has one. With the rail on, the left section list moves into the "In this section" fold above the H1. The rail shows from 1100px wide. Narrower screens show the fold only, as on guide stage pages.

## The eight pages

| Page | Words | H2s | Section nav | Finding |
|---|---|---|---|---|
| `/data/escalations` | 2,373 | 8 | data | Rail fits. 7 entries ("Sources" is skipped). |
| `/tools/checklist-i130` | 2,683 | 11 | tools | Rail fits. 11 numbered entries. The "Reset checklist" button wraps to a second line. |
| `/tools/worksheet-i864` | 1,627 | 9 | tools | Rail fits. Parts 0 to 8. |
| `/tools/relationship-evidence` | 4,352 | 15 | tools | Rail fits once it skips the print-only headings. Each chapter has a hidden `.print-head` H2 ("Relationship evidence: timeline") beside the visible one ("Your timeline"), so the rail lists 14 entries for 7 sections. |
| `/tools/relationship-evidence/adopted-child-example` | 1,469 | 7 | tools | Same template, same doubling. |
| `/tools/i864-household` | 2,422 | 1 | tools | A question-by-question decision tree with one H2 (the summary). A contents list has nothing to list. |
| `/privacy` | 1,690 | 8 | none | No section nav and the older `design-system.css`. The rail would need a new "About" section in `section-nav.js`. |
| `/about/corrections` | 3,752 | 2 | none | A dated log in one list. Its 2 H2s are "What goes in this log" and "The log". A contents list of 2 entries does not help. |

Prototype: I added `has-srail` to the five tool and data pages on a local copy and took screenshots at 1440px. The text column narrows from 1440px (escalations, checklist, worksheet) or 860px (templates) to 784px. No table or form overflows that did not overflow before; `relationship-evidence` has 2 wide elements at both widths.

## Proposal

1. **Rail on the five tool and data pages:** add `has-srail` to `escalations`, `checklist-i130`, `worksheet-i864`, `relationship-evidence` and `adopted-child-example`.
2. **Skip print-only headings:** `pageContents()` in `section-nav.js` skips H2s inside `.print-head`, so the templates list each chapter once.
3. **The other eight evidence examples:** they share the adopted-child template. (a) Give all nine the rail, so the examples match (recommended). (b) Only the one T18 lists.
4. **`/tools/i864-household`:** no change. Record it in T18 as checked.
5. **`/privacy`:** a short "On this page" list of its 8 H2s under the intro, in the page itself. It shows at every width and needs no new section. (Alternative: a new "About" section with the rail, covering `/about/*` and `/privacy`; larger, and the about pages are short.)
6. **`/about/corrections`:** no contents list. Record it as checked. If the log grows, month headings would give the rail something to list.
7. **Test:** `test/section-nav.test.js` (or `style-rules`) checks that these pages carry `has-srail` and that the rail never lists a `.print-head` heading.

Each changed page gets a history line. `section-nav.js` gets a `?v=` bump on every page that loads it.

## Decisions for Erin

1. Rail on the five pages, with print-only headings skipped. Recommendation: yes.
2. The other eight evidence examples: (a) all nine (recommended) or (b) only adopted-child.
3. `/privacy`: in-page list (recommended) or a new About section with the rail.
4. Leave `/tools/i864-household` and `/about/corrections` without a list. Recommendation: yes.

## Also found

T21 left an unused `.section-top-link` rule in `stage.css` "for the next `stage.css` change". T10 changed `stage.css` and did not remove it. It can go in this PR only with another `stage.css` bump on 44 pages, or wait for the next real `stage.css` change.

## Applied (10 December 2026)

Erin approved items 1 to 4. While applying item 1, I found that the right rail on tool and data pages overturns decision D1 (tools and data keep the left sidebar, enforced in `test/section-nav.test.js`). The audit missed this. Erin chose to keep D1, so the five pages and the eight other examples get an in-page box in place of the rail.

- **"On this page" box on 13 pages:** `/data/escalations`, `/tools/checklist-i130`, `/tools/worksheet-i864`, `/tools/relationship-evidence` and all nine evidence examples. It sits under the intro, above the first section, and lists the visible H2s. Print-only headings and "Sources" are left out. Links use a section's existing id where it has one; other headings gained an id. The box shows at every width and hides in print. The left sidebar stays.
- **`/privacy`:** the same box, with ids on seven H2s ("Third-party services" links to its section's existing id). Its styles sit in the page's own style block, because it does not load `section-nav.css`.
- **Styles:** `.toc.otp` in `section-nav.css` (`?v=20261210t18` on 99 pages), copied from the unused `.toc.otp` rules in `data-section.css`. Those rules can go at the next `data-section.css` change. `otp--plain` drops the list numbers on the checklist and the worksheet, whose headings carry their own ("1.", "Part 0:").
- **No change:** `section-nav.js` (the print-head skip was only needed for the rail), `/tools/i864-household`, `/about/corrections`.
- **Example pages:** the boxes hold 2 to 5 entries. On `/tools/relationship-evidence/example` the box has 2 entries and sits below a long introduction. Erin chose all nine so the examples match.
- **History:** a line on each of the 14 pages, newest first where the page already had one; date lines show "What changed".
- **Tests:**
  - New test in `test/section-nav.test.js`: each page has the box, and every link lands on exactly one id.
  - `test/av-charts.test.js`: the "spell out on first use" check skips the box, which repeats a heading with "RFE" before the text spells it out.
  - `test/relationship-evidence.test.js`: the UK-spelling check now matches the word "labelled", not the `aria-labelledby` attribute.
- `npm test`: 580 pass, 1 skipped, 1 fails (`workbook-build`, which needs `exceljs`, as on main).

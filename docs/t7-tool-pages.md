# T7: tool pages onto one header (audited 10 December 2026)

The task as written: put the tool pages on one header (`guide-article`, sentence-case H1, `page-dates`), keep the left sidebar (D1), and clear the 141 inline styles.

## What the audit found

There are 26 pages under `/tools`: 17 tools, the workbook and 8 relationship-evidence examples.

- **Dates and H1s are done.** Every page shows "Last reviewed" under the H1 (T14), and the H1s are in sentence case (T17).
- **The header already reads the same.** The 10 pages outside `guide-article` show the breadcrumb, a "Part of Stage N" line, the H1 and the dates in the same order as the 16 inside it. Only the markup differs.
- **Five tool pages use the right rail, against D1.** `green-sheet`, `interview-dates`, `history-worksheet`, `interview-day-sheet` and `interview-emails` came from the old `/interview` section in #351 and kept its right rail and "In this section" fold-out. The other 21 use the left sidebar.
- **152 inline styles on 14 pages.** worksheet-ds260 33, checklist-binder 32, checklist-medical 23, i864-household 21, checklist-interview 13, relationship-evidence/example 8, worksheet-i864 6, and 1 to 3 on seven others. Two worksheets carry the inline-styled skip link that T6 replaced on the data pages.
- **23 pages carry a `<style>` block, about 1,300 lines in all.** The largest are master-checklist (212 lines) and i864-household (205). The 8 relationship-evidence examples carry near-identical blocks of 39 to 46 lines each.

## Decisions for Erin

- **R1. The five right-rail tools.** (a) Move them to the left sidebar, as D1 says. (b) Keep the rail and amend D1: they are read top to bottom around the interview, like stage pages. Recommendation: (a). Readers reach them from the `/tools` list and switch between sibling tools, which is the reason D1 gave tools the sidebar.
- **R2. Header markup.** As with T6, the 10 pages outside `guide-article` already look the same. Recommendation: leave the markup and record it, as for the data pages.

## Proposed clean-up (same method as T6)

Nothing on screen changes; each step checked against `main` with full-page screenshots at 1280px and 390px.

1. The two worksheet skip links to the shared `skip-link` class.
2. The 152 inline styles into `tools.css` as named classes.
3. The 8 relationship-evidence example blocks into one shared stylesheet, since they repeat each other.
4. The other 15 style blocks into `tools.css`, each scoped to its page.

Steps 1 and 2 fit one PR. Steps 3 and 4 move about 1,300 lines; a second PR keeps each reviewable.

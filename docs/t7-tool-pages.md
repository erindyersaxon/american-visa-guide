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

## Erin's decisions, 10 December 2026

R1 (a): the five interview tools move to the left sidebar. R2: header markup stays as it is. Start PR 1.

## PR 1 applied 10 December 2026

- **R1.** `green-sheet`, `interview-dates`, `history-worksheet`, `interview-day-sheet` and `interview-emails` drop `has-srail`. They show the left sidebar; `interview-emails` shows its list of templates in the body where the rail used to carry it. A new test in `test/section-nav.test.js` holds every tool and data page to the left sidebar (D1).
- **Skip links.** `worksheet-ds260` and `worksheet-i864` use the shared `skip-link` class; their old `.skip-to-main:focus` rules are gone.
- **Inline styles.** 0 left on the tool pages apart from the `--n` photo counts on the relationship-evidence rows, which are data. The rest became 53 single-declaration classes in a new `css/tool-utils.css`, loaded by the 10 pages that used them. Seven of those pages don't load `tools.css`, and adding it would restyle their own classes, so the utilities sit in their own file. Each rule carries `!important` so it keeps the precedence the inline style had; `display` stays plain because the page scripts show and hide those elements. The add-a-row markup inside the DS-260 worksheet's script uses the same classes.
- **One catch.** Three links on `checklist-interview` had only inline styles, so the converter gave them their first `class`, which took them out of `readability.css`'s `main a:not([class])` underline rule. They now also carry `inline-link`, the rule's opt-in for classed links.
- `test/fixtures/article-inline-allowlist.json` is empty: the two `min-width` styles it allowed on `interview-day-sheet` are classes now.
- **Checks.** Full-page screenshots of all 26 tool pages at 1280px and 390px match this branch before the style change, pixel for pixel (R1 is not counted). One binder photo loads lazily; with images forced to load, that pair matches too. The I-864 household calculator's hidden areas, reset button and Alaska/Hawaii note show and hide as before; the skip links slide into view on focus.
- **Found, not fixed.** `worksheet-i864`: the physical-address field (`#physicalAddr`) starts hidden and nothing shows it, so ticking "Is physical address the same?" does nothing. This was already broken before T7.
- **For Erin.** `checklist-binder`'s photo cards credit members by username: "Chris", "Wyverex", "uncolouredhat" and "Fish". CLAUDE.md allows "Erin" only. Left as it is; it's a copy decision, not part of a style PR.

## PR 2: what the style blocks hold (checked 10 December 2026)

23 tool pages carry a `<style>` block, 1,221 lines in all. Grouped by what they share:

| Group | Pages | Rules | Shared |
|---|---|---|---|
| Relationship evidence | hub and 9 examples | 33 to 40 per example; 76 on the hub | Examples repeat each other; the hub shares 17 |
| Checklists and worksheets | checklist-i130, -interview, -medical, -nvc, -binder, worksheet-ds260, worksheet-i864 | 19 to 42 per page | 23 to 34 rules on each page repeat on another |
| Single page | i864-household (130), master-checklist (45), case-data-reader (39), workbook (19), interview-day-sheet (15), history-worksheet (3) | 251 | none |

### Why step 4 needs a change

Step 4 said: move the other 15 blocks into `tools.css`, each scoped to its page. 11 of those pages do not load `tools.css`. `tools.css` styles `.btn`, `.field`, `.check`, `.results` and `:root`, and 8 of the 11 pages use those class names (worksheet-ds260 55 times, worksheet-i864 39, i864-household 34). Linking `tools.css` would restyle their buttons and fields, which breaks the rule that nothing on screen changes. Scoping each page's rules separately would also copy the 23 to 34 shared checklist rules seven times.

Eight selectors differ between pages (`.progress-bar`, `.info-box`, `.disclaimer`, `.section-note`, `:root`, two print and motion rules, `.ev-table td`). These need a page scope wherever they land.

### Proposed PR 2

1. `relationship-evidence.css`: the rules the 9 examples share, once. The hub's own rules go in the same file under a hub scope. Each page already loads `tools.css`.
2. `checklists.css`: the shared checklist and worksheet rules once; the binder's `.progress-bar`, `.info-box` and `.disclaimer`, and other page-only rules, under a page scope.
3. `i864-household.css`, `master-checklist.css`, `case-data-reader.css` and `workbook.css`: one file each, since nothing is shared and these pages do not load `tools.css`.
4. interview-day-sheet and history-worksheet (18 rules) into `tools.css`, scoped, since both already load it.

Each step is checked against `main` with full-page screenshots at 1280px and 390px, as in PR 1. Print styles are checked with print-media screenshots.

## Erin's decision, 10 December 2026

Start PR 2 as amended.

## PR 2 applied 10 December 2026

Two changes from the amended plan, both found while converting:

- The relationship-evidence hub got its own `relationship-evidence.css`. It shares 17 of its 76 rules with the examples, in a different order. In one shared file, the examples' common rules would also reach the hub unless each was scoped. The 9 examples share `relationship-evidence-examples.css`.
- The interview day sheet got its own `interview-day-sheet.css`. Its print block sets `@page { margin: 12mm; }`, and `@page` cannot be scoped to one page. In `tools.css` it would change the print margins of all 16 pages that load `tools.css`.

What moved:

| File | Rules | Pages |
|---|---|---|
| `relationship-evidence-examples.css` | 40, from 334; 7 scoped (`.chain`, `.petitions`) | 9 examples |
| `checklists.css` | 106, from 223; all scoped, since no rule sits on all 7 pages | 4 checklists, binder, 2 worksheets |
| `relationship-evidence.css` | 76 | hub |
| `i864-household.css` | 130 | 1 |
| `master-checklist.css` | 45 | 1 |
| `case-data-reader.css` | 39 | 1 |
| `workbook.css` | 19 | 1 |
| `interview-day-sheet.css` | 15 | 1 |
| `tools.css` (end of file) | 3, scoped | history worksheet |

Scoped rules use `:where(html[data-tool="page"])`, which adds no specificity, so the cascade matches the old `<style>` blocks. The pages with scoped rules carry `data-tool` on `<html>`. Each `<link>` sits where the `<style>` block sat, so the load order is unchanged. Single-page files hold the old block verbatim, comments included.

Checks against `main`:

- Full-page screenshots of all 23 pages at 1280px and 390px, and print media at 1280px: 69 of 69 identical.
- The same pages after ticking the first four boxes and opening the first three closed sections: 22 of 23 identical. On the master checklist, `main` differs from itself by the same 8 by 6 pixels in the header between runs, and the branch differs from `main` only there.

Tests: `test/tool-styles.test.js` checks that no tool page has a `<style>` block and that every stylesheet a tool page links exists. `article-pages.test.js` no longer allows style blocks on the history worksheet and day sheet. Two tests that read rules from the page HTML now read the new stylesheets. `tools.css` is `?v=20261210t7b` on all 16 pages that load it.

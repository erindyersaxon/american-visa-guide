# Calm rollout, PR 5: Tools

**Goal:** Put the 27 Tools pages on the Calm style with no change to wording, answers or saved data.

**Spec:** `docs/superpowers/specs/2026-12-23-calm-rollout-design.md`

## Decisions

- Tools pages load `calm.css` with `media="screen"`. Printed checklists and worksheets keep the design they had, so no sheet grows onto another page.
- The body class is `calm calm-tools`. Every Tools rule starts `body.calm-tools`, because other sections share class names such as `.section-note` and `.ds`.
- The tools have their own warning boxes. `.warning-box`, `.privacy-warning` and `.callout-panel.warning` get the red edge; `.warning-banner`, `.cdr-box--warn` and `.callout-panel.caution` get the amber edge. The other boxes read as normal text.
- `test/calm.test.js` now looks for two of those boxes in a row as well.

## Warnings that sat back to back

| Page | Kept as the warning | Now normal text |
|---|---|---|
| NVC checklist | IRS transcript | New form edition and credit check |
| Medical checklist | Date of your medical | Same-day document check |
| I-864 worksheet | 08/24/26 edition | Wet signature |
| I-864 household tool | London and assets | Meeting the threshold |
| Permanent resident spouse example | Green card through an earlier marriage | Is this your case? |

## Checks

- [x] `npm test`, page checks, axe, and widths of 320, 683, 900 and 1366px
- [x] Words, links and IDs compared with main on each page
- [x] Printed page counts compared with main on each page
- [x] Fill, reload and reset compared with main; copied text and household summaries compared with main
- [x] Page heights compared with main on the other Calm pages

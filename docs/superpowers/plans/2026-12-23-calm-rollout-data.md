# Calm rollout, pull request 4: Data

**Goal:** Move `/data` and the 10 pages under it that still use the older style to Calm, and bring every chart label inside its chart.

**Spec:** `docs/superpowers/specs/2026-12-23-calm-rollout-design.md`

## Decisions

- No figure, date or wording on the data pages changes. "Last updated" dates stay; the page history records the layout change.
- Text that explains a figure is body size. Notes, sources and tables of figures are 16px, as on the dashboard.
- Text inside chart drawings keeps its size. `keepInside` in `public/js/av-charts.js` moves an axis label that starts or ends past the edge back inside, on every chart.
- The chart entries leave `test/pages/known-issues.mjs`, so a label past the edge fails the page checks again.
- Also here, at Erin's request: "wilful" becomes "willful" on `/guide/after-interview/administrative-processing`.

## Steps

- [x] Add `data` to `onCalm` and see the test fail
- [x] Convert the 11 pages and add the page history entries
- [x] Add the Data block to `calm.css`
- [x] Fix the chart labels and remove their known-issue entries
- [x] Compare the text, links and figures with main
- [x] Check that the pages already on Calm do not move
- [x] Run `npm test` and the page checks

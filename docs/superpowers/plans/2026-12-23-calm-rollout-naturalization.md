# Calm rollout, pull request 3: Naturalization

**Goal:** Move `/naturalization` and the 13 pages under it to the Calm style.

**Spec:** `docs/superpowers/specs/2026-12-23-calm-rollout-design.md`

## Decisions

- The wording stays as it is. "Last updated" dates stay; the page history records the layout change.
- `.info-card` boxes read as callouts: normal text under a real heading, with an amber edge on warnings only.
- The calculator never shows two warnings in a row. An expired conditional card stays a warning, and the Selective Service note after it becomes a normal section.
- The back-to-back test in `test/calm.test.js` also covers `.info-card.warning`.
- Flashcards are taller, so fewer answers scroll inside the card than before.

## Steps

- [x] Add `naturalization` to `onCalm` and see the test fail
- [x] Convert the 14 pages and add the page history entries
- [x] Add the Naturalization block to `calm.css`
- [x] Compare the calculator, checklist and flashcards with main
- [x] Check that the guide, Public charge, Life and dashboard pages do not move
- [x] Run `npm test` and the page checks

# Calm style: design for the site-wide rollout

Status: approved by Erin, 23 December 2026. Follows the two-page trial in [2026-12-22-calm-style-design.md](2026-12-22-calm-style-design.md), which sets the sizes, gaps and box rules. This document does not change them.

## Why

Erin chose Calm after the trial on `/guide/nvc/financial` and `/data/dashboard`. The other 110 pages still use the old style. Measured on 23 December 2026 at 1366px wide, their main headings come in nine sizes, and 33 pages set more than half their text under 16px.

A test that applied the trial stylesheet to all 112 pages, unadjusted, found no new sideways scroll or cut-off body text. Six chart labels on three data pages ran past the chart edge.

## Goals

- Every page uses the trial's sizes, gaps and box rules.
- Erin can judge one section at a time and stop after any of them.
- No fact, figure, link or anchor changes.

## Not in the rollout

- Colors, fonts, the logo, the header and the footer.
- Rewriting copy. The only new words are page history entries and the style guide.
- Chart designs, apart from labels that run past the edge.

## Approaches

| Approach | Trade-off |
|---|---|
| **One section per pull request (Erin's choice)** | Two styles on the site until the last one merges. Each step is small enough to review. |
| Whole site at once | One style from day one. 110 pages in one review, and one fault blocks all of them. |
| Shared values only, no component work | Quick. Leaves the small text and boxes that prompted the change. |

## Order

| PR | Pages | Also in it |
|---|---|---|
| 1 | Guide (30, plus the trial page's fixes) | Style guide, username exception in `CLAUDE.md`, known-issue list |
| 2 | Public charge and Life in the USA (17) | |
| 3 | Naturalization (14) | |
| 4 | Data (11) | Chart labels that run past the edge |
| 5 | Tools (27) | Print check on each checklist and worksheet |
| 6 | Homepage, About, News, Glossary, Search, Privacy, timeline, 404 (11) | `/news` month links. Homepage options for Erin first. Move the values into `tokens.css` and drop the `calm` class. |

Each pull request gets its own short plan. Ask before each push, pull request and merge.

## Rules this adds to the trial

- **Small panels.** "Tools for this stage", "Related tools" and "Action list" sit in or near panels. A heading inside a panel uses the H3 size with no space above it. "Action list" is a section, so it uses the H2 size.
- **Text size.** Instructions, table cells, step text and action lists use the body size. Labels, captions, source lists and menus use 16px.
- **Callout titles.** A title becomes a heading one level under the heading it follows. A callout before the first H2 keeps its plain title, because a heading there would skip a level.
- **Both page wrappers.** About half the pages name their main area `main`, not `main-content`. Calm covers both; no id changes.

## Erin's decisions, 23 December 2026

- Fix the `/news` month links.
- Keep the two-line headline cut on `/news` as a permanent exception.
- Fix the chart labels now.
- Record in `CLAUDE.md` that the homepage weekly lists keep usernames.

## Checks for each pull request

- `npm test` and `npm run test:pages` pass, or the pull request names what fails and why.
- Text, links and ids match `origin/main`, apart from page history.
- Each page at 390px and 1366px: no new sideways scroll or cut-off text, and no text off the size list.
- Pages outside the section look the same as before.

## Calls Claude made

- The order, and the small-panel rule.
- "Last updated" does not move for a change of style. Page history records it.

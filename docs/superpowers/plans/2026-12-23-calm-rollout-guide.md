# Calm on the guide pages: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task.

**Goal:** Show all 31 guide pages in the Calm style, with every other page unchanged.

**Architecture:** `public/css/calm.css` stays the one stylesheet, loaded last under `<body class="calm">`. Its scope widens from `#main-content` to `:is(#main-content, #main)`, and it gains rules for the guide's components.

**Tech stack:** Static HTML and CSS, `node --test`, Playwright page checks.

**Spec:** `docs/superpowers/specs/2026-12-23-calm-rollout-design.md`

## Global constraints

- Font sizes: 16, 18, 19, 20, 23, 25, 30, 32, 44px. Gaps: 0, 8, 12, 20, 24, 40, 64px. Heading weight 700.
- No change to words, links, ids, colors or fonts, except page history, the style guide and `CLAUDE.md`.
- No push, pull request or merge without Erin's yes. No session link in commits.

## Review focus

- Tables at 390px and 1366px with larger text: no sideways scroll, no word cut.
- Folded parts (source lists, templates, the escalation steps): open text is on the size list too.
- Old links to a callout or a section still land.
- "On this page" lists the same entries as before. One page differs: `/guide/nvc/dq` has two sections, so its list also shows H3s, and callout titles now count.
- Warnings still show an edge in print.

## Task 1: The section list, scope and components

**Files:** modify `test/calm.test.js`, `public/css/calm.css`, `test/pages/pages.spec.mjs`, `test/pages/checks.mjs`.

**Produces:** in `calm.test.js`, `const onCalm = (f) => f === 'data/dashboard.html' || /^guide(\/|\.html$)/.test(f)`. In `checks.mjs`, `export function textSizes()`, which returns `{ check: 'text-size', where, detail }` for visible HTML text on a `body.calm` page that is not a listed size.

- [x] Change the page test to compare the pages that load `calm.css` with `pages.filter(onCalm)`. Add a test that every stylesheet link uses one `?v=` value. Run it: fails, 30 pages missing.
- [x] Add `textSizes()` and run it with the other checks, with folded parts opened. Text in chart drawings is exempt.
- [x] Widen the scope and add the component rules.

## Task 2: The pages

**Files:** modify `public/guide.html` and `public/guide/**/*.html`.

- [x] On 30 pages, add the stylesheet last and the `calm` class. Bump the version on the two trial pages.
- [x] Turn callout titles into headings by the spec's rule, and move headings inside a callout down to fit.
- [x] Add one page history entry per page.
- [x] Compare text, links and ids with `origin/main`: identical apart from history.
- [x] Look at every page at both widths. Fix what the checks can't see.
- [x] Run `npm test` and the page checks. Commit.

## Task 3: The rules

**Files:** modify `docs/style-guide.md`, `CLAUDE.md`, `test/pages/known-issues.mjs`.

- [x] Style guide: sizes, gaps and callout looks for pages on Calm, and which sections still wait.
- [x] `CLAUDE.md`: homepage weekly lists keep usernames.
- [x] Known issues: limit the passport entry to phone; mark the `/news` headline cut permanent.
- [x] Run `npm test`. Commit.

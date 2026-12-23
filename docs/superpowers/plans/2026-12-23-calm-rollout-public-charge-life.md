# Calm on Public charge and Life in the USA: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task.

**Goal:** Show the 9 Public charge pages and 8 Life pages in the Calm style, with every other page unchanged.

**Architecture:** Same as the guide pages (#554): `calm.css` last, `calm` body class, callout titles as headings. `calm.css` gains rules for the parts only these pages use: the statement builder's form, the email templates, the maps and the community cards.

**Tech stack:** Static HTML and CSS, `node --test`, Playwright page checks.

**Spec:** `docs/superpowers/specs/2026-12-23-calm-rollout-design.md`

## Global constraints

- Font sizes: 16, 18, 19, 20, 23, 25, 30, 32, 44px. Gaps: 0, 8, 12, 20, 24, 40, 64px. Heading weight 700.
- No change to words, links or ids, except page history and averages that should be medians.
- No two warnings back to back.
- No push, pull request or merge without Erin's yes.

## Review focus

- The statement builder: each choice still shows and hides its boxes, and the finished statement still copies and prints.
- Maps and tables at 320px and 390px: no sideways scroll.
- Old links to a callout or a section still land.
- "On this page" lists the same entries as before, except on two short pages where callout titles now count: `/life/citizenship` and the statement builder.
- Guide pages and the dashboard look the same as before. One gains: `/guide/delayed-i130/mandamus` had 13.6px gaps and underlined headings, and now matches the other guide pages.

## Tasks

- [x] `test/calm.test.js`: add the two sections to `onCalm`. Run it: fails, 17 pages missing.
- [x] Convert the 17 pages. Bump `?v=` on every page that loads `calm.css`.
- [x] Add the component rules. Fix the two pairs of warnings on `/life/visiting-the-uk`.
- [x] Add a page history entry for each page, or on `/public-charge` for the pages that share its history.
- [x] Compare text, links and ids with `origin/main`. Check 320, 390 and 1366px, print, and axe. Look at every page.
- [x] Style guide: add the two sections to the list. Run `npm test` and the page checks. Commit.

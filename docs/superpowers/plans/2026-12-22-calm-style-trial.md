# Calm style trial implementation plan

> **For agentic workers:** use superpowers:executing-plans to work through this plan.

**Goal:** Show the I-864 page and the dashboard in the Calm style, with every other page unchanged.

**Architecture:** One stylesheet, `public/css/calm.css`, loaded last on two pages and scoped under `body.calm #main-content` and `body.calm .srail`. It resets the shared size and gap variables, then corrects the rules that ignore them.

**Spec:** `docs/superpowers/specs/2026-12-22-calm-style-design.md`

## Global constraints

- Font sizes: 16, 18, 19, 20, 23, 25, 30, 32, 44px. Gaps: 8, 12, 20, 24, 40, 64px. Weight 700 for headings.
- Text inside chart drawings keeps its size.
- No change to colors, fonts, header, footer, figures or data.
- No push, PR or merge without Erin's yes.

## Review focus

- Long unbroken links on a phone: they wrap, with no sideways scroll.
- Tables at 390px: rows stack and keep their column labels.
- Old links to a callout's anchor: they still land.
- JavaScript off or data unavailable: dashboard text stays readable.
- Print: warnings keep a visible edge.

## Task 1: Style on both pages (first PR)

**Files:** create `public/css/calm.css` and `test/calm.test.js`; modify `public/guide/nvc/financial.html` and `public/data/dashboard.html`.

- [x] Write `test/calm.test.js`: only the two pages load `calm.css`, it is their last stylesheet, and their body has class `calm`; every rule starts with `body.calm`; every font size, margin, gap and padding uses a listed value.
- [x] Run `node --test test/calm.test.js`. Expected: fail, no such file.
- [x] Write the stylesheet and add it to the two pages.
- [x] On the I-864 page, turn each callout title into an H3 and the heading inside a callout into an H4. Change no words or ids.
- [x] Run `npm test` and `npm run lint`. Expected: no failures.
- [x] Compare text and ids with `origin/main`. Expected: identical.
- [x] Check both pages at 390px and 1366px, then focus, 200% zoom and print. Check three other pages are unchanged.
- [x] Commit.

## Task 2: Shorter I-864 copy (second PR, after Erin has seen Task 1)

**Files:** modify `public/guide/nvc/financial.html`.

- [x] Replace "see the transcript box under Step 5": that callout is no longer a box.
- [x] List every rule, exception, figure, date and source on the page.
- [x] Rewrite to 40 words a paragraph at most, and move court quotes to Notes.
- [x] Check each listed item is still there or linked, and check changed wording against the old wording. No claim changed, so the sources were not opened again and "Last reviewed" stays as it was.
- [x] Update "Last updated" and the page history. Build the workbook. Run `npm test`.
- [x] Commit.

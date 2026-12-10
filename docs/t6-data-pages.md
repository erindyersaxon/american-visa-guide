# T6: data pages onto one header (audited 10 December 2026)

The task as written: move the data pages onto the `guide-article` header and dates, keep the left sidebar (D1), and clear the inline styles.

## What the audit found

- **The headers already match on screen.** All 12 pages carry the left sidebar (`has-snav`), a breadcrumb, an H1 and the `page-dates` line under it (T14 added the dates). Side by side at 1280px, `/data/interview-letters` (`dsx-hero`) and `/data/how-long` (`guide-article`) differ in two ways: the topic pages show a "From members" or "From official reports" tag above the H1, and their H1 is larger (`dsx-h1`, 32 to 52px, which a test pins so topic pages match the `/data` landing heading).
- **The markup differs.** 10 topic pages wrap the header in `<section class="hero-section dsx-hero"><div class="container">`; `/data/how-long` uses `<main class="guide-article">` and `<header class="article-header">`; `/data` uses `page-hero-h1`.
- **Inline styles: 57, down from 71.** 27 are on `/data/wait-times` (the two calculators), 8 on interview-letters, 6 on uk-born, 5 on i130-us, 4 on family-visas, and 1 or 2 elsewhere. 10 of the 57 are the same skip link, styled inline on every topic page.
- **Three pages carry their own `<style>` block:** escalations (36 lines), methodology (23) and tracker-vs-uscis (39).

## Options

- **(a) Full migration.** Put the 10 topic pages on `guide-article` and `article-header`, load `guide-article.css` before `readability.css`, and bring the tag and the snapshot line into the article header. The H1 drops to the article size unless `dsx-h1` stays, and the test that pins the landing-page heading size has to change with it. Every page's header shifts a few pixels; nothing a reader would call new. About a session, with a screenshot check of all 12 pages.
- **(b) Clean-up only.** Keep the `dsx-hero` header, since it already reads the same. Replace the 10 inline skip links with the site's `skip-link` class; move the wait-times calculator and other inline styles into `data-section.css` classes; move the three `<style>` blocks into the same file. Nothing changes on screen. Record in the task log that the header stays `dsx-hero` by decision.

## Recommendation

(b). The reader-facing goal of T6 (one look, dates under the H1, left sidebar) is already met; (a) changes markup for no visible gain and undoes a heading size you settled in the data critique. (b) clears the inline styles, which is the part that still costs maintenance.

## Applied 10 December 2026 (option b)

- Skip link: the 10 topic pages use the shared `skip-link` class from `nav.css` in place of an inline-styled `skip-to-main`. The old focus rule left `data-section.css`. The test that checked it now checks every data page uses `skip-link` and that `nav.css` shows it on focus.
- Inline styles: 0 left on the data pages (57 before). Spacing uses `dsx-mt-4`, `dsx-mt-5`, `dsx-mb-3`, `dsx-mb-5`, `dsx-m-0` and `trend-note--lead`; the skeleton rows take `display: block` from `.skel--row`; the wait-times calculators use `calc-*` classes. The two passport calculator labels gain `for` attributes.
- Style blocks: the escalations, methodology and tracker-vs-uscis blocks moved to `data-section.css` (Part 3), still scoped to `.esc`, `.dmeth` and `.tvu`. The duplicate `.dsx-h1 em` rule went, and the reduced-motion rule now covers `.tvu` and `.esc` only, not the whole page.
- `data-section.css?v=20261210t6` on all 11 pages that load it.
- Checks: full-page screenshots of all 12 data pages at 1280px and 390px match `main` pixel for pixel. The passport calculator returns a result; the skip link appears on the first Tab.

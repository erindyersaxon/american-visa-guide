# Calm style: design for a two-page trial

Status: approved by Erin, 22 December 2026.

## Why

Erin finds some of the site too compacted and its visual style not disciplined enough. Anything new must be clear and easy to read.

Measured on the live site on 22 December 2026, at 1366px wide:

- H1 and H2 use weight 800 with letters pulled 3% closer together.
- On `/guide/nvc/financial`, body text is 19px, paragraphs sit 12px apart, and an H2 is 22px.
- The same page has 29 paragraphs or list items over 40 words, and nine callouts.
- An H1 is 38px on that page and 52px on `/data/dashboard`. An H2 is 22px and 34px.
- The CSS and HTML write font size 112 different ways.

## Approaches

| Approach | Trade-off |
|---|---|
| **Calm public service (Erin's choice)** | Works on guide and data pages. Least personality. |
| Editorial handbook | Warmer. The narrow column leaves less room for tables and charts. |
| Step-by-step workbook | Clearest actions. Most rewriting, and it folds away rules that must stay open. |

## Goals

- One set of sizes and gaps on both trial pages.
- Headings a reader can scan, and a visible break between ideas.
- Shorter copy on the I-864 page with no rule, exception or source lost.

## Not in the trial

- Other pages. They must look exactly as they do now.
- Colors, fonts, the logo, the header, the footer or the homepage banner.
- Chart designs, figures or data.
- New design tools or packages.

## The style

### Sizes

| Use | Phone | From 800px | Weight |
|---|---|---|---|
| H1 | 30px | 44px | 700 |
| H2 | 25px | 32px | 700 |
| H3 | 20px | 23px | 700 |
| Lead paragraph | 20px | 23px | 400 |
| Body, lists, tables | 18px | 19px | 400 |
| Dates, captions, notes, side lists | 16px | 16px | 400 |

- Letter spacing is normal everywhere.
- Large figures on the dashboard use the H2 size.
- Text inside chart drawings keeps its own sizes. It is the one exception.

### Gaps

Use 8, 12, 20, 24, 40 or 64px only.

- 64px before an H2, 40px before an H3, 12px after an H3.
- 20px between paragraphs, 8px between list items.
- Body text runs to 66 characters a line at most.

### Boxes

- Information and good news become normal text under an H3.
- A warning is an H3 and text with a 6px amber rule on the left. An alert uses a red rule. Neither has a background.
- The mockup showed the warning in red. Amber keeps red for rules that refuse cases now, as the style guide says.
- Two warnings never sit back to back.
- Dashboard figures sit in open columns with no card borders.
- Role tags keep their colors, their words and their 16px text.

## The I-864 page

- Edit the whole page, not only the section in the mockup.
- Aim for 40 words a paragraph at most. A list of three or more items becomes a list.
- Every rule, exception, London warning, figure, date and source on the page today stays, or moves to a page it links to. The PR lists anything moved.
- Court quotes and source detail go in Notes at the bottom.
- Existing anchor ids keep working. The page has no action list; build the workbook and check that it still matches the guide.
- Check changed wording against its source. Move "Last reviewed" only if the whole page is checked.
- Record the change in the page history as an update.

## The dashboard

- Change the style only. Words and figures stay the same.
- Charts keep their colors and labels.

## How it gets built

- Add one stylesheet, `public/css/calm.css`, loaded last on the two pages only. Its rules apply under `<body class="calm">`.
- Set the sizes and gaps there once, as named values. No page sets its own.
- Work on a branch from `origin/main`, in its own worktree.
- Open two PRs: the style on both pages first, then the I-864 copy. Erin can then judge look and wording separately.
- Ask before each push, PR and merge.

## Checks

- `npm test` and `npm run lint` pass, or earlier failures are named. Lint has no rules set up today.
- A new test fails if `calm.css` uses a size or gap outside the lists.
- Compare both pages before and after at 390px and 1366px: no overlap, clipping or sideways scroll.
- Check three pages outside the trial to confirm they have not changed.
- Check contrast, keyboard focus, 200% zoom and print.

## After the trial

If Erin likes both pages, move the values into `tokens.css`, update the style guide and roll out one section at a time. That needs its own plan. If not, remove one stylesheet and one body class.

## Calls Claude made

- The sizes and gaps, taken from the mockup.
- Amber, not red, for warnings.
- Two PRs instead of one.
- Trialing the dashboard as well, because it is the hardest page for this style.

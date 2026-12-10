# T10: the folded sections

Review of every `<details>` block on 10 December 2026, against the style guide (section 5): fold only source lists, worked examples, templates and page history, and keep open any rule the reader must see.

50 blocks on 30 pages. `/life` lost its accordions in T8.

## Keep folded (38)

| Kind | Blocks | Where |
|---|---|---|
| A chart's figures as a table ("Show the numbers", "Show … as a table") | 16 | data: escalations 3, family-visas 3, i130-us 3, interview-letters 1, tracker-vs-uscis 4, uk-born 1; naturalization/test 1 (all questions as a list) |
| Method notes ("How we calculated these figures") | 2 | data/family-visas, data/i130-us |
| Source lists | 10 | guide: 221g, administrative-processing, delayed-i130, mandamus, domicile, i130/rfe, interview/prepare, interview/reinterview; tools/green-sheet; public-charge/sources (published authorities) |
| Page history | 2 | public-charge, public-charge/sources |
| Templates | 2 | public-charge/template (adult, child) |
| Worked examples and background | 2 | public-charge/questions `#london-account` (one member's interview), public-charge/sources `#timeline` (how the worksheet, training and cable arrived) |
| Tool sections the reader picks from | 4 | tools/checklist-i130, one per relationship |

## Open (12)

These hold rules or preparation the reader acts on.

| Page | Block | Words | Why open |
|---|---|---|---|
| guide/i130 | If your US domicile has lapsed | 61 | What the petitioner must do, and the rule that they may travel with the beneficiary but not follow later |
| guide/nvc | If the petitioner lives abroad | 23 | What to upload |
| guide/waiting | If you are re-establishing domicile | 31 | What CEAC must show by now |
| guide/interview-letter | If you are re-establishing domicile | 21 | The deadline: live in the US by the beneficiary's entry |
| guide/after-interview | If you are re-establishing domicile | 29 | Same deadline, planned against the last entry date |
| public-charge | `#dependents` | 107 | Who the questionnaire counts, which differs from the I-864 |
| public-charge/evidence | `#self-employed` | 207 | Extra documents: 12 months of statements, registration, proof of trading |
| public-charge/sponsors | `#joint-sponsor` | 432 | Questions you answer for an absent joint sponsor |
| public-charge/sponsors | `#credit-check` | 171 | The new Part 8 credit authorization each sponsor signs |
| public-charge/sponsors | `#gross-net` | 75 | Have both figures; quoting the wrong one reads as a contradiction |
| public-charge/sponsors | `#i864-citizenship` | 210 | The November 2026 memo: breaking the I-864 can cost a sponsor's naturalization |
| public-charge/questions | `#asked` | 605 | The 20 questions to answer on paper before the interview |

How:

- **Guide domicile lines** are one or two sentences under a role line in "Do this first". Each becomes a short paragraph in place, led by its condition in bold: "**If your US domicile has lapsed:** Write a dated plan…". No heading, so the rail does not change.
- **Public charge blocks** become H3 sections under the heading they sit beneath, keeping their ids so existing links still land. Headings drop the "In detail:" prefix: "Who counts as a dependent", "If anyone is self-employed", "What posts ask about a joint sponsor", "The I-864 credit check", "Income before and after tax", "The I-864 promise and a sponsor's own citizenship", "The written questionnaire posts issue (20 questions)".
- No other wording changes. Each page gets a history line.
- A test checks that every `<details>` outside the tools sits in one of the kept kinds: a `sources` or history id, a template, a "Show" table, a method note, or the two named examples.

## Decision for Erin

1. Open the 12 as listed. Recommendation: yes.
2. The two "How we calculated these figures" notes. (a) Keep them folded as method notes, like a source list (recommended). (b) Open them.

## Also found

`test/homepage.test.js` "stage lines carry the agreed wording" (#273) has failed since the 7 December data update. The test expects "74 days (as of 30 November 2026)"; the home page now says "as of 7 December 2026", and the figure is still 74 days. The test could check for the wording with any as-of date. That fix would clear one of the two baseline failures; the other (`workbook-build`) fails because `exceljs` is not installed here.

## Applied (10 December 2026)

Erin approved the 12, kept both method notes folded, and asked for the test fix.

- **Guide:** the 5 domicile notes are now `<p class="topic-more">` paragraphs led by the condition in bold. `stage.css` drops the `summary` rules (`?v=20261210t10` on 44 pages). The workbook text for these rows is unchanged, because the extractor already joined summary and detail with a colon.
- **Public charge:** the 7 blocks are headings that keep their ids. Heading levels follow the page outline, so "Who counts as a dependent" is an H3 under "The five factors" and the other six are H2s: evidence and questions have no H2 to sit under, and the sponsor summaries were H2s already. An H3 there would skip a level and fail test (b). The six H2s now appear in the "On this page" rail.
- **History:** a line on guide i130, nvc, interview-letter and after-interview, which also adds "What changed" to their date lines; a sentence on guide waiting; one entry on the public charge overview, whose history covers the section.
- **Tests:** (f) in `test/style-rules.test.js` fails on a fold of any other kind (checked by restoring the old `guide/nvc.html`). `test/homepage.test.js` #273 accepts any figure and as-of date. `test/fixtures/stage-ids.json` adds the 4 new `page-history` ids.
- `npm test`: 579 pass, 1 skipped, 1 fails. The failure is `workbook-build`, which needs `exceljs` and failed before this change.

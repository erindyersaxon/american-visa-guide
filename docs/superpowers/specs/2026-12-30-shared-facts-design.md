# Shared facts: type a fee or NVC date once

Date: 30 December 2026. Status: waiting for Erin's approval.

## Why

Fees and NVC dates are typed separately on many pages. 37 of the 143 entries in the corrections log involved more than one page. NVC posts new figures every week, and the sentences that quote them are edited by hand on five pages.

## Goals

- Type each fee once, and record each NVC update once.
- One command updates every page that uses the figure.
- A test fails if a page and the stored figure differ.
- Erin sees every change in a pull request before it goes live.

## Not in this project

- Fetching figures from government sites, or publishing without review.
- Member medians and chart snapshots, which have their own refresh.
- A public freshness page. The facts file will hold what it needs later.
- Any visible change to a page. The marks can't be seen.

## Approaches

1. **Fill the figures (Erin's choice, 30 December 2026).** Each figure is marked inside the sentence, and a command replaces what is in the mark. Wording stays Erin's. The cost is marking each figure once.
2. **Fill whole sentences.** Identical wording everywhere, but pages lose wording that suits them.
3. **Only add a check.** Quickest, but the typing stays.

Filling figures in the reader's browser was ruled out: they would be missing without JavaScript, and changes would not show in a pull request.

## How it works

### The stored figures

- **Fees:** a new file, `data/facts.json`. Each fee has a name, amount, currency, official source link, the date it took effect if known, and the date Erin last checked it.
- **NVC dates:** the existing `data/official-stats/nvc_timeframes.csv` stays the only record. `npm run nvc:record` still adds to it.
- **Worked out, never typed:** the $680 total, days behind, and "about 11 weeks".

### The marks

    As of <time data-fact="nvc.asof" datetime="2026-12-28">28 December 2026</time>, NVC was
    reviewing documents submitted on <span data-fact="nvc.review.date">10 October</span>

The checklist lists in `public/js` use the same marks, because their text is also written into pages and the workbook.

### The command

`npm run facts` does this, and `npm run nvc:record` runs it at the end:

1. Replaces the contents of every mark.
2. On each page where a figure changed, sets "Last updated" and adds a history entry with the old and new figure. It is worded as an update, because a new fee or date is not a correction.
3. Updates the page's sitemap date.
4. Rebuilds the lists and contents boxes that repeat a changed figure. After an NVC update, also refills the "at today's pace" estimate with the existing chart refresh (`refresh.mjs --fill`).
5. Prints the sentences that need Erin's judgment.

`npm run facts -- --check` reports what would change and writes nothing. Running the command twice changes nothing the second time.

It never changes "Last reviewed", old history entries, news, the corrections log or member quotes. It does not run during a deploy.

### Sentences left to Erin

A mark can carry `data-fact-review`. The command lists these when the figure behind them changes, and does not edit them. Examples: "NVC, 3 to 4 months" on /data/how-long, and the comparison with earlier weeks on /guide/nvc.

## What is covered

| Figure | Where |
|---|---|
| I-130, online and paper | Before you file the I-130, process summary |
| NVC visa fee and Affidavit of Support fee | NVC stage, Before you file the I-130, process summary |
| USCIS Immigrant Fee | After the interview, US entry, Life in the USA, Before you file the I-130, process summary, master checklist |
| N-400: online, paper, reduced | File Form N-400, naturalization checklist |
| ACRO certificate | Waiting, NVC checklist, process summary |
| Adult medical, by age | Medical, medical checklist, process summary |
| NVC case creation, document review, inquiries | Dashboard, wait times, how long, NVC stage, DQ |

Left alone: the NEXUS fee ($120), the clinic's £70 tests, UK travel document fees, what members paid, and sample text.

The link `#sec-uscis-immigrant-fee-235` keeps its name if the fee changes, so saved links still work.

## Checks

- Every mark names a stored figure, and its contents match.
- Every stored fee has a source link and a checked date.
- A covered amount typed without a mark fails, unless it is on a short list of exceptions with a reason.
- A trial fee change updates every page that uses it and nothing else.
- Page text is the same before and after the marks are added.
- The existing tests, page checks and workbook build still pass.

## Delivery

Two pull requests: fees first, then NVC dates. The first changes no figures. Adding invisible marks gets no page history entry, because nothing a reader sees has changed. This is a call for Erin to confirm, since CLAUDE.md says to record every change.

Checked dates start from each page's existing source dates. A fee with no recorded check is checked against its official source first.

Left to the builder: file and function names inside the script, and how the lists in `public/js` store the marks.

# One statistical standard for the site and Zenodo: design

Date: 19 December 2026
Status: approved by Erin on 19 December 2026. PR 1 is live (PR 468).

**Curve dropped, later on 19 December 2026.** Erin: letters go out on set days, and a DQ date rarely misses a drop. A curve by days since DQ suggests letters trickle out. The site and Zenodo give the middle wait at each drop instead. Everything below about the curve, its band and "do not quote" is history.

**Trial for PR 2, later on 19 December 2026.** Where it differs from the text below, the trial wins:

- **The margin for the 86 days is 69 to 96 days, not 71 to 97.** Removing any one batch gives 76 to 92.5. The first figure came from a calculation that included the 7 members with no letter logged. The published 86 days covers only the 57 who finished, so its margin must too.
- **The curve was recalculated** without the load dates. By day 90, the January to March 2026 share is 65% (63 members), with a band of 56 to 70% and a margin of 31 to 98%. It still can't be quoted.
- **A share of 100% can look certain when it isn't.** By day 120 that group shows 100%, but the band is 89 to 100%. So 0% and 100% are always marked "do not quote", because they have no margin.
- **The old workbook's submission times are not needed.** Using them moves the day 90 share from 65% to 64%. So the database does not change, and the first submission dates from Fillout are not copied.
- **Changed after the PR 2 review:** a percentage from fewer than 30 members is marked "do not quote", which rules out the whole April to June 2025 group (28 members). The curve never falls below the share that later steps prove. The batch check needs 5 groups, so it can't show one batch or one member. Only form entries count as proof that a member was still waiting on the day they submitted.
- **Joining after a letter (Erin, 19 December 2026):** this does not change any wait, so we don't list it as a weakness of the waits. It can only affect the curve, which is a share of members, when people still waiting haven't joined.

Figures: test calculations on 19 December 2026. The build must recalculate them.

## The idea in plain words

We tell readers what our members experienced, how sure we are, and who is missing. We never present it as a forecast or as a figure for all of London.

The site and Zenodo follow the same rules. The site explains them in everyday words. Zenodo gives a scientist enough detail to check or challenge them.

## Who this is for

- **A family reading the site** should understand each figure without knowing any statistics.
- **A scientist reading Zenodo** should find every rule, assumption and weakness stated before they have to ask.

## What readers will see

> **DQ to interview letter: 86 days**
> Half of these members had their letter within 86 days. The middle half waited 71 to 96 days.
> **Margin: 69 to 96 days.** London sends letters in batches, and only 7 batches are behind this figure, so treat it as approximate.
> **Who is included:** 57 members DQ'd from 14 January to 14 April 2026. Another 7 have no letter logged. We don't know if they are still waiting.
> **This is not a forecast.** Members have reported no regular batch since 14 July 2026.

Under it, a rising line for each quarter shows the share of members who had a letter by each day after DQ. A shaded band shows how far missing updates could move the line.

Words we use on the site: "margin", "middle half", "members we can't account for". Words we keep for Zenodo: "confidence interval", "Kaplan-Meier", "censored", "bootstrap".

## The rules

| # | Plain rule (site) | Technical rule (Zenodo) |
|---|---|---|
| 1 | Every figure is an official count, a member report or our estimate, and says which. | Three evidence classes, never combined in one statistic. |
| 2 | Member figures describe our members, not everyone at London. | Self-selected sample. No weighting, and no claim about all London cases. |
| 3 | We show the middle wait, the middle half and the number of members. | Median and quartiles, linear interpolation. No means for waits. |
| 4 | We show a margin, based on how many letter batches we have. | 95% percentile interval from a cluster bootstrap. See "Margins". |
| 5 | We say who is missing. | Publish still waiting, unaccounted for, and left out by a length limit. |
| 6 | For the letter wait, we show the share who had one by each day. | One minus the Kaplan-Meier estimate, with worst-case bounds. See "Curves". |
| 7 | We label figures from fewer than 30 members. Under 10, we leave out the middle half and the margin. The download leaves out the median too. | Project rules for waits. NCHS suppresses proportions based on fewer than 30 cases but sets no threshold for medians or percentiles, so we flag instead. |
| 8 | We don't quote a percentage when its margin is 30 points wide or more. | From the NCHS standard: suppress at a width of 30 points or more, or at 5 to 30 points if the width is over 130% of the estimate. Applied to our bootstrap interval; NCHS uses Clopper-Pearson. |
| 9 | We leave out unusually long gaps and say how many. | Fixed limits by step. Some long gaps may be real, so they are not all called errors. |
| 10 | We only say a wait changed if the data can support it. | Report an interval for the difference. Overlapping or separate margins are not used as a test. |
| 11 | We check our estimates against what happened. | Publish the backtest error with each estimate. |
| 12 | We record every change to these rules. | Numbered methods version in each deposit. |

## Curves

**Use:** DQ to interview letter only, by quarter of DQ. The other steps have few people waiting, or a missing date that usually means nobody logged it.

**Calculation:** a member with a letter counts on the day it came. A member with no letter counts as waiting until the last date we have for their record, then drops out of the calculation. For imported records, that is the last step they reported, not the load date.

**The weakness we must show.** For imported records, we don't know when the member last updated us. On 13 May 2026, 144 records were loaded in one import and share one timestamp. Of the 7 January to March members with no letter logged, 5 are in that group. So each curve also gets a band that does not rely on those dates:

- **Low:** none of the unaccounted-for members had a letter by that day.
- **High:** all of them did.

This table is from the first test, which used the load dates. Recalculate it with the rule above. For January to March 2026, the 80% check below still passes, because at most 7 of 61 members are unaccounted for.

| DQ'd in | Members | By day 60 (low to high) | By day 90 | By day 120 |
|---|---|---|---|---|
| April to June 2025 | 28 | 89% | 96% | 96% |
| July to September 2025 | 38 | 87% | 97% | 97% |
| October to December 2025 | 55 | 13 to 15% | 93 to 95% | 96 to 98% |
| January to March 2026 | 61 | 3 to 15% | 57 to 69% | 89 to 100% |

**When we show a point:** the group has at least 10 members, and we can account for at least 80% of them at that day. April to June 2026 fails, at 56% by day 90, so it gets a sentence and no curve.

**Points we can't quote:** where rule 8 applies, the line is dashed, labelled "not reliable enough to quote", and the percentage is left out of the text. The download marks the point `do_not_quote`. In the test, that rules out day 60 for July to September 2025, and days 60 and 90 for January to March 2026. The other day 60 and day 90 points pass. Under the chart, a small table gives the members we can account for at days 30, 60, 90 and 120.

**Privacy:** publish points every 10 days, never the exact days, because each exact day can be one member's wait.

## Margins

People in one letter batch are not independent: one London decision sets the date for all of them. Treating them as independent makes the margin too narrow.

- Redraw whole letter batches at random, 5,000 times with a fixed seed, and take the middle 95% of results. A batch is the site's existing definition: letters no more than two days apart. Members with no letter are redrawn one by one.
- Use letter batches for every step that starts at the letter or depends on it. Use members for the NVC steps. Use interview dates for interview to passport.
- Show the number of batches. With fewer than 5, show no margin. With fewer than 10, call it approximate, because this method can be too narrow with few groups. **Every current letter figure has fewer than 10.** NCHS also sends proportions with fewer than 8 degrees of freedom for expert review. With 6 or 7 batches, ours would be in that position.
- Show no margin where the estimate is 0% or 100%, because the method would wrongly return no uncertainty.
- Zenodo also gets a check that needs no probability theory: the lowest and highest result after removing each batch in turn.

| Figure | Result | Margin | Removing any one batch |
|---|---|---|---|
| Median, DQ'd 14 January to 14 April 2026 | 86 days | 69 to 96 | 76 to 92.5 |
| Letter within 90 days, DQ'd January to March 2026 | 63% | 11 to 98% | 53 to 73% |

**So the median stays the headline, and the 90-day share does not become one.** A margin of 11 to 98% says almost nothing, and at 87 points wide it fails the NCHS limit of 30. One batch falls just before or after day 90 and swings it. The share appears on the curve, where its band and margin can be seen.

A margin covers chance only. It does not cover who chose to join, wrong dates or missing updates.

## What a critic will ask

| Challenge | Our answer, stated up front |
|---|---|
| Are members typical of London cases? | Unknown. We make no claim about all cases. |
| Can people join after they get a letter? | Yes. Members can add dates at any stage, and they do report while still waiting: 12 members DQ'd since 15 April 2026 are in the data with no letter yet. We have no evidence that this makes waits look shorter or longer. In a small check of 29 form members with letters since 9 May 2026, the middle wait was 96 days for the 6 first recorded before their letter and 95 days for the 23 first recorded on or after that day. That is too few to settle it, and 11 of the 23 were first recorded nine days after the 29 May letters, probably as one batch. So we say what we can't rule out and show who is missing. |
| Do people who stop updating differ from the rest? | Possibly. The curve assumes not. The low to high band drops that assumption. |
| Where did the records come from? | The form, posts read in the Track My Visa Discord, and earlier form entries that Erin cleaned in a spreadsheet and loaded in bulk. **The import is not disclosed today.** It is 148 of 279 London records. |
| Are the margins too narrow? | They may be, with so few batches. We give the number and the batch check. |
| Were the rules chosen after seeing the data? | Yes, this time. We say so. Rules are fixed from this version, and changes are logged. |
| Can I reproduce it? | The code is public and the seed is fixed. Individual records stay private, so outsiders can check the code and totals but not rerun it on the records. |

## Corrections and fixes included

1. Methodology page and README: disclose the import. This is a correction, since both describe only the form and Discord posts.
2. Publish the members we can't account for beside the letter figure.
3. Stop calling every long gap an entry error. The 90-day limit on paying fees leaves out 8 cases, and some may be real.
4. Describe the 30-member rule as our own.
5. Zenodo outcomes: combine visa pause (3), denied (2) and public charge (1) into one row of 6. Earlier versions stay public on Zenodo, so this protects future versions only.
6. Individual rows in the public repository: done in PR 467 on 19 December 2026. Four files of coded rows were replaced with totals. Zenodo was not affected: its export has held totals only since the first version.

## Approaches considered

- **Wording only.** Quick, but two sets of rules would drift apart again.
- **One standard, with curves and margins (chosen by Erin).** One set of rules, checked by tests.
- **Regression or forecasting models.** Left out: 6 or 7 batches in a group can't support them.
- **Percentages or a low and high case instead of curves.** Both are kept, inside the curve.

## How it fits together

- `scripts/fair/methods.mjs`: the rules, each with an id, plain text, technical text and version. It imports limits from `api/_lib/phases.js`, so a number is written once.
- `api/_lib/uncertainty.js`: curve, band, margins and batch check. No new libraries.
- `/data/methodology`: the plain rules first, then the detail. A test fails if a rule differs from `methods.mjs`.
- `/data/wait-times`, `/data/interview-letters` and the dashboard: the margin, the missing members and the curve, with a text table for the chart.
- Zenodo: `METHODS.md` from the same rules, new `letter_wait_curve.csv` and `method_checks.csv`, new margin and missing-member columns, and dictionary entries.

**Tests:** known textbook curve, all finished, nobody finished, tied days, one batch, fixed-seed repeat, and page text matching the rules. Check the curve and margins once against an independent tool, such as R's `survival` package, and record the result.

**Order:** (1) rules, disclosure and fixes; (2) calculations and Zenodo files; (3) site display. One PR each, reviewed by Erin.

## Not included

- Any claim or forecast for all of London.
- Publishing individual records.
- Publishing a Zenodo version. That happens only when Erin asks.
- The "I'm still waiting" form option. It is the best next step, because it would give real last-confirmed dates. Our database keeps only each member's latest submission date. The connected Fillout database has kept every submission since 9 May 2026, so first dates can be copied from there.

## Source of the imported records

**Corrected later on 19 December 2026:** these 148 records came from the Google form and spreadsheet AVG used before it moved to Fillout in May 2026. They did not come through Fillout. Erin cleaned and anonymized them in a spreadsheet, which was loaded in bulk. So they are self-reported, like the rest of the form data, and not copied from posts.

Draft disclosure for the methodology page and README:

> The published wording is in `scripts/fair/methods.mjs` (`importNote`).

**Original submission times: Erin chose on 19 December 2026 to go on without them.**

- **Where we looked:** Supabase has no Fillout submission ID on any of the 148 imported rows. The connected Fillout database starts on 9 May 2026, four days before the bulk load. Erin then shared the old workbook. It has 138 timed Google Form submissions, from 16 March to 22 September 2026, covering 42 of the 148 records by username.
- **What is affected:** 7 imported members have a DQ date and no letter or later step. For members with a letter, the curve uses the DQ and letter dates, so the submission time is not needed.
- **What we do:** 3 of those 7 have a timed submission in the old workbook, so PR 2 uses it. For the rest, the last step they reported is the last date we know they were waiting. This is cautious, because they may have waited longer. The technical notes say so.
- **From now on:** copy each member's first submission date from Fillout, which has kept every submission since 9 May 2026. Log that as a numbered migration.

The counts must be refreshed when this is published.

## References

Checked on 19 December 2026. "Record" means the title, authors, volume and pages. "Abstract" means we read the abstract, not the paper.

| Reference | What we use it for | Checked |
|---|---|---|
| Parker et al. (2017), *Vital and Health Statistics*, Series 2, No. 175 | Rule 8, the 30-case context and the fewer-than-8 review point. It says it sets no specific thresholds for rates, percentiles or means. | Read in the report (standards, pages 2 to 5) |
| Kaplan and Meier (1958), *Journal of the American Statistical Association*, 53(282), 457-481 | The curve | Record |
| Field and Welsh (2007), *Journal of the Royal Statistical Society, Series B*, 69(3), 369-390 | Redrawing whole batches. The theory concerns variance estimates, so it supports the approach and not the accuracy of our margins with 6 or 7 batches. | Record and abstract |
| Cameron, Gelbach and Miller (2008), *Review of Economics and Statistics*, 90(3), 414-427 | The warning that 5 to 30 groups is few. Their fix is for regression, so we don't use it for a median or a curve. | Record and abstract |

Cite the papers for these points only.

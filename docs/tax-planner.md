# Tax and FBAR planner: how it stays current

The planner is generated, never edited by hand. One spreadsheet covers every year in `YEARS`, and the reader chooses the year on Start here.

## Where the figures live

| File in `data/tax-planner/` | Holds | Source |
|---|---|---|
| `federal-2026.json`, `federal-2027.json` | Brackets, standard deductions, tax credits, FBAR and Form 8938 limits, filing dates | Rev. Proc. 2025-32, Rev. Proc. 2026-35, IRS pages named in the file |
| `states-official-2026.json` | Figures read on each state's own site, with the link, the year they cover and short notes. **Edit this one.** | Each state |
| `states-2026.json` | The finished state table. Built by the importer; do not edit | Tax Foundation, with the official file on top |
| `account-types.json` | FBAR and Form 8938 answers by account type | IRS comparison chart |

`status` in the official file says what the figure is: `2026` is final or in use for 2026, `2025` means the state had not published 2026, and `draft` means the state calls it a draft or preliminary.

`reduce` means a deduction or exemption shrinks as income rises: from `from`, by `rate` for each extra dollar, never less than `floor`. `flatAmount` is a sum added once income passes `over` (Ohio, Arkansas).

## Tax credits

Erin asked for the common credits on 29 December 2026, so that parents do not think they owe more than they do. `credits` in each federal file holds the figures.

- **Counted:** child tax credit with its refundable part, credit for other dependents, and the childcare credit on a joint return. The order is the one on Schedule 3 and Schedule 8812: UK tax, childcare, child tax credit.
- **Pointed to:** the earned income tax credit. It depends on facts the planner does not ask for, such as where the children lived and whether both spouses have a Social Security number.
- **Lower than it could be:** with three or more children, Part II-B of Schedule 8812 can give a larger refund. Childcare for a spouse who is a student or disabled is not counted.
- **Refunded part:** 91 FR 85190 (23 December 2026) limits it to US citizens, US nationals and qualified aliens, for tax years ending on or after that date. One spouse is enough on a joint return. It changes no figure here, because the main group has a citizen or green card holder on the return. Schedule 3-A was still a draft on 29 December 2026: swap the link when the final form is out.
- **For 2027:** the child tax credit figures come from Rev. Proc. 2026-35. The phase-outs and childcare figures are fixed in law. Check them against the 2027 forms when they come out.

## The Documents tab

Erin asked on 29 December 2026 for a checklist of what to prepare, how to save it and how long to keep it. It lives in `scripts/tax-planner/documents.mjs`. The dates follow the tax year, and the filing date if the reader types one.

- **Official periods:** Topic 305 (three and six years), the IRS FBAR page (five years), Publication 514 (ten years to claim the credit, and originals or certified copies), Publication 17 (W-2s), GOV.UK (22 months).
- **Suggestions, not rules:** keeping the whole folder ten years, "For good" on returns and identity papers, folder and file names. Say so if you reword them.
- **FBAR:** the IRS counts five years from the due date. The planner counts from the October extension, which is stricter.
- **Move date:** someone who enters on an immigrant visa gets no I-94 for that entry ([USCIS, Form I-94](https://www.uscis.gov/forms/all-forms/form-i-94-arrivaldeparture-record-information-for-completing-uscis-forms)). The row asks for the stamped visa, and for I-94 history only for earlier visits.
- Publications 17, 501, 503, 514 and 519 were the editions for 2025 returns when checked.

## Questions first, then Excel1040

Erin's direction, 29 December 2026: the page answers the first questions in plain language, before the spreadsheet. Excel1040, a free third-party Form 1040 spreadsheet, is linked after that for people who prepare their own return. Link to its home page, not to a file.

On that date its 2026 tax brackets, child tax credit, childcare credit and earned income credit limits matched the planner's. That is a cross-check, not a source. I did not compare the standard deductions.

## Cases the figures do not fully cover

Erin's rule, 29 December 2026: give the reader something useful, marked incomplete and in need of review, never only "ask a preparer". `PROBLEMS` in `sheets.mjs` holds the eight cases: what the figures do, which way they may be wrong, an official link, and the question for Summary. The figures always show. The column headings add "(incomplete)". The only blanks left are missing answers, and the joint and head of household routes for a couple who were not married on 31 December. The page section `hard-cases` repeats the list in plain words, so change both together.

## Dates

Readers type dates with the month as a word, because the US and the UK read 01/07 as different days. The note beside each date cell, the pop-up and the error message all say so. A date pasted as words shows "Check your entries" on Filing routes and Accounts.

## Exchange rates

The planner needs two rates. Income uses the IRS yearly average. The FBAR (IRS Publication 5569) and Form 8938 (its instructions) use the Treasury rate for the last day of the year. Each tab says which number to copy. The page gives the IRS average for 2025 as its example: update it each January.

Both rate cells take pounds per US dollar, from 0.4 to 1. A pasted rate outside that range is most likely dollars per pound. The note on Start here then gives the rate the right way up, Income shows "Check the rate" beside pound amounts, and each pound account on Accounts says to check the rate. `goodRate` in `sheets.mjs` holds the range for all of them.

## Tax left to pay

Summary and the page give the estimated tax rule from Publication 505. `lastEstimatedPayment` in each federal file is 15 January of the next year, moved to the next working day if that is a weekend or holiday. The 2027 date, 18 January 2028, is worked out that way (15 January is a Saturday and the 17th is a federal holiday), so check it when the IRS prints it.

## Where to get help

Erin's list, 29 December 2026. Check it each January. The limits on volunteer returns come from Publication 4012 (Rev. 10-2026): the interest page puts a return out of scope if an FBAR is required, and the scope chart leaves out dual-status returns. Income limits are not quoted, because they change each year and two IRS pages disagreed that day. `apps.irs.gov/app/vita` is training for volunteers, so the page links the site locator.

The "Tax preparation" list comes first on the page, above the questions (Erin, 29 December 2026). It is also on the About tab and in `life/tax.html`. Change all three together; a test compares the links. `ADVICE` in `sheets.mjs` holds Erin's notice that this is not tax advice.

## The yearly update

1. **October or November:** the IRS publishes next year's figures. Add `federal-YYYY.json`, with the credits. The bracket test compares totals with the ones the IRS prints.
2. **About February:** Tax Foundation publishes the state table. Download the spreadsheet.
3. **Check every state on its own site.** Erin decided this on 29 December 2026. Update the official file with each figure, link and status. Where a state has not published the year, keep the last official figure, set the status and say so in the notes.
4. Run `node scripts/tax-planner/import-states.mjs path/to/table.xlsx`, then `npm test`. The test compares each schedule with the tax totals the states print.
5. Change `asOf` in every file you checked.

Where two official figures differ, use the one that gives the higher tax and say so in the notes.

6. Change `YEARS` in `scripts/build-tax-planner.mjs`, and give each year after the first a color in `ACCENTS` in `scripts/tax-planner/sheets.mjs`. The first year must be the one the state figures cover. Update the years, dates and history on `public/tools/tax-planner.html`.

Spacing, lines and colors are in `scripts/tax-planner/style.mjs`. Yellow cells are for typing, orange ones still need an answer, and pale blue ones are the planner’s answers.

The exchange rate is not in the data files. Readers type it from the IRS yearly average page, which publishes each year's rate after the year ends. Account balances use the US Treasury rate for 31 December, from the Treasury converter. Treasury publishes rates once a quarter.

## The Tax Foundation license

The state table is under CC BY-NC 4.0, which covers noncommercial use and asks for credit. Erin decided on 29 December 2026 that it is fine to use because the site has no sponsors or ads. **If the site takes sponsors, ads or paid work, check this again first.** The official file could replace the table, because every state was checked at its own source.

## The Google Sheets copy

There is no Google Sheets button yet. To add one, Erin uploads the finished file to Google Sheets, checks that it works, shares it for viewing, and adds its `/copy` link to the page. Repeat this after each update, because the copy does not update itself.

## Last check: 29 December 2026

All 50 states and DC were checked against their own agency. These differ from Tax Foundation's table of 11 February 2026:

- **New 2026 laws:** Georgia, South Carolina, West Virginia, Utah (rate), District of Columbia (standard deduction).
- **2026 amounts published later:** Arkansas, California, Hawaii (standard deduction), Louisiana, Maine, Massachusetts (surtax starts at $1,107,750), North Dakota, Oregon, Vermont.
- **Rules a rate table cannot show:** Ohio adds $332 once taxable income passes $26,050.
- **Still not final:** Arizona's 2026 standard deduction and Idaho's 2026 starting level (2025 figures used); Utah and Vermont (draft or preliminary); the child amounts for Maine and South Carolina (2025); Iowa's $40 credit (Tax Foundation only).

New Mexico’s brackets come from House Bill 252 (2024). The state’s 2026 Tax Expenditure Report shows the same ones, but its link is a long file-storage address, so the planner links the law.

The eight states in the design matched or were corrected: New York, Pennsylvania, Texas and Florida matched. Massachusetts, California, Ohio and Washington were corrected. Washington's income tax on income over $1 million starts on 1 January 2028, so it must go into the 2028 edition.

These sites block automated checks, so open them in a browser: Alaska, Colorado, Massachusetts, Mississippi, New Hampshire, Rhode Island, Tennessee's help pages, Utah.

# Before you file the I-130: design

Status: draft for Erin's approval, 11 December 2026. Builder check done; all open questions answered.

## Intent

Readers planning a UK family case find the "before you file" advice too late. The point that matters most, get a visitor or student visa before you file, sits on `/guide/i130/while-you-wait`, a page readers open after they file. Other pre-filing decisions are spread across the evidence page, the domicile page and the NVC pages, or are missing from the site.

The page catches readers at the planning stage, before they start the I-130, and lists the decisions that cost a refusal, a bar or months of delay if they surface after filing.

Evidence for the topics: Erin's reader survey (11 responses as of 11 December 2026; 7 answered "what do you wish you'd known earlier"). Answers named timeline expectations (3), how to fill in forms, police certificate timing and a wish for one summary sheet. The survey picks and orders topics. It does not appear on the page.

## Goals

- One page, `/guide/i130/before-you-file`, first in Stage 1's list of child pages.
- Lead with the decisions that are hard to undo once the petition is filed.
- Back every legal claim with a primary source (State Department, FAM, INA, CFR, USCIS form instructions, the US Embassy London, ACRO, HMCTS).
- Keep each section short and link to the page that holds the detail.

## Non-goals

- No change to stage names, stage numbering or the D2 stage list.
- No new tool or printable sheet. The Action list is the one-page summary for now.
- No coverage of CSPA age-out (small audience, dense rules). Logged as held back.
- No "don't quit your job or sell your house yet" advice. That is member advice and would need the member-reported label and a case count.
- myProgress being unreliable is a `while-you-wait` topic. Logged as a separate follow-up, not part of this page.

## Anti-goals

- A page that repeats the NVC police certificate rules in full. Summarise and link.
- Any claim from a survey answer, blog or AI summary presented as a rule.
- Any personal detail about Erin or a member. Erin's own court-record experience informs the copy but goes in as a general point, not first person, unless Erin says otherwise.

## Constraints

- `docs/style-guide.md` governs: right-rail layout (`has-snav has-srail`), sentence-case headings, five H3s per H2 at most, paragraphs of 60 words at most, no em dashes, no "below"/"above", dates as "7 December 2026", callout limits, open sections (fold only sources and page history).
- CLAUDE.md: every figure gets an as-of date; member-reported data gets the label and case count; link to government forms, never host them; every Track My Visa mention links to trackmyvisa.com; record every change in each touched page's change history (this work is an update, not a correction).
- Bump `?v=` on any CSS or JS file that changes.
- `npm test` and `npm run lint` must pass; report any that failed before the change.
- Work on branch `claude/optimistic-planck-321s06`. Ask Erin before pushing or opening a PR.

## Approaches considered

| Option | Trade-off | Decision |
|---|---|---|
| A. New page ahead of Stage 1 ("Stage 0") | Most visible to planners. Changes the D2 stage list, the homepage and every stage list, plus the style test. | Rejected: most work, and opens a stage-numbering question. |
| B. New first child page inside Stage 1 | Fits the structure. No stage renumbering. One click deeper than A. Easy to move later. | **Chosen by Erin.** |
| C. Section at the top of the I-130 hub | Cheapest. Pushes the hub's tools and page list down, and would outgrow the five-H3 limit. | Rejected. |

## The page

Path: `public/guide/i130/before-you-file.html`, served as `/guide/i130/before-you-file`.

H1: "Before you file the I-130". Breadcrumb: Guide > USCIS / I-130. Lead answers the question in one or two sentences: some decisions get harder or impossible once the petition is in. 

Sections in this order (H2 wording is the builder's within the style guide; intent is fixed):

1. **Plan for a long and uneven wait.** Quote AVG's estimate as it stands on `/data/how-long`: "about 28 to 38 months from filing the I-130 to the London embassy interview" (decided by Erin, 11 December 2026). Label it AVG's estimate, not member-reported data, with the date of that page's last review (10 December 2026 at the time of writing; use whatever date the page shows when the copy is written). Link to `/data/how-long` for how it is built and to `/data/wait-times`. If the figure on `/data/how-long` changes before this ships, use the new figure.
2. **Past US immigration history.** Overstays, unlawful presence, earlier refusals and work on ESTA. The 3-year and 10-year bars and that filing does not lift them; the fix is a waiver or waiting the bar out, so speak to an attorney before filing. Source: INA 212(a)(9)(B), 9 FAM 302.11, and the travel.state.gov "Visa Denials" page, which states the 180-day/3-year and one-year/10-year bars, that misrepresentation under 212(a)(6)(C)(i) is permanent, and that immigrant visa waivers go on Form I-601 to USCIS and for some grounds need a US citizen or permanent resident spouse or parent who would suffer extreme hardship. Link to the I-601 mention on `while-you-wait`.
3. **Police certificates: order the ones from other countries now.** Content:
   - Which countries need a certificate (current residence after 6 months, nationality, any country lived in for 12 months or more, any country of arrest). Summarise; link to `/guide/nvc/documents` for the full rules.
   - Timing table, three rows:
     - Other countries (gap year, working holiday, years abroad): order now. They do not expire unless you go back to live there; some take months or need ink fingerprints (Australia's AFP: about two months).
     - UK ACRO: order later, around NVC. It lasts 12 months and must be in date at the interview. No priority service at present; allow 20 working days.
     - UK ACRO and court records, if you have any record or caution: order now. ACRO shows what the officer will see. Each conviction also needs the court record; a court that has closed or merged can take months to trace. Order a fresh ACRO later.
   - Gap-year point: working holidays often run close to 12 months. Count the days.
   - The UK Rehabilitation of Offenders Act does not apply to US visas; cautions and spent convictions count.
   - Sources: State Department police certificate and court record guidance, UK reciprocity schedule, US Embassy London, ACRO service page, HMCTS guidance on records from closed courts, 9 FAM 302.3.
4. **Get a visitor or student visa first, if you need one.** Moved from `while-you-wait`: who cannot use ESTA, the presumption of immigrant intent, the pending-petition FAM language, refusal leading to ESTA denial, the H-1B/L/V exception. Keeps its existing sources. The line "In members' experience, most applicants who apply after filing get a 214(b) refusal" has no case count, so it does not move (decided 11 December 2026). The advice rests on State Department text instead: the FAM's pending-petition language the page already quotes, and the travel.state.gov "Visa Denials" page (214(b) means the applicant did not overcome the presumption of immigrant intent; ties such as job, home and family; no appeal; reapply only with significant changes in circumstances). Fetch the live page when writing; Erin supplied a PDF copy. List the dropped member claim in the hand-off as held back.
5. **Decide where you will finish the process.** Moved from `while-you-wait`: adjusting in the US versus finishing through London, with the fee comparison and its as-of date.
6. **Petitioner taxes and the I-864.** A US citizen petitioner living abroad needs the most recent federal tax return or transcript for the I-864; one who has not filed should start catching up now. Source: Form I-864 instructions, IRS guidance for US citizens abroad. Link to the I-864 worksheet and `/guide/nvc/financial`.
7. **Two-year marriage timing.** Conditional residence (CR1, then the I-751) depends on whether the marriage is under two years old on the day of admission, not the filing date. Source: INA 216. Link to the naturalization paths page where it covers the I-751.
8. **Other things to check before you file.** One line each, with a link:
   - Petitioner domicile: `/guide/domicile`.
   - Permanent resident petitioner: naturalize first or file now (F2A, conversion on naturalization, 8 CFR 204.2(i)(3); abandonment risk while living in the UK). Link to the naturalization pages.
   - Stepchildren: marriage before the child's 18th birthday (INA 101(b)(1)(B)); each child needs their own I-130. Link to `/guide/i130/filing#linking-i130`.
   - Earlier marriages: the UK final order or decree absolute, not decree nisi. Link to `/guide/i130/evidence`.
   - Be married, and meet in person since the ceremony. Link to `/guide/i130/evidence`.
   - A baby on the way: `/guide/crba`.
   - How to file (online or in London): `/guide/i130/filing`.
   - Forms: the DS-260 and I-864 worksheets exist; link to them.
9. **Notes/Sources** in a `<details>`, then **Page history**. No Action list on this page (builder check, my call): like the other five Stage 1 child pages, it stays outside `STAGE_PAGES` in `scripts/workbook/extract.mjs` and the workbook. The pre-filing tasks go into the existing Stage 1 Action list on `public/guide/i130.html`, each linking to the matching section here, so readers see each task once.

## Changes to other files

- `public/guide/i130/while-you-wait.html`: remove the moved material (sections 4 and 5 content). Keep the ESTA visiting rules, the address-reporting change and the no-work warning. Add one line linking to the new page for visa timing and route choice. Add a page-history entry (update).
- `public/js/moved-anchors.js`: add redirects for any anchor ids on the moved material so old links land on the new page. Update the header comment with the date.
- `public/js/section-nav.js`: add `{ href: '/guide/i130/before-you-file', text: 'Before you file', sub: true }` first under Stage 1; add a `RELATED_TOOLS` entry (I-130 checklist, I-864 worksheet, DS-260 worksheet). Bump `?v=`.
- `public/guide/i130.html`: add the page first in "In this stage" and update the page count ("six more pages" becomes seven). Page-history entry.
- `/guide` overview: one line pointing planners to the new page.
- `public/guide/i130.html` Action list: add the new pre-filing tasks (other-country police certificates, court records if any, visitor or student visa, petitioner tax filing); update the task count line. Regenerate the workbook with its build script; never edit the xlsx.
- `public/guide/nvc/documents.html`: line 75 says to order other-country certificates "near the end of the I-130 wait or early at NVC". Change it to match the new advice (order before filing where you can) and link to the new section. Page-history entry (update). My call, so the site gives one answer.
- `sitemap.xml`: add the URL.
- Any test that fixes the Stage 1 child list or page counts.

## Research before copy

Each new claim (sections 2, 3, 6, 7 and the 8 one-liners not already sourced on the site) gets its primary source fetched and read before the copy goes in. A claim that does not hold up is dropped and listed for Erin. Already-sourced moved material keeps its sources; spot-check that the links still resolve.

## Leads, not sources

Erin supplied two law-firm pages (White & Associates "214(b) | Visarefusal" and Shane & Shane "What is a 214(b) Refusal?"). Per CLAUDE.md they are leads only and are not cited. One lead to check against a State Department source before use: White & Associates says the State Department in 2025 began requiring most nonimmigrant visa applicants to apply in their country of nationality or residence. If confirmed, it may merit one line in section 4 for readers who are not British but live in the UK. Otherwise leave it out.

## Left to the builder

- Exact H2 and H3 wording within the intent above.
- Callout choices within the style guide limits.
- Action list wording and task split by petitioner and beneficiary, on the Stage 1 page.
- Which existing anchor ids need redirects.

# T14 source check: findings for sign-off

T14 adds "Last reviewed" to the 58 content pages that lack it (`NO_REVIEW_DATE_YET` in `test/style-rules.test.js`). A review date says someone checked the page against its sources, so each page gets a source check like T15's before it is stamped. Pages go in batches; nothing changes on a page until Erin signs off.

## Batch 1: `/public-charge` (checked 10 December 2026)

The hub shows "Last updated 9 December 2026" and no review date. This batch also covers T13, the audit of the hub against the hub pattern.

### Fixes to approve

#### PC1. UK student loans: what happens if you do not tell SLC (overstated)

**Page says:** "If you will live outside the UK for more than three months, tell the Student Loans Company before you leave and complete its overseas income assessment. If you skip it, the Company charges a fixed monthly repayment and may apply its highest interest rate."

**Sources:**
- GOV.UK, [Repaying your student loan](https://www.gov.uk/repaying-your-student-loan): "You must tell the Student Loans Company (SLC) if you're leaving the UK for more than 3 months … Tell SLC by updating your employment details." The page on updating details says: "You might be charged a higher interest rate or build up debt ('accrue arrears')."
- SLC on GOV.UK, [How arrears can accrue on your student loan account when you're overseas](https://www.gov.uk/guidance/how-arrears-can-accrue-on-your-student-loan-account-when-youre-overseas) (updated 6 April 2026): if you have not updated your employment details, "you'll be expected to make a fixed monthly repayment which can be as much as £618.80".

**Proposed fix:** "If you will live outside the UK for more than three months, tell the Student Loans Company before you leave by updating your employment details. If you skip it, the Company expects a fixed monthly repayment of up to £618.80, arrears build up for each month you miss, and you may pay a higher interest rate."

#### PC2. Supervisor review (imprecise)

**Page says:** "Since August 2026 each officer works through a public charge worksheet, and supervisors review decisions."

**Sources:** cable 26 STATE 88862 (10 September 2026, ECF 95-1 in *Medani v. Trump*) confirms the worksheet "in all immigrant visa cases" (Ref C, 26 STATE 80666) and that the Department "launched a global training initiative" in early August. The review the site has reported is narrower: the CLINIC amended complaint (ECF 134) challenges "the extra manager review of approvals" (News, 6 November 2026).

**Proposed fix:** "…and a manager reviews each approval."

#### PC3. Example file names (dated)

**Page says:** `P03_Petitioner_Bank_Statements_Jul-Sep_2026.pdf` and `B03_Beneficiary_Bank_Statements_Jul-Sep_2026.pdf`.

A reader with a January 2027 interview needs the latest three months. **Proposed fix:** `Sep-Nov_2026` in both, or a neutral `Last-3-months` label that does not date.

### Confirmed

- [INA 212(a)(4)(B), 8 U.S.C. § 1182](https://www.law.cornell.edu/uscode/text/8/1182): the officer "shall at a minimum consider" age, health, family status, "assets, resources, and financial status", and education and skills.
- [INA 291, 8 U.S.C. § 1361](https://www.law.cornell.edu/uscode/text/8/1361): "the burden of proof shall be upon such person".
- The worksheet in every immigrant visa case and the August training: cable 26 STATE 88862, as above.
- The written questionnaire's dependents question ("minor children, spouse, parents, or extended family and friends") matches the 20-question questionnaire reproduced on `/public-charge/questions`. CLINIC's account of NVC's 21 questions (Erin's copy of "New State Department Public Charge Questions: How to Prepare Immigrant Visa Applicants") lists the same groups without "spouse", and names food banks and institutionalization at government expense.
- 125% of the poverty guidelines: [8 U.S.C. § 1183a](https://www.law.cornell.edu/uscode/text/8/1183a).

### Checked against the uploads (10 December 2026)

Erin uploaded five files: 9 FAM 302.8 (CT:VISA-2079, 25 September 2024), two copies of CLINIC's "USCIS Expands Public Charge Discretion" (last updated 21 August 2026), CLINIC's "New State Department Public Charge Questions" (September 2026), and "Health Insurance and Public Charge".

| Hub claim | What the source says | Result |
| --- | --- | --- |
| Five factors, 9 FAM 302.8 citation | 9 FAM 302.8-2(B)(3)(a)(1) lists age, health, family status, assets and financial status, and education or skills. CLINIC says the State Department has not amended the FAM since. | Confirmed. |
| "Applicants under 16 or of advanced age draw closer scrutiny" | CLINIC on the November 2025 cable: "Applicants at advanced age or under 16 must demonstrate credible plans for support." 9 FAM 302.8-2(B)(3)(e): an applicant under 16 "will need the support of a sponsor". | Supported. Proposed wording (PC4): "Applicants under 16 or of advanced age must show a credible plan for support." |
| "Officers may also note visible risk factors such as obesity" | CLINIC: officers "can also look at health conditions beyond those listed, such as whether the applicant appears to be obese, which is identified as a potential risk to public charge." | Supported by CLINIC's account of the cable. |
| "English proficiency carries particular weight" | CLINIC: "English proficiency becomes a central factor with instructions to conduct interviews in English whenever possible." | Supported by CLINIC's account of the cable. |

**The gap:** the obesity, age and English points rest on CLINIC's description of a cable the State Department has not published. CLAUDE.md treats that as a lead. The hub already labels the source as "CLINIC's analysis of the unpublished November 2025 cable", which tells the reader where the claim comes from. Erin decides whether that label is enough or whether the three points come out.

**Not used:** "Health Insurance and Public Charge" describes the 2019 DHS rule and the 2019 State Department rule (insurance as a "heavily weighted positive factor", coverage within 30 days). Both rules are gone. It supports nothing on the current hub.

### New lead from the uploads

- **PC5 (question count):** `/public-charge/questions` reproduces a written questionnaire of 20 questions that "some posts send". CLINIC describes an NVC list of 21 questions in five sections plus a sixth on joint sponsors, sent before the interview is scheduled. The two may be different versions. This is a lead, not a correction: the site reproduces the copy it holds. Check when batch 2 reaches the questions page.

### Still unchecked

- Community reports: London refusing asset-based cases, the London DCF 221(g), CEAC's red SUBMIT DOCUMENTS button and the 2 MB file size.

### T13: the hub against the hub pattern

The hub pattern (`GUIDE_HUB_REVIEW.md`): list the pages in order, one line each, and keep no figures that another page owns. The hub's "In this topic" list already does the first. Its sections do not repeat the child pages: the five factors, where cases go wrong, benefits and how to submit appear nowhere else in the topic.

| Section | Words |
| --- | --- |
| Opening card and summary | 253 |
| Statement builder call to action | 160 |
| In this topic | 139 |
| When to do what | 288 |
| The five factors | 452 |
| Where cases go wrong | 512 |
| Benefits and care at public expense | 191 |
| How to submit | 262 |
| What changed on this page | 799 |

**Recommendation (T13-1):** the change log is 26% of the hub and runs back to 15 September 2026, through section numbers the 15 November split retired. Keep the last three entries on the hub, and move the rest to a "Page history" section on `/public-charge/sources`, which already holds the timeline. The hub would drop to about 2,500 words. The page has no inline styles left (T4 removed them).


## Batch 2: the eight public charge child pages (started 10 December 2026)

### `/public-charge/refused`

**Confirmed:**
- 22 CFR 42.81(e) (eCFR, 1 December 2026): within one year of the refusal, new evidence gets the case reconsidered with no new application fee.
- INA 213, 8 USC 1183: admission on a bond "in the discretion of the Attorney General".
- *Muñoz*, 602 U.S. 899, *Karimova*, No. 23-5178, and INA 291 (all confirmed in T15).
- INA 212(a)(4) has no waiver for an immigrant visa.

**R1 (wording):** "emotional support binder" appears twice. Change both to "interview binder", as T15 did on the 221(g) page.

**Unchecked:** the State Department bond pilot and the USCIS rule that it rejects an uninvited I-945 (travel.state.gov and uscis.gov refuse this session). A saved copy of either page would settle it. The CLINIC "USCIS Expands" PDF confirms only that the State Department "has piloted its own immigrant visa public charge bond program at select consular posts".

### `/public-charge/sources`

**Confirmed:**
- DHS final rule, Public Charge Ground of Inadmissibility: published 20 July 2026, effective 18 September 2026, 91 FR 45324 (Federal Register API).
- Proclamation 10209, "Revoking Proclamation 9945", signed 14 May 2021, 86 FR 27015 (Federal Register API).
- The 9 FAM 302.8 sentence on the I-864 matches 9 FAM 302.8-2(B)(3)(a)(2) in Erin's upload.
- Cable 26 STATE 88862, 10 September 2026 (AILA copy uploaded in T15).
- The count "Published authorities (14)" matches the list.

**S1 (inconsistent):** the page says "the 1 September training and supervisor review" and "a supervisor may review the decision". Its own timeline says a manager reviews each approval every day, plus 10% of issuances and 10% of refusals. Proposed: "the 1 September training and manager review" and "a manager may review the decision". This matches the hub fix in PC2.

**S2 (grammar):** "No London applicant has reported receiving either" follows a list of three documents. Proposed: "No London applicant has reported receiving any of them."

**S3 (citation):** "91 FR, 20 July 2026" lacks the page. Proposed: "91 FR 45324, 20 July 2026".

**Unchecked:**
- Cables 86164 and 89798, the 21 September IVAR message, the 15 August worksheet date, and the ECF numbers in *Medani* and *CLINIC*: CourtListener returns empty pages here.
- *State of New York v. DHS*: the docket status "as of 3 December 2026" and the briefing dates. The states' first brief is due 11 December 2026, so recheck after that date.
- "Preventing Public Benefits Reliance", 26 February 2026 (travel.state.gov).


### `/public-charge/children-and-parents`

**Confirmed:**
- INA 320, 8 USC 1431(a): under 18, residing in the US in the legal and physical custody of the citizen parent after admission as a permanent resident.
- INA 201(f)(1), 8 USC 1151(f)(1): age fixed on the petition filing date.
- 8 CFR 213a.2(c)(2)(iii): assets of three times the shortfall for the spouse or child (aged 18 or over) of a citizen, five times otherwise.
- $565 a month Part A premium in 2026 for fewer than 30 quarters (CMS notice, 85 FR, 19 November 2025, doc. 2025-20250).
- Pub. L. 119-21, section 71302(a), repealed 26 USC 36B(c)(1)(B), the premium tax credit for lawfully present people below the poverty line who are barred from Medicaid (Cornell LII, 26 USC 36B).

**CP1 (dated figure):** CMS has set the 2027 Part A premium at $597 a month from 1 January 2027 (Federal Register, 19 November 2026, doc. 2026-23604). Proposed: "Part A then costs $565 a month in 2026 and $597 from January 2027", citing both Federal Register notices.

**Unchecked:** the I-864 instruction page numbers, the I-864W removal in February 2025, and the Policy Manual chapter (uscis.gov refuses this session).

### `/public-charge/evidence`

**Confirmed:** 29 CFR 2590.701-6(b): a plan must allow "a period of at least 30 days after the date of the marriage" to request enrollment.

**E1 (imprecise):** "The window to add a spouse after the wedding is 30 days from the marriage date." The rule sets a minimum; some plans allow longer. Proposed: "The plan must give you at least 30 days from the marriage date to add a spouse; ask HR for its own deadline."

**Unchecked:** SSA's 40 credits and the US-UK agreement's 6-credit minimum (ssa.gov refuses this session). The Warsaw and London reports are member reports and are labeled.

### `/public-charge/sponsors`

**Unchecked:** the 08/24/26 edition of Form I-864, its Part 6 tax-year note, its Part 8 credit authorization, the 1 October 2026 date, and memo PM-602-0201 of 4 November 2026. All are on uscis.gov, which refuses this session. A saved copy of the form instructions and the memo would settle them.


### `/public-charge/questions`, `/public-charge/statement`, `/public-charge/template`

These pages hold member accounts, the builder and the template. Their official claims repeat ones checked above.

**Confirmed:** Medicare Part B for a permanent resident after 5 years of continuous residence (42 USC 1395o(2)(B)), as the template and the parents section say.

**Q1 (privacy, for Erin):** the London account on `/public-charge/questions` gives the member's Type 1 diabetes, her "niche digital finance field", her husband's new business and union question, and a family business paid in cash. The sources page says she gave permission to reproduce her account. CLAUDE.md says never to put personal details on a public page. Erin decides whether her permission covers the health condition and job field, or whether to generalize them ("a chronic condition", "a specialist field").

**PC5 (from batch 1):** the page reproduces a 20-question questionnaire "issued by a post outside London". CLINIC describes a 21-question list that NVC sent. The site labels its copy as one post's document, which is accurate. No change proposed; the hub and this page could add one line: "Other versions exist; CLINIC reports a 21-question list from NVC."


### Second uploads (10 December 2026)

Erin uploaded Form I-864 and its instructions (edition 08/24/26), SSA's "How You Earn Credits" (2026), SSA's "Social Security Credits" page, and the Federal Register rule "Visas: Visa Bond Pilot Program".

**Now confirmed:**
- **Sponsors:** Form I-864 edition 08/24/26. Part 6, Item 15 note: attach a transcript or photocopy "for only the most recent tax year", and three years if they may help. Part 8 authorizes USCIS and DOS to obtain credit reports and scores "in connection with the sufficiency determination"; it lasts until approval, until the 22 CFR 42.81(e) year lapses after a refusal (staying valid during administrative processing), or until withdrawal; derogatory information goes to the immigrant under 8 CFR 103.2(b)(16). The form asks sponsors to lift a credit freeze when asked. Every sponsors-page claim about the form matches.
- **Children and parents:** the instruction page numbers the page cites (2, 10, 12, 14, 15, 16) match the topics. Page 2 lists the INA 320 child exemption in the site's terms (under 18, unmarried, legal and physical custody, INA 101(c)). Page 12 gives the parent example: $4,000 short, $20,000 in assets. Page 14: a relative other than a spouse counts their own income only if it continues from the same source and they live with the sponsor. Pages 15 and 16: the obligation ends on citizenship, 40 quarters, death or loss of permanent residence; divorce does not end it. The instructions mention no Form I-864W, which fits the site's statement that USCIS removed it.
- **Evidence:** 40 credits for retirement (SSA, both documents). 2026: one credit per $1,890 of earnings.

**Not settled by the uploads:**
- **The bond pilot.** The Federal Register rule (90 FR 37378, 5 August 2025) sets up a *nonimmigrant* bond pilot: B-1/B-2 applicants, bonds of up to $15,000 under INA 221(g)(3), effective 20 August 2025 to 5 August 2026. It does not cover public charge bonds for immigrant visas or Form I-945. Do not cite it on `/refused`. The site's claim still needs the State Department page "Public Charge Bonds for Immigrant Visa Applicants" or the USCIS I-945 page.
- The US-UK agreement's 6-credit minimum (SSA's UK agreement pamphlet).
- The 1 October 2026 date after which USCIS accepts only the 08/24/26 edition (the USCIS I-864 page; the form itself does not say).
- Memo PM-602-0201 of 4 November 2026.
- The CourtListener items listed under `/public-charge/sources`.


### Court filings: *CLINIC v. Rubio*, ECF 148 to 157 (uploaded 10 December 2026)

Erin uploaded ECF 148 to 157 from No. 1:26-cv-00858 (S.D.N.Y.), filed 8 and 9 December 2026. ECF 150 is the court's Opinion and Order of 9 December 2026.

**Now confirmed on `/public-charge/sources`:**
- ECF 96 is the 8 September 2026 status report, and ECF 96-1 the declaration of the same date (the "Sept. 8 Armstrong Decl."), which describes the public charge worksheet and the training.
- The 10 September cable directed posts in "all immigrant visa cases ... to complete a public charge worksheet".
- ECF 114-2 is the 14 September 2026 cable that expanded "the daily review that consular managers must conduct". ECF 114-3 is the 21 September 2026 email to consular chiefs.

**Still unchecked:** the cable numbers 86164 and 89798, ECF 115-2 in *Medani*, the 10% samples, IVAR, the 15 August worksheet date and the declarant's title. ECF 150 cites the documents without these details.

**Also confirmed, outside batch 2:** the 9 December order as `/guide/interview/reinterview` and News describe it. The figures (44,274 pause refusals, 6,106 decided by 3 December, 3,932 approved and 2,174 refused), the 19 March 2027 deadline, weekly reports from 21 December, "less than 2,000 applications per month" and "closer to two years" all match ECF 150. ECF 148, quoting the government's ECF 147-1, confirms that the 2,174 include 221(g) refusals "for missing documents, updated medical examinations, or" further review. ECF 150 also records that the court declined to order adjudication under the procedures in place before the public charge training. Neither page says so; a line could be added.

**Possible news lead (not acted on):** ECF 154 to 157 are a motion for a temporary restraining order. They say the State Department returned approved petitions to USCIS for possible revocation after the 9 December ruling, including one where Bogotá had issued the visa and then told the holder not to travel. Both are employment-based national interest waiver cases. The motion calls the post-approval review the "Review and Override Policy". Erin decides whether this belongs on News; the court has not ruled.


### State Department page (uploaded 10 December 2026)

"Immigrant Visa Processing Updates for Nationalities at High Risk of U.S. Public Benefits Reliance", published and last updated 28 August 2026. It says the 75-country pause, effective 21 January 2026, ended on 21 August 2026 under the court's order in *CLINIC v. Rubio*. The printout carries no URL, so it does not show whether this is the page `/public-charge/sources` cites as "Preventing Public Benefits Reliance, 26 February 2026". Erin supplied the URL (travel.state.gov/en/newsroom/visas/2026/immigrant-visa-processing-updates-for-nationalities-at-high-risk-of-public-benefits-usage.html). It replaces the "Preventing Public Benefits Reliance" link, the only use of that link on the site.

### Applied 10 December 2026

Erin approved R1, S1, S2, S3, CP1, E1, Q1 (generalize the condition and job field) and PC5. S1 also covers the two "supervisor review" mentions on `/public-charge/questions`; the existing corrections entry `c-2026-12-10-manager-review` now names all three pages. The eight child pages show "Last reviewed 10 December 2026" and leave `NO_REVIEW_DATE_YET`. The style test needs the reviewed date on or before the updated date, so sponsors, statement and template also show "Last updated 10 December 2026". `/guide/interview/reinterview` adds the court's refusal to order the pre-training procedures (ECF 150).

### Batch 2 summary

| ID | Page | Type | Change |
| --- | --- | --- | --- |
| R1 | refused | wording | "emotional support binder" to "interview binder" (twice) |
| S1 | sources | inconsistency | "supervisor review" to "manager review" (twice) |
| S2 | sources | grammar | "either" to "any of them" |
| S3 | sources | citation | add page 45324 to 91 FR |
| CP1 | children-and-parents | dated figure | add the 2027 Part A premium, $597 |
| E1 | evidence | imprecise | "at least 30 days" for adding a spouse |
| Q1 | questions | privacy | Erin's call on the member's health and job details |
| PC5 | questions | lead | optional line on the 21-question NVC version |

None of these is a wrong fact except S1, which contradicts the page's own timeline. S1 gets a corrections-log entry; the rest are updates.

The pages get "Last reviewed" once Erin signs off. Claims on uscis.gov, ssa.gov, travel.state.gov and CourtListener stay unchecked unless Erin uploads saved copies.


## Batch 3: the site pages (checked 10 December 2026)

`/about`, `/about/corrections`, `/about/editorial-policy`, `/about/funding` and `/privacy` describe the site, so I checked them against the site's own code, data and published snapshot.

### Confirmed

- **About:** "Timelines from more than 250 people". The Zenodo snapshot of 9 December 2026 (concept DOI 10.5281/zenodo.24757256, version 25014171) counts 261 members.
- **Corrections:** 42 entries, newest first, each dated to match its id. The earliest is 13 June 2026, as the intro says.
- **Editorial policy:** the four badge types (Official, Organization, Press, Community) are the only ones the site uses.
- **Privacy:**
  - The consent banner stores `avg-consent`, asks again after 12 months for yes and 6 months for no (`consent.js`, `MONTHS_VALID`), and names Clarity's `_clck` and `_clsk`.
  - The survey invitation stores `avg-survey-dismissed` (`survey-banner.js`).
  - The case data reader sets `data-no-trackers`, and `consent.js` never loads Clarity or Ko-fi on such a page.
  - The four worksheets carry `data-clarity-mask`. The DS-260 and I-864 worksheets use no browser storage; the statement builder and the 221(g) history worksheet use session storage.
  - The Zenodo snapshot is CC BY 4.0, holds aggregates only, and withholds statistics under 10 cases and state or airport counts under 5.
- **Funding:** no claims to check beyond the Ko-fi link.

### Fixes to approve

**P1 (privacy, incomplete):** two tools keep data in local storage, which the privacy page does not mention. The interview question bank stores the questions you mark as known (`avg-qb-known`), and the naturalization checklist stores the items you tick (`avg-natz-prep`). Both stay on your device, survive closing the browser, and hold no personal details. Proposed new paragraph under "Browser-stored worksheet data": "Two tools remember your progress in your browser's local storage: the [interview question bank] keeps the questions you mark as known (avg-qb-known), and the [naturalization checklist] keeps the items you tick (avg-natz-prep). They hold no personal details, never leave your device, and stay until you clear your browser's site data."

**P2 (format):** the privacy page shows "Last updated: 5 December 2026" in its own style, without `<time>`. It needs the standard date line to carry "Last reviewed".

**EP1 (overstated):** the editorial policy says "A badge next to each source link says what kind of source it is". 24 of 103 pages carry badges. Proposed: "Where a page lists its sources, a badge next to each one says what kind of source it is".

**AB1 (incomplete list):** the About page's official resources describe US Preclearance as "Ireland, Canada and Abu Dhabi". CBP runs preclearance at other airports too (cbp.gov refuses this session, so I have not listed them). Proposed: "including Ireland, Canada and Abu Dhabi", which matches the airports `/guide/us-entry` covers.

### For Erin

**AB2 (privacy):** the About page thanks "Nikki, a brilliant former moderator of the Track My Visa community" by first name. CLAUDE.md allows "Erin" only. If Nikki agreed to be named, keep it; otherwise say "a former moderator of the Track My Visa community".

**Not checked:** the Discord server link and the SSA POMS link under Official resources (ssa.gov refuses this session).

## After sign-off

1. I apply the approved fixes.
2. I stamp "Last reviewed" with the sign-off date on the hub, and take it off `NO_REVIEW_DATE_YET`.
3. Batch 2 is the eight public charge child pages.

### Batch 3 applied 10 December 2026

Erin approved P1, P2, EP1 and AB1, and confirmed Nikki agreed to be named (AB2: no change). The preclearance entry reads "Airports in Ireland, Canada, Abu Dhabi and elsewhere". The five pages show "Last reviewed 10 December 2026" and leave `NO_REVIEW_DATE_YET`. About and the editorial policy gain a one-line page history; the privacy page records the change under "Changes to this policy", which now carries `id="page-history"`. Funding moves its "Last updated" date to 10 December so the reviewed date does not follow it.

## Batch 4a: the checklists and small tools (checked 10 December 2026)

Pages: `/tools/case-data-reader`, `checklist-binder`, `checklist-i130`, `checklist-interview`, `checklist-medical`, `checklist-nvc`, `green-sheet`, `history-worksheet`, `interview-dates`, `interview-day-sheet`, `interview-emails`, `master-checklist`, `workbook`.

### Confirmed

- **Green sheet:** 22 CFR 42.81(e) (reconsideration within a year, no new fee), 42.83(b) and 42.43(a) (suspending action and returning a petition to USCIS) say what the page says. eCFR, 1 December 2026.
- **I-130 checklist:** 8 CFR 204.2(a)(1), (a)(2), (d)(2)(i) to (v) and (vii), (f)(1), (f)(2)(i) to (v), (f)(4), (g)(1), (g)(2)(i) to (iv), (g)(4), (g)(5) and (i)(1) each hold the rule the page gives them: legitimation before 18, adoption before 16 with 2 years of legal custody and residence by court or agency order, no derivatives for an immediate relative's spouse or child, derivatives for F4 spouses and children, automatic conversion to F3 on marriage. 8 CFR 103.2(b)(3) (certified translations) and (b)(5) (USCIS "may, at any time, request submission of an original document") match the quotes. eCFR, 1 December 2026.
- **NVC checklist:** "I-864 (wet-signed by sponsor)". The I-864 instructions (edition 08/24/26, p. 4) reject a stamped or typed name and accept a scan of the original handwritten ink signature.
- **Interview checklist:** "the State Department rescinded the guidance behind them on 10 September 2026". The court's Opinion and Order of 9 December (CLINIC v. Rubio, ECF 150, pp. 8 to 9 and 19) says posts got their first written guidance by cable on 10 September 2026. This matches `/news#pause-rescinded`.
- **Interview day sheet:** police certificates from a country of nationality lived in for 6 months or more and any other country lived in for a year or more. This matches 22 CFR 42.65(c)(1).
- **Interview date checker:** "INA 203(g): one year" matches `/guide/after-interview/221g`.
- **Medical checklist:** VisaMedicals' US page (fees "as of 1st December 2025") charges £400 for adults 45 and over (medical and X-ray), £430 for 25 to 44 (adds blood tests) and £450 for 18 to 24 (adds blood and urine tests). The page's "base £400 for adults 45+, £430–£450 for younger adults" is right.
- **Workbook:** names Nikki, who agreed to be named (batch 3). The Track My Visa mention links to trackmyvisa.com.
- **History worksheet, interview emails, master checklist, case data reader, binder:** no figures or legal claims beyond those confirmed elsewhere on the site.

### Fixes to approve

**MD1 (privacy):** `/tools/checklist-medical` quotes three members under their Discord names ("Nikki", "Aqua", "Jeffnar") with personal details: travelling with a baby and a husband, being over 40, a fear of needles. CLAUDE.md allows "Erin" only. Nikki agreed to be named on /about; nobody has recorded consent from the other two. Proposed: label each account "Member, July 2026" and so on, and cut the baby, husband, age and needles details. Keep arrival times, order of tests, cost and time taken.

**MD2 (wrong, correction):** the same page says "Over 40? Expect extra blood test fee (~£30)", and the June account says "£430 (over 40 = extra blood test fee)". The clinic's schedule runs the other way: blood tests come in under 45 and cost more, not over 40. Proposed: replace the bullet with "The clinic charges by age: £400 at 45 and over, £430 at 25 to 44, £450 at 18 to 24 (VisaMedicals, fees from 1 December 2025)", and drop the bracket from the account.

**MD3 (wrong, correction):** "vaccines £20–80 each". The clinic lists vaccines at £25 (influenza) to £100 (pneumococcal). Proposed: "vaccines £25 to £100 each".

**MD4 (contradiction):** the page opens with a "Critical" box ("You must attend the US Embassy for document check on the same day as your medical… window 11:45 AM to 2:30 PM") and repeats the window in three more places. The next box says that since 3 December 2026 London checks documents only on interview day. Proposed: remove the "Critical" box, and put the doc-check window, the coffee-break tip and "staff notify embassy if late" under one heading, "If London restarts the same-day document check", linking to `/guide/medical#doc-check-cancelled`. This is an update, not a correction: the box was right when written.

**MD5 (case count):** "Based on 15+ real experiences at VisaMedicals London (October 2025 – July 2026)" with three accounts shown. The methodology page asks for an exact count. Proposed: "Member-reported: 3 accounts shown, from about 15 shared in the TMV Discord between October 2025 and July 2026", unless you have the exact number.

**NVC1 (wording, correction):** the NVC checklist says a police certificate is needed from the country of residence or nationality "if they have lived there more than 6 months" and from any other country "where they lived more than 12 months". 22 CFR 42.65(c)(1) says "at least six months" and "at least one year". Someone with exactly 6 months or 12 months would read the page as exempt. Proposed: "6 months or more" and "a year or more", matching the interview day sheet.

**I130-1 (citation, correction):** the name-change line cites "8 CFR 204.2(d)(2)(i), (f)(2)(v), (g)(5)". For a child petition the name-change rule is (d)(5); (d)(2)(i) covers a child born to married parents. Proposed: "(d)(5), (f)(2)(v), (g)(5)".

### Not checked

- Police certificates "every applicant aged 16 or over" and "any country where they were arrested" (NVC checklist and day sheet). 22 CFR 42.65 sets no age and lets an officer ask for a certificate wherever a record may exist. The age and arrest rules sit in 9 FAM 504.4 and the State Department reciprocity pages, which refuse this session.
- ACRO "£70 / up to 20 working days" and "12 months for embassy purposes". ACRO's page builds its text with script, so I could not read it.
- Medical results "valid for 6 months" and entry within the same 6 months (date checker, day sheet, emails).
- "USCIS accepts only the 08/24/26 edition from 1 October 2026" (listed as unchecked in PR #367).
- The embassy phone number on the day sheet.

### For Erin

1. Apply MD1 to MD5, NVC1 and I130-1?
2. MD5: do you have the exact number of medical accounts behind "15+"?

### Batch 4a applied 10 December 2026

Erin approved MD1, MD2, MD3, MD5, NVC1 and I130-1, and asked to leave the document-check content as it is (MD4: no change). She has no exact count for the medical accounts, so the page says "3 accounts shown, from about 15 shared".

- **Medical checklist:** the accounts read "Member, July 2026" and so on, without names, the baby and husband, age or needles. The fee by age and vaccine prices cite VisaMedicals (fees from 1 December 2025).
- **NVC checklist:** "6 months or more" and "a year or more", with a link to 22 CFR 42.65(c)(1). The shared ACRO item in `checklist-data.js` says "6 months or more" too, so `?v=` moved to `20261210t14` on the six pages that load it.
- **I-130 checklist:** the name-change cite reads 8 CFR 204.2(d)(5).
- Three corrections entries: `c-2026-12-10-medical-fees`, `c-2026-12-10-police-thresholds`, `c-2026-12-10-i130-name-change`. Each edited page has a page history line.
- The 13 pages show "Last reviewed 10 December 2026" and leave `NO_REVIEW_DATE_YET`. Eight had no date line before; the other five move "Last updated" to 10 December so the reviewed date does not follow it. The day sheet's print footer says "Reviewed 10 December 2026".

**Same wording elsewhere, not changed:** `/guide/nvc/documents` ("more than 6 months", twice) and `/guide/interview/on-the-day` ("more than 12 months") repeat the NVC1 thresholds. They are guide pages outside this batch.

## Batch 4b: relationship evidence, household and worksheets (checked 10 December 2026)

Pages: `/tools/relationship-evidence` and its nine example pages, `/tools/i864-household`, `/tools/worksheet-ds260`, `/tools/worksheet-i864`.

### Confirmed

- **Example pages:** every 8 CFR 204.2 citation holds the rule the page gives it (eCFR, 1 December 2026):
  - (a)(1)(i)(A): the five-year rule after a green card through marriage, its two exceptions, and refiling after 5 years.
  - (a)(1)(iii)(B): the six kinds of bona fide marriage evidence.
  - (a)(2) and (a)(4): F2A derivatives, and no derivatives for immediate relatives.
  - (d)(2)(i), (iii), (iv), (vii)(A) to (E): parents' marriage, the bona fide relationship of a father and his child born to unmarried parents, stepchild before 18, adoption before 16, custody by court order, residence evidence, time counted in aggregate, the Hague bar and its exception for a citizen living abroad.
  - (d)(4), (f)(1), (f)(2)(i) to (v), (f)(4), (g)(1), (g)(2)(i) and (iv), (g)(4), (g)(5).
  - (i)(1)(i) and (iii), (i)(2), (i)(3): F1 to F3 on marriage, F3 to F1 or IR on divorce, IR2 to F1 at 21, F2A to IR and F2B to F1 on naturalization.
  - 8 CFR 103.2(b)(5) on originals.
- **Stepchild example:** a conditional green card when the marriage is under 2 years old at admission (INA 216).
- **Unmarried son or daughter example:** the F1 beneficiary's written choice to stay in F2B (INA 204(k)).
- **Household tool and I-864 worksheet:** the 2026 HHS poverty guidelines (91 FR 1797, 15 January 2026; GovInfo text) match every 100% figure for the 48 states, Alaska and Hawaii, and the per-person additions ($5,680, $7,100, $6,530). The 125% figures for the 48 states are exact. 8 CFR 213a.1 starts the new figures on the first day of the second month after publication, which gives 1 March 2026.
- **8 CFR 213a.2:**
  - 125% of the guidelines; 100% for a sponsor on active duty sponsoring a spouse or child.
  - A joint sponsor must meet the test for their own household size.
  - Assets 3× for a citizen's spouse or a child aged 18 or over, 5× otherwise.
  - No quarter after 31 December 1996 counts toward the 40 if the immigrant got a federal means-tested benefit in it.
- **I-864 instructions (08/24/26):** household size counts relatives added through an I-864A only if they share the sponsor's principal residence.

### Fixes to approve

**WI1 (wrong, correction):** the I-864 worksheet says "Non-US-sourced income counts as $0." The I-864 instructions (p. 11) count the income on your US tax return, and let you use a foreign return to show income not subject to US tax. Proposed: "Foreign income counts only if it shows on your US tax return, or on a foreign return for income that was not subject to US tax (Form I-864 instructions, p. 11)." The rest of the paragraph (the Foreign Earned Income Exclusion, and London asking for a joint sponsor) stays.

**IH1 (as-of date):** the household tool ends "Data current as of June 2026", but the tool already reflects the October form edition. Proposed: "Figures checked 10 December 2026 against the 2026 HHS poverty guidelines (91 FR 1797)."

**RE1 (citation, update):** the unmarried son or daughter example says a son or daughter who marries after you file moves to F3, citing 204.2(i)(1)(i). That paragraph covers F1 only. The same sentence covers an IR2 child, which is (i)(1)(ii). Proposed: "(i)(1)(i)–(ii)".

**RE2 (member-reported, no count):** the evidence template quotes RFEs and Notices of Intent to Deny "that members shared" in six places, and says "USCIS's RFEs say" in three of them. The methodology page asks for a count of cases. Proposed: label the passages "Member-reported" with the number of RFEs and NOIDs behind them, and change "USCIS's RFEs say" to "RFEs that members shared say".

**RE3 (date only):** the template's source list says 8 CFR 103.2 "Text current to 12 November 2026". Proposed: "1 December 2026", the date I checked it.

### For Erin

1. **RE2:** how many RFEs and NOIDs are behind the quotes? If you don't know, I'll write "from RFEs and NOIDs members shared in 2026" without a number, and flag it.
2. **AS1 (unresolved):** the household tool and the I-864 worksheet compute the asset test against 125% of the guidelines. 8 CFR 213a.2(c)(2)(iii)(B) and the I-864 instructions (p. 12) both say "the Federal poverty line" or "the current Federal Poverty Guidelines", which 8 CFR 213a.1 defines as the HHS figure (100%). USCIS's I-864P page and 9 FAM 302.8 may say 125%; neither loads here, and the 9 FAM 302 PDF you uploaded has no readable text layer. I have not changed anything. If you can upload the I-864P page or 9 FAM 302.8-2, I'll settle it.

### Not checked

- 9 FAM 601.14 and 601.14-2, 1 USCIS-PM E.6(B), 6 USCIS-PM B.6, 7 USCIS-PM A.4(B)(3) quotes.
- CBP I-94 history covering 10 years.
- The "12 months of business bank statements, commonly requested by NVC" line, which the tool already labels as practice, not a rule.

### Sources Erin supplied, 10 December 2026

- **USCIS I-864P page** (effective 1 March 2026, last reviewed 27 February 2026): every 100% and 125% figure in the household tool matches, including the rounded 125% figures for Alaska ($33,813 for 2, +$8,875 each) and Hawaii ($31,113 for 2, +$8,163 each). The I-864 worksheet's table for the 48 states matches too.
- **9 FAM 302.8** (CT:VISA-2079, 25 September 2024): it says an I-864 that is properly filed and not fraudulent is "normally sufficient", and it sends officers to 9 FAM 601.14 for how to review one. It does not give the asset multiple.
- **9 FAM 601.14** (CT:VISA-2149, 22 April 2025), uploaded by Erin:
  - **AS1 settled.** 601.14-6(d)(2) and (3) measure the asset shortfall against "the minimum Federal poverty income requirement", the 125% test that 601.14-6(a)(2) and 601.14-13(e)(1) set. Five times the gap; three times for immediate relative spouses and children of US citizens. Both tools are right to use 125%. 8 CFR 213a.2 and the I-864 instructions say "Federal poverty line", so the tools should cite 9 FAM for the 125% base.
  - 601.14-6(a)(2): income is "total unadjusted income as shown on the tax return". This backs WI1.
  - 601.14-6(d)(2): assets must be "available in the United States for the applicant's support and must be readily convertible to cash within one year". The household tool gives the one-year rule but not the US-availability rule (AS2 below).
  - 601.14-12(a)(1): officers should not require an ink signature; a photocopy of the signed I-864 is enough, and a typed name is not. This fits "wet-signed" on the NVC checklist.

**AS2 (incomplete, update):** the household tool and the I-864 worksheet give the 3× and 5× asset rule with 8 CFR 213a.2 as the source. Proposed: add "measured against the 125% figure (9 FAM 601.14-6(d)(2)–(3))", and in the household tool add that the sponsor's assets must be available in the United States for the immigrant's support (same paragraph).

### Batch 4b applied 10 December 2026

Erin approved IH1, RE1, RE2, RE3 and AS2. For WI1 she kept the practical point: the worksheet now says "In practice, non-US-sourced income counts as $0" and cites 9 FAM 601.14-6(a)(2) (income is what the US tax return shows). For RE2 the label reads "RFEs and NOIDs members shared in 2026", with no count.

- No corrections entries: every change narrows, labels or adds a source; none fixes a wrong fact.
- The five edited pages have a page history line and a "What changed" link.
- The 13 pages show "Last reviewed 10 December 2026" and leave `NO_REVIEW_DATE_YET`. None had a date line before.

## Batch 5a: the data hub and member-data pages (checked 10 December 2026)

Pages: `/data`, `/data/methodology`, `/data/how-long`, `/data/interviews`, `/data/interview-letters`, `/data/wait-times`. Snapshot pages draw their charts from the 9 December 2026 snapshot, which matches the Zenodo release of that date (version 25014171, 261 members).

### Confirmed

- **Hub:** London last sent letters on 14 July 2026, for DQ dates up to 14 April 2026 (`interview_letter_drops.csv`).
- **Wait times:**
  - NVC on 7 December 2026: document review at 24 September (74 days), case creation at 2 November (35 days), Public Inquiry Forms at 1 December (`nvc_timeframes.csv`). "About 11 weeks" to DQ fits 74 days.
  - 148 days from the 14 July drop to the snapshot, longer than any earlier gap (the longest was 45 days).
  - Track My Visa's weekly moves out of Received, "0–6 in September to 22 and 19 in early November", match its blog post of 16 November 2026.
- **How long:**
  - 786,723 immediate-relative I-130s pending at the end of June 2026 (`ir_quarterly.csv`, FY26 Q3).
  - 23.8 months is that queue at the April–June decision rate (82,636 approved plus 16,661 denied).
  - The arithmetic holds:
    - 6 March 2025 is 21.1 months before 10 December 2026.
    - Clearing 21 months of filings in 13 months is 1.6 times the filing rate.
    - At half the filing rate the queue takes 42 months.
    - DQ 14 April 2026 is almost 8 months back.
  - The 6-month medical and 12-month ACRO lines match the rest of the site.
- **Interviews:** the pause dates (21 January to 21 August 2026) match the pause glossary.
- **Methodology:** the NCHS data presentation standards for proportions (Parker et al., 2017, Series 2 No. 175) use 30 as the minimum sample size.

### Fixes to approve

**WT1 (date):** wait-times says "Updated 7 December 2026. NVC figures as of 30 November 2026." The NVC figures in the row above are the 7 December ones. Proposed: "NVC figures as of 7 December 2026."

**ME1 (overstated, update):** methodology says the 30-case flag "follows the minimum sample size" in the NCHS standards. NCHS suppresses estimates below 30; the site shows them with a flag and hides them only below 10. Proposed: "The 30-case mark comes from the National Center for Health Statistics standards for proportions, which hide estimates based on fewer than 30 cases ([Parker et al., 2017](https://www.cdc.gov/nchs/data/series/sr_02/sr02_175.pdf)). We show them with a flag instead. The 10-case floor is our own."

**DL1 (format):** none of the six pages has the standard date line. `/data/how-long` shows "Reviewed <time>" in its own style, methodology says "Last reviewed 3 December 2026" in plain text, and the three snapshot pages show only "Snapshot taken". Proposed: the standard line under each H1, keeping "Snapshot taken" where it is.

### For Erin

**HL1 (Track My Visa source):** `/data/how-long` says USCIS reached priority dates around 6 March 2025 "according to Track My Visa", citing "its front-of-line report of 19 November 2026" and linking to the trackmyvisa.com homepage. Track My Visa's blog post of 16 November puts the front of the line at 25 February 2025, and I can't find a 19 November report on the site. `/data/wait-times` gives the same 6 March date without a source. If the 6 March date came from a post in the Track My Visa Discord, CLAUDE.md asks for it to read as a member post, for example "members in the Track My Visa Discord reported approvals for petitions filed around 6 March 2025 (19 November 2026)". Where did it come from?

### Not checked

- `/data/how-long` member figures not in the Zenodo snapshot: "about 19 DQs a month from September 2025 to March 2026, and only 14 in total from April to November", and the 10-to-27-day median document review for DQs in January to March 2026. They come from the live member data, which I can't reach from here.
- USCIS's field-office figure of 29.5 months for 8 in 10 cases on 25 November 2026 (uscis.gov refuses this session).
- London rebooking canceled interviews into January 2027.

### Erin's answers, 10 December 2026

- **USCIS field-office figure:** Erin read egov.uscis.gov/processing-times on 10 December 2026: I-130, US citizen filing for a spouse, parent or child under 21, all field offices, "80% of cases are completed within 29.5 months". The figure is unchanged. **US1 (date only):** change "on 25 November 2026" to "on 10 December 2026".
- **HL1:** the 6 March 2025 front-of-line date came from a post in the Track My Visa Discord. Proposed wording:
  - how-long, first mention: "By 19 November, members in the Track My Visa Discord reported approvals for petitions filed around 6 March 2025."
  - how-long, method note: "The front of the line was 6 March 2025 in the last report members posted in the Track My Visa Discord (19 November 2026)".
  - how-long, sources: "Track My Visa, 16 November 2026; a member post in the Track My Visa Discord, 19 November 2026".
  - wait-times: "In November, members in the Track My Visa Discord reported the front of the line at priority dates around 6 March 2025."
- **January 2027 (LJ1):** Erin's sources are a Reddit post (DQ May 2026, interview in the last week of January 2027) and a member who was DQ in February 2025, transferred to London and was scheduled for 13 January 2027. Neither is a canceled interview being rebooked: both are new appointments. A May 2026 DQ with a London interview would also mean London scheduled a case past the 14 April 2026 DQ cut-off of the last drop, which the site says has not happened since 14 July. Reddit is a lead under CLAUDE.md, not a source. Open question for Erin before any change.

### Batch 5a applied 10 December 2026

Erin approved WT1, ME1, DL1, US1 and HL1.

- `/data/how-long`: the 6 March 2025 date reads as a member post in the Track My Visa Discord in all three places; the USCIS figure reads "on 10 December 2026" with a link to USCIS processing times; the "Reviewed" span becomes the standard date line.
- `/data/wait-times`: "NVC figures as of 7 December 2026"; the front-of-line sentence credits members in the Track My Visa Discord.
- `/data/methodology`: the small-samples rule says NCHS hides estimates below 30 and the site flags them; the plain "Last reviewed 3 December 2026" becomes the standard date line.
- The six pages show "Last reviewed 10 December 2026" and leave `NO_REVIEW_DATE_YET`. The three edited pages have a page history line.
- No corrections entries: these changes relabel a source, update dates and narrow a description.

**Still open (LJ1 and the 7 December letter):** Erin confirmed a London applicant received a new interview letter on 7 December 2026 (DQ May 2026, interview in late January 2027), reported on Reddit. Several pages say London has sent no letters since 14 July 2026. That update goes in its own data PR.

### HL1 follow-up, 10 December 2026

Erin confirmed that Track My Visa itself posted the 19 November front-of-line update in its Discord. No member posted it. The how-long and wait-times wording now credits Track My Visa's Discord post. This is an exception to the CLAUDE.md rule that treats Discord posts as member posts: that rule covers posts by members, and this post came from Track My Visa.

## Batch 5b: official-data pages and escalations (checked 10 December 2026)

Pages: `/data/i130-us`, `/data/family-visas`, `/data/tracker-vs-uscis`, `/data/uk-born`, `/data/escalations`.

uscis.gov, travel.state.gov and ohss.dhs.gov refuse this session (403), and CourtListener timed out. Official figures were checked against the extracts in `data/official-stats/`, which AVG built from those agencies' files, and every derived figure was recomputed. That is a consistency check. A primary check needs the agency files.

### Confirmed

- **i130-us:** all 11 immediate-relative rows (received, approved, denied, denial rate) and all 11 office rows match `ir_quarterly.csv`. Derived figures recompute: 64% and 61% fall in approvals; 38% fewer receipts; service centers 63% then 8% of pending; field offices 40% then 97% of receipts; 38% fall in approvals from Q2 to Q3; nine straight quarters at 6.7% to 10.0%. FY2025 and FY2026 preference rows match `uscis_quarterly_forms_extract.csv`; the FY2024 preference rates recompute from the page's own counts. I-129F rows match the extract. I-751 and N-400 decisions and rates recompute (10,994; 23,090; 161,618; 67,565; 2.2% to 5.7%; 11.2% to 18.6%). The 46% fall in family visas (February 2026 against February 2025) recomputes from family-visas.
- **family-visas:** all 29 London monthly rows match `london_issuances.csv`; median 128. All 10 Report of the Visa Office rows match `rvo_fy2015_2024_london_and_uk_born.csv`. Every pause-table row adds up and its share recomputes; 98% and 11% falls recompute.
- **tracker-vs-uscis:** the quarter gaps recompute from the embedded snapshot (largest 0.7 months, July to September 2025; others under a week); 174 members; 10 since April 2026; coverage never above 2.6% or three a month; earliest approval May 2025; 237 of 247 (96%). USCIS medians match the extract. UK-born state counts match `ohss_uk_born_by_state.csv` (total 8,990); top five 47% of members and 51% of UK-born; the "other states" shares and the lean towards North Carolina, Virginia, Washington and Massachusetts are right.
- **uk-born:** every table matches the OHSS extracts (by year, by class, by state). All shares and derived claims recompute: 0.7%; 59%; steady at 9,020 to 9,720 since 2020; citizens outnumber green cards in 6 of 10 years, every year since 2021; 45% and 47% in four states; 57% already in the US; 21 months to publication.
- **escalations:** the headline figures match the 9 December snapshot and `data/i130-approvals-2026.csv` (urgent expedites excluded): 513 spouse approvals; 158 of 170 since August; 8% in January to mid-February (16 of 211); 18.2 against 20.8 months; typical gaps 31 and 32 days; 79 and 36 people; longest writ wait 74 days, next 66; 23 of 80 petitioner interviews; six urgent expedites; RFE response before approval 8.8%, 36 of 45 before August; January to mid-February median wait 12.7 months. USCIS comparison figures match `ir_quarterly.csv` and `i130_monthly_all.csv` (16.5% September, 14.2% October). The chart descriptions match the snapshot.

### Fixes to approve

- **ES1 (correction):** three "Show the numbers" tables on escalations still hold the counts from before the 9 December update. The text and charts use the new counts.
  - Approvals by month, December: the table says 9 (1, 2, 5, 1); the data says 19 (2, 6, 8, 3). The table adds to 503, not 513. This is why `npm test` test "escalations snapshot matches the tables on the page" fails on main.
  - Same place in the queue: inquiries 13 people, 18.9 months, longest 20.9; demand letter 50, longest 20.9; writ 19, 19.1 months. The data says 16, 19.4 (19.45), 21.6; 53, 21.2; 20, 19.2.
  - Days to approval: the table has the old 77 and 35 people. New counts: demand letter 30, 7, 14, 8, 8, 5, 3, 3 and one at 124 days (a new 113–126 row); cumulative 38%, 47%, 65%, 75%, 85%, 91%, 95%, 99%, 100%. Writ 7, 10, 5, 8, 5, 1; cumulative 19%, 47%, 61%, 83%, 97%, 100%.
- **TV1 (correction):** tracker-vs-uscis says "Five states lead both lists: California, New York, Texas, Florida and Massachusetts." Florida has 4 members, fewer than North Carolina, Washington and Virginia (5 each), and Massachusetts ties New Jersey for fifth among UK-born green card holders (340 each). Proposed: "The five states with the most UK-born green card holders, California, New York, Texas, Florida and Massachusetts (tied with New Jersey), took 47% of members and 51% of UK-born green card holders."
- **TV2 (correction):** tracker-vs-uscis counts 442 London visas for "Children under 21 of U.S. citizens (IR2, CR2)". IR2 and CR2 add to 432; the other 10 are IH3, Hague adoptions, which family-visas leaves out. Proposed: 432 (6.3%), London total 6,826, spouses 54.7%, parents 12.6%, other relatives 26.4%.
- **FV1 (correction):** family-visas says London's 4,400 a year since 2022 is "back to where it was before Covid". 4,399 and 4,369 are above every year from 2015 to 2019 (3,816 to 4,231). Proposed: "It has issued about 4,400 a year since, a little more than the 3,800 to 4,200 a year before Covid."
- **I1 (date only):** i130-us gives the USCIS field-office figure "on 25 November 2026". Erin read 29.5 months on 10 December. Change to "on 10 December 2026", as on how-long.
- **I2 (wording):** i130-us says USCIS approved fewer petitions in April to June 2026 "than in any of the 11 quarters below". That quarter is one of the 11. Proposed: "than in any of the other 10 quarters below".
- **I3 (layout):** i130-us has "Reviewed 9 December 2026." inside a section intro. Remove it; the standard date line replaces it.

### For Erin

- **I4:** i130-us says "USCIS has not announced or explained the move. Checked 27 November 2026." Is that still true on 10 December? If you haven't rechecked, it keeps the 27 November date.
- **FV2:** family-visas says "as of 20 October 2026" the State Department had published no monthly figures after February 2026. I can't reach travel.state.gov. Has March 2026 or later come out? If not, the date moves to the day you check.

### Not checked

- The USCIS, State Department and OHSS source files themselves (all refuse this session). The I-751 and N-400 counts exist only on the page; there is no extract.
- Worldwide pause-country monthly counts, diversity visas falling to zero and the employment-based 7,910 and 7,934: no extract in the repo.
- The pause dates (21 January to 21 August 2026) and the court vacating it: the site cites the State Department page of 28 August 2026 and the news item; I couldn't open either source.
- OHSS: 12.8 million green card holders, 8.7 million eligible to naturalize, and the June 2026 publication date.
- That people born in Great Britain can't enter the diversity lottery and people born in Northern Ireland can (State Department instructions).
- "USCIS states that administrative closures and transfers are missing" from pending totals (USCIS report footnote).
- Escalations: the 14 of 190 timeline-form RFE figure (not in the snapshot) and the five RFE, NOID and denial cases (Discord posts).

### OHSS Legal Immigration and Adjustment of Status Reports (Erin uploaded, 10 December 2026)

Erin uploaded the fiscal year 2020 to 2024 Q4 reports. Tables 1A (green cards) and 3 (naturalizations) give a primary check of the uk-born page's national totals:

- All new green cards: 707,362 and 740,002 for 2020 and 2021 match the page (707,360; 740,000) within rounding. 2022 to 2024 differ by 346, 730 and 7,330, and all new citizens by up to 2,250. The reports are preliminary; the Yearbook the page uses is final, so the page keeps the Yearbook figures.
- The reports count by country of nationality, not birth, so they can't check the UK-born rows. UK nationals run 9% to 15% above the page's UK-born green cards and 14% to 17% above its UK-born new citizens in every year, and stay steady from 2020 (10,215 to 10,850 green cards). That fits the page's "steady since 2020".
- 57% already in the US: the 2024 report gives 782,770 adjustments of 1,356,760 (57.7%); the page's figure comes from the Yearbook state table (57.4%). Both round to 57% or 58%; no change proposed.

No fixes come from these files.

### Batch 5b applied 10 December 2026

Erin approved ES1, TV1, TV2, FV1 and I1 to I3. I4 and FV2 stay open: both dates stand until Erin rechecks.

- `/data/escalations`: the December row, the same-queue table and the days-to-approval table now match the 9 December snapshot. The days table gains a 113–126 row for the one demand letter approved at 124 days. The escalations snapshot test passes.
- `/data/tracker-vs-uscis`: TV1 wording; TV2 sets children to 432 and London to 6,826 in the snapshot, the key and the chart description. `api/dashboard.js` no longer maps IH3 into children's visas, so the next snapshot refresh keeps 432.
- `/data/family-visas`: FV1 wording.
- `/data/i130-us`: USCIS figure dated 10 December 2026; "the other 10 quarters"; the inline "Reviewed 9 December 2026" removed.
- All five pages show "Last reviewed 10 December 2026" and leave `NO_REVIEW_DATE_YET`. The four edited pages have a page history line. `/data/uk-born` has no changes.
- Corrections: four entries (escalations tables, tracker states, tracker children, London before Covid).
- `test/data-pages.test.js`: `page-history` may appear on more than one data page (the same change is in PR #373).

## Batch 6: /life, glossary, English test, news, home and tools (checked 10 December 2026)

The last six pages in `NO_REVIEW_DATE_YET`. Three are hubs (home, news, tools) that summarize facts the stage and data pages already carry; I checked those against the pages reviewed in earlier batches and the 7 December update (PR #373).

### Confirmed

- `/life`, sponsor moves: I-865 within 30 days (8 CFR 213a.3); fine $250 to $2,000, or $2,000 to $5,000 with knowledge of benefits (INA 213A(d)(2), 8 USC 1183a). The page's "$250 to $5,000" holds.
- `/life`, carry rule and AR-11: 8 USC 1304(e) and 1306(b) set fines of up to $100 and $200. Both are misdemeanors, and 18 USC 3571(b)(6) raises the cap to $5,000, so the page's "up to $5,000" holds. 30 days in jail matches both sections.
- `/life`: register at 14 within 30 days (8 CFR 264.1(g)); I-751 90-day window, late filing with good cause, and termination for failing to appear (8 CFR 216.4); card valid for re-entry after less than a year abroad (8 CFR 211.1(a)(2)); N-400 rules (8 CFR 316.5(c)(2), 316.2(a)(5), 334.2(b)).
- `/life`, health insurance: 60-day special enrollment period (45 CFR 155.420(c)(1)); living abroad meets the prior-coverage rule (155.420(a)(5)).
- `/life`, tax: Form 8938 thresholds (26 CFR 1.6038D-2); pension exception from PFIC reporting (26 CFR 1.1298-1(c)(4)); 5% a month penalty for unreported foreign gifts (26 USC 6039F(c)); Form 3520 $100,000; the $20,116 (2025) and $20,573 (2026) gift thresholds (irs.gov).
- `/life`, UK passports from the US: fast track £192/£206 and £156.50/£170.50, the £34.50 admin fee, the £125 emergency travel document and that it is non-refundable (GOV.UK).
- `/life`, TSA ConfirmID: $45, non-refundable, per person for 10 days of travel, and only if TSA can verify you (Federal Register 2025-21830, 3 December 2025, which replaced the $18 fee in 2025-20474).
- English test: second attempt within 90 days (8 CFR 312.5(a)); re-examination no sooner than 60 days (8 CFR 335.3(b)). "Usually 60 to 90 days" holds. Speaking is judged from your interview answers (8 CFR 312.1(c)(1)).
- Glossary: the definitions match the regulations checked in earlier batches.
- Home: stage lines match the stage pages and the 7 December wording. The date lines say "Data reviewed 10 December 2026".
- News: items come from `news.js`, checked in PR #373.

### Fixes to approve

- **LF1 (privacy).** `/life` names two members in the credit section: "Titus" (card heading and text) and "Ranger, a community member". Proposed: "One member: authorized user for 8 months before moving" and "A community member puts it this way".
- **LF2 (privacy).** The GC and SSN timeline data in `/life` carries 58 member names or usernames in the page source, with free-text notes ("Husband had prior J1 SSN", and others). The page never shows either field; it uses only state, dates and the two "interrupted" flags. Proposed: delete `name`, `ssn_note` and `gc_note` from every row. The chart, medians and filters don't change.
- **LF3 (citation).** FBAR due date: the page cites 31 CFR 1010.306(c), which still says 30 June. The 15 April date with an automatic extension to 15 October comes from Pub. L. 114-41, §2006(b)(11). Proposed: cite the public law.
- **LF4 (citation).** Form 8621 thresholds ($25,000; $50,000 married filing jointly) are cited to IRC §1298(f), which only requires reporting. The dollar figures come from 26 CFR 1.1298-1(c)(2). Proposed: add that citation.
- **LF5 (citation, optional).** Add 18 USC 3571(b)(6) beside the two "up to $5,000" fines, since the immigration sections alone say $100 and $200.
- **LF6 (citation, optional).** The TSA fee cites a Houston Airports article. Proposed: replace it with Federal Register 2025-21830.
- **LF7 (spelling).** `/life` says "misdemeanour" in the AR-11 item and "misdemeanor" in the carry item. Proposed: "misdemeanor" in both. (`/guide/us-entry` and the corrections log also use the UK spelling; I've left those.)
- **ET1 (citation, optional).** English test: add 8 CFR 312.5(a) and 335.3(b) beside "usually 60 to 90 days".
- **Date lines.** Standard "Last reviewed 10 December 2026" line on all six pages. "What changed" only where the page has a history line (`/life` now; english-test if ET1 goes in). The home page keeps its "Data reviewed" lines.

### For Erin

- **TSA start date.** Neither Federal Register notice gives 1 February 2026 as the start of the $45 fee; the December notice took effect 3 December 2025. TSA may have announced the start date elsewhere (tsa.gov refuses this session). Keep "Since 1 February 2026", or say "TSA now charges"?
- **Nikki credit.** `/tools` and the workbook credit "Nikki's Moving to the USA Workbook". I read this as a credit Nikki agreed to rather than a member username, so I've left it. Tell me if that's wrong.

### Not checked

- UK passport fees from overseas (£116.50, £75.50, £28.64 courier): the GOV.UK fees page lists UK prices only.
- MN1 £1,000; NHS prescription £9.90; Global Entry $120; child passport $135 ($100 + $35) and $60 expedite (travel.state.gov refuses).
- The I-751 median of 22.2 months (uscis.gov refuses).
- NCSL's 19 states and DC; Massachusetts RMV, Boston Public Library and AAA prices; FICO percentages.
- REAL ID enforcement from 7 May 2025; Selective Service rules; UK ETA rule from 25 February 2026.
- Glossary: ACRO certificates valid 12 months for the embassy, and the interview letter coming from National_Visa_Center@state.gov.
- Tools: "Updated for the 08/24/26 form edition" of the I-864 (uscis.gov refuses).

### Erin's answers, 10 December 2026

- TSA start date: say "TSA now charges".
- Nikki credit: correct as it stands.

### Batch 6 applied 10 December 2026

Erin approved LF1 to LF7 and ET1.

- `/life`: the credit cards no longer name members (LF1). The GC and SSN timeline rows keep only state, dates and the two flags; the 58 names and the notes are gone from the page source (LF2). Earlier versions remain in the git history. FBAR cites Pub. L. 114-41, §2006(b)(11) (LF3); Form 8621 adds 26 CFR 1.1298-1(c)(2) (LF4); the two fines cite 8 USC 1306(b) or 1304(e) with 18 USC 3571(b)(6) (LF5); the TSA fee says "TSA now charges" and cites Federal Register 2025-21830 (LF6); "misdemeanor" in both items (LF7). The page history line lists the changes.
- `/naturalization/english-test`: retest timing cites 8 CFR 312.5(a) and 335.3(b) (ET1), with a page history line.
- Date lines on all six pages. Last updated is 10 December 2026 for /life, english-test, news and home, and 9 December 2026 (the last content change in git) for glossary and tools. `home.css` gives the line light text on the blue band (`?v=20261210t14`).
- Corrections: one entry for the two tax citations (`c-2026-12-10-life-tax-citations`). The dates and amounts were right; the cited sources didn't support them.
- `NO_REVIEW_DATE_YET` is empty. T14 is done.

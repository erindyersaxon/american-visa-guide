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

## After sign-off

1. I apply the approved fixes.
2. I stamp "Last reviewed" with the sign-off date on the hub, and take it off `NO_REVIEW_DATE_YET`.
3. Batch 2 is the eight public charge child pages.

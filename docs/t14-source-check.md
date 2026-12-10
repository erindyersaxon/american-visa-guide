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

### Unchecked

- The health, age and education claims that rest on the November 2025 cable: "visible risk factors such as obesity", "under 16 or of advanced age", "English proficiency carries particular weight". The page cites CLINIC's "State Department Redefines Public Charge Standard", which returns 403 to this session. A saved copy would settle them.
- [9 FAM 302.8](https://fam.state.gov/fam/09FAM/09FAM030208.html) (fam.state.gov fails TLS checks here).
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

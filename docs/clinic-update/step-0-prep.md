# CLINIC v. Rubio site update: Step 0 prep results

Checked 18 December 2026. Nothing on the site changed in this step.

## 0.1 Tracker data, rechecked against Supabase `form_responses` (London rows)

| Measure | Plan says | Supabase shows | Verdict |
|---|---|---|---|
| Last regular IL drop | 14 July 2026 | 9 rows with IL 14 July (117, 167, 183, 331, 332, 333, 353, 359, 373). Row 373's IL date is inferred, not reported. | Confirmed |
| "August interviews went ahead" | Yes | Row 356: the 26 August slot was cancelled under the training initiative and rebooked for 9 September with under 24 hours' notice. Approved 9 September. Row 356's IL date is also inferred. | **Wrong for one case.** One August interview was cancelled. |
| Regular ILs since | None | Only 2 London ILs after 14 July: row 414 (7 December, transferred from Casablanca, DQ February 2025) and row 415 (15 December, medical expedite) | Confirmed |
| Cancelled September interviews | 10 "for the training initiative or the pause" | 10 rows (39, 117, 167, 183, 331, 332, 333, 353, 359, 373). Reasons: 8 training initiative, 1 says "global visa pause" (39), 1 got no cancellation notice (373). Plus row 370 (DCF, 3 September), no reason. | Count confirmed; **reason wording needs fixing**: 8 gave training, 2 gave other or no reason |
| Rebooked dates | 6 October to 16 November | 9 rebooked: 6 Oct (×2), 13, 20, 21, 22, 28, 30 Oct, 16 Nov. Row 356 adds 9 September. | Confirmed for September cases; 9 September to 16 November if you count row 356 |
| Rescheduling notice dates | 6 and 23 October | Row 359 notes: rescheduled on 6 October. Row 373 notes: new IL 23 October. | Confirmed. Note: no field holds this; both come from free-text notes. |
| Still waiting | 2 (331 CR1, 370 DCF) | Same | Confirmed |
| Rebooked outcomes | 8 approved, 1 refused 212(a)(4) | Same (167 refused on 22 October) | Confirmed |
| Pause refusal recalled | Row 93, May refusal, recalled 2 October, approved | Same | Confirmed |

### Conflict with the live site

`/guide/waiting` (the "Drops stopped" card) says drops stopped "from 14 July to 7 December 2026" and that on 7 December "two applicants reported new letters: a member … and an applicant on Reddit." It suggests things "may be moving."

The tracker shows the member's 7 December letter belongs to a Casablanca transfer with a February 2025 DQ date. The plan's position ("no regular drop as of 18 December") fits the tracker. The Reddit report sits outside the tracker, so I can't confirm or rule it out. Erin needs to decide:

- (a) keep the 7 December date and say the member case was a transfer, or
- (b) adopt the plan's wording, which treats 14 July as the last regular drop.

If (b), the change counts as a **correction** under CLAUDE.md, because the card implies a drop on 7 December.

**Decided 18 December 2026: (a).** Keep 7 December on the card and say the member's letter was a case transferred from another embassy. Steps 1 and 2 must match: the plan's "no regular drop since 14 July" wording gets reworded to fit.

## 0.1 data fixes

| Fix | Status |
|---|---|
| 1. Add `reschedule_notice_at` to the Fillout form and the table | Migration `db/migrations/0024_reschedule_notice_at.sql` applied to Supabase on 19 December 2026. It backfills rows 356, 359 and 373 from their notes. Erin adds the form question: see `fillout-reschedule-notice.md`. |
| 2. Follow up with rows 331 and 370; ask 370 for the cancellation reason | Erin's task (member contact) |
| 3. No approval rate from 9 outcomes | Rule noted for Steps 1 and 2 |

## 0.1a Pause-case counts: confirmed from ECF 147-1

Armstrong Declaration, 4 December 2026, ¶¶10–11 ([CourtListener](https://www.courtlistener.com/docket/72218277/147/1/catholic-legal-immigration-network-inc-v-rubio/)):

- About **44,274** applications refused under the pause (¶10). The declaration calls the figure approximate: it "may be under- or over-inclusive." It replaces the rounded 43,000 from the 5 October declaration.
- **6,106** reconsidered as of 3 December: **3,932** approved for issuance and **2,174** refused (¶11).
- **38,168 left** is our own subtraction. The declaration doesn't state it. Label it "Our calculation."
- Footnote 2: the 2,174 "refused" include 221(g)s for missing documents, updated medicals or extra vetting. "Refused again" overstates it, so write "refused, including 221(g)s for missing documents or a new medical."
- ¶12: State can't collect interview scheduling data centrally, "even at individual posts." That supports the plan's "no London count" line with a primary source.

`/guide/interview/reinterview` already publishes 44,274 / 6,106 / 3,932 / 2,174.

## 0.2 Old pause wording: every hit

None of the hits calls the pause current. Hits needing a decision:

| File:line | Text | Action |
|---|---|---|
| `public/guide/waiting.html:84, 96–97` | "No batch was reported from 14 July to 7 December 2026, when two applicants reported new letters" | Decide per the conflict in 0.1 |
| `public/public-charge.html:281` | "links the State Department's current page on the 75-country pause" | "current page" can read as "current pause." Suggest "the State Department's page on the 75-country pause, which ended on 21 August 2026" |

Hits that are accurate and historical (no change needed):

- `public/guide/interview/reinterview.html` (pause-only section, timeline, figures)
- `public/guide/after-interview/221g.html:202, 236–238`
- `public/guide/after-interview.html:68`
- `public/guide/interview/experiences.html:75–76`
- `public/data/interviews.html:144`, `public/data/i130-us.html:211`, `public/data/family-visas.html` (chart and table), `public/data/dashboard.html:220`
- `public/data/wait-times.html:187–190`, `dashboard.html:53`, `interview-letters.html:139`, `waiting.html:99` (shared "working through cases refused under the visa pause" card)
- `public/tools/checklist-interview.html:127` ("both … pauses have been struck")
- `public/public-charge/sources.html:49, 81`
- `public/about/corrections.html:547`
- `public/js/pause-glossary.js` (the "Which pause?" glossary)

False positives (different meaning): "221(g) pauses your case" (`index.html:292`, `after-interview.html:52, 89`), "pause typing" (`statement.html`, `statement-builder.js`), "medical check paused" (`medical.html`, `reinterview.html:254`), USCIS/litigation "paused" (`i130.html:84`, `delayed-i130.html`), ACRO "suspended" (`corrections.html:327`), NIEM codes, chart code in `av-charts.js`, `guide-anchors.js`.

`public/js/news.js` holds the dated news feed. Its entries are historical and I left them out of the list.

## 0.3 Page map

| Plan step | Working title | Real page(s) | Note |
|---|---|---|---|
| 1 | What happened in 2026 | New: `/2026-timeline` | Overlaps the timeline in `/guide/interview/reinterview#pause-only` and `/news`. Decide whether to link or merge. |
| 2 | IL tracker | `/data/interview-letters`, `/guide/waiting#il-drops-paused`, `/data/dashboard` | |
| 3 | Interview prep checklist | `/guide/interview/prepare`, `/tools/checklist-interview`, `/public-charge/evidence` | The worksheet already appears on many public charge pages |
| 4 | I-864 and joint sponsor | `/public-charge/sponsors`, `/guide/nvc/financial`, `/guide/domicile` | |
| 5 | Administrative processing / 221(g) | `/guide/after-interview/221g`, `/guide/after-interview/administrative-processing` | |
| 6 | Third-country nationals | No page. Nearest: `/guide/interview/reinterview` (pause by passport) | New page or section needed |
| 7 | Police certificates | `/guide/nvc/documents` | |
| 8 | Medical | `/guide/medical` | |
| 9 | After your interview | `/guide/after-interview` | Already covers the Visa Integrity Units |
| 10 | Refused | `/public-charge/refused`, `/guide/interview/reinterview#pause-only` | |
| 12 | Sources page | `/public-charge/sources` | Decided 18 December 2026: extend this page. No `/sources/2026`. |
| 13 | Plugin | Not in this repository | |

## Other conflicts between the plan and the repository

1. **Dates.** Decided 18 December 2026: day, month spelled out, year ("7 December 2026"). This matches `docs/style-guide.md` §4.
2. **RushTranslate.** `/guide/nvc/documents` already mentions it. Check the affiliate disclosure there before you add it elsewhere.
3. **LexisNexis** (Step 4) appears nowhere on the site yet. It comes from AR p. 38, which I haven't seen.
4. **The AR (ECF 166), the opinion pages, CA2 Dkt. 62.1 and the POLITICO article** haven't been checked in this step. Later steps cite them by page, so I need the files or links before I write copy from them.

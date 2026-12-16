# NVC timelines 2026: member-reported dataset

`nvc-timelines-2026.csv` holds 220 self-reported National Visa Center (NVC) timelines that members posted
in 2026 in the [Track My Visa](https://trackmyvisa.com) Discord NVC timelines channel, up to 15 Dec 2026,
read and coded by hand by American Visa Guide on 12 and 15 Dec 2026. These are posts members wrote, not data
released by Track My Visa.

**Anonymised:** no usernames, nationalities, embassies or free-text comments, and no exact dates. Dates
are given only to the month; the gaps between milestones are stored as durations in days. Rows are in
approval-month order, shuffled within each month, so IDs (`N001`…) don't follow the order of the posts.
Rows with no approval date come last.

**Left out:** one post dated 31 Dec 2025 (that member did not post in 2026), one empty post and the
channel bot.

## Columns

| Column | Meaning |
|---|---|
| `category` | `spouse` (IR1/CR1), `child` (IR2/CR2), `parent` (IR5), `F2A`, or blank where the post didn't say |
| `priority_month`, `approval_month` | `YYYY-MM` of the priority date and the I-130 approval |
| `welcome_letter_month`, `documents_month`, `dq_month`, `interview_letter_month`, `interview_month` | `YYYY-MM` of each milestone. Blank if the post didn't give it |
| `days_approval_to_welcome_letter` | I-130 approval to the NVC welcome letter |
| `days_welcome_letter_to_documents` | Welcome letter to submitting documents. Includes time members took to gather them |
| `days_documents_to_dq` | Documents submitted to Documentarily Qualified (DQ), including any NVC RFE |
| `days_dq_to_interview_letter`, `days_interview_letter_to_interview` | DQ to interview letter, and interview letter to interview |
| `nvc_rfe` | 1 if NVC sent an RFE or rejected a document |
| `expedited` | 1 if NVC or the embassy expedited the case, at the member's request or on its own |
| `last_milestone` | The last milestone the member reported |
| `last_posted_month` | `YYYY-MM` the member last posted |

## How we cleaned it

- One row per case. Where a member posted again to update their timeline, the posts are merged; if they
  disagree, the later post wins. Two pairs of members posted identical timelines, down to the same typo, and each pair counts once.
  One member posted their own case and a sibling's; these are two rows.
- A date without a year gets the year that fits the case's other dates and the post date. A year typo is
  fixed only when the case's other dates show it (for example, a DQ in January 2025 after documents in
  December 2025).
- Month-only and approximate dates ("December 2025", "Feb 1st-ish") are blank.
- RFEs from USCIS on the I-130 don't count as NVC RFEs.
- A rescheduled or second interview uses the later date.
- Where a post gave two dates for one milestone (for example, DQ for a spouse and a child), the spouse's is used.

## Caveats

- **Members stop updating.** Many post at documents or DQ and never add the interview letter. A blank
  milestone means none was reported, not that the member is still waiting.
- **Recent months are thin.** Members post a median of about 50 days after approval, and a quarter wait
  more than 4 months, so recent approvals are under-counted. Members still waiting for a welcome letter
  rarely post at all.
- **Small samples.** Follow the [methodology](https://www.americanvisaguide.com/data/methodology):
  hide figures with fewer than 10 cases and flag those with fewer than 30.
- `last_posted_month` is not an as-of date: Discord shows an edited post under its original time.

Analysis: `python3 scripts/analyze-nvc-timelines.py`

## Changes

- 15 Dec 2026: added posts from 14 and 15 Dec. One member updated an earlier timeline with a DQ date (`N204`:
  DQ December 2026, 74 days after documents). One new timeline (`N220`, approved March 2025, DQ December 2026
  after an NVC RFE). New rows take the next free ID and sit in their approval month, so existing IDs did not
  change and `N220` comes after `N003`. The figures on /guide/nvc did not change.

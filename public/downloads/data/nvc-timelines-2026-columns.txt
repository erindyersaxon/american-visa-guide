# NVC timelines 2026: member-reported dataset

`nvc-timelines-2026-totals.csv` holds totals from 222 National Visa Center (NVC) timelines that members posted
in 2026 in the [Track My Visa](https://trackmyvisa.com) Discord NVC timelines channel, up to 28 Dec 2026, read and coded by hand by
American Visa Guide on 12, 15, 22 and 28 Dec 2026. These are posts members wrote, not data released by
[Track My Visa](https://trackmyvisa.com).

The rows behind these totals are private. They hold no usernames.

**Left out:** one post dated 31 Dec 2025 (that member did not post in 2026), one empty post and the
channel bot.

## Columns

| Column | Meaning |
|---|---|
| `group` | Which members the row covers. Groups can overlap |
| `measure` | What was counted or timed: see Measures |
| `answer`, `count` | One answer, and how many members gave it. Each count is given for one group only |
| `n` | Members behind the row. Blank if fewer than 5 |
| `median`, `p25`, `p75` | The middle wait and the middle half, by linear interpolation. Blank with fewer than 10 cases |
| `withheld` | `true` if a number is left out because too few members are behind it |

**Small counts:** a count below 5 is withheld, with enough of the next smallest answers that it can't be
worked out from the total.

## Measures

| Measure | Meaning |
|---|---|
| `days_approval_to_welcome_letter` | I-130 approval to the NVC welcome letter |
| `days_welcome_letter_to_documents` | Welcome letter to submitting documents. Includes time members took to gather them |
| `days_documents_to_dq` | Documents submitted to Documentarily Qualified (DQ), including any NVC RFE |
| `days_dq_to_interview_letter`, `days_interview_letter_to_interview` | DQ to interview letter, and interview letter to interview |
| `nvc_rfe` | `yes` if NVC sent an RFE or rejected a document |
| `expedited` | `yes` if NVC or the embassy expedited the case, at the member's request or on its own |
| `last_milestone` | The last milestone the member reported |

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

Built by `node scripts/build-post-totals.mjs`, which needs the private rows.

## Changes

- 28 Dec 2026: added 1 timeline with a DQ in December. Where a member uploaded documents on more than one date,
  the date of the last document is used. /guide/nvc was updated to match.
- 22 Dec 2026: added 1 timeline, documents submitted in December and no DQ yet. /guide/nvc was updated to match.
- 19 Dec 2026: this file replaced a file with one coded row per member. Those rows had no usernames or exact
  dates, but some could have been matched to a post. The rows are now kept private.

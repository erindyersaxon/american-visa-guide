# I-130 approvals 2026: escalation dataset

`i130-approvals-2026-totals.csv` holds totals from 585 I-130 approvals that members posted in the
[Track My Visa](https://trackmyvisa.com) Discord approvals channel, approved 19 Nov 2025 to 29 Dec 2026, read and coded by hand by
American Visa Guide on 4, 9, 12, 13, 15, 17, 21, 22, 23, 24, 29 and 30 Dec 2026. This is not data released by [Track My Visa](https://trackmyvisa.com).

The rows behind these totals are private. They hold no usernames.

**Left out:** F2A and F2A-upgrade cases, adjustment of status, an N-400 post, duplicates and
blank posts (21 in all).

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
| `category` | `spouse` (IR1/CR1), `parent` (IR5), `child` (IR2/CR2) |
| `wait_months` | Priority date to approval, in months (days ÷ 30.44, 1 decimal). Where a post gave only a month, the 15th was assumed |
| `days_demand_letter_to_approval`, `days_wom_to_approval` | Days from demand letter sent / WOM filed (or delivered / served, if that is all the post gave) to approval, where the post gave a date. The demand letter wait leaves out cases with a WOM |
| `months_to_demand_letter`, `months_to_wom` | Priority date to demand letter sent / WOM filed, in months (days ÷ 30.44), where the post gave a date. The demand letter wait leaves out cases with a WOM |
| `demand_letter_sent_at`, `wom_filed_at` | The same waits in four bands. `16 to 18 months` means 16 or more and under 18 |
| `most_formal_step` | The most formal step the member mentioned, in this order: writ of mandamus, demand letter, review request, expedite request, inquiry only, none mentioned |
| `petitioner_interview` | `yes` if a petitioner interview came before approval |
| `rfe_or_noid_reported` | `yes` if the member said they had a Request for Evidence (RFE) or a Notice of Intent to Deny (NOID) at any point, `no` if they said they had none, left out if the post didn't say or couldn't be matched (53 cases) |
| `rfe_response_before_approval` | `yes` if approval came soon after an RFE/NOID response |

## Caveats

- **Approvals only.** Escalations that haven't (yet) worked aren't here, so this can't give
  success rates, only what approved people did and how soon approval followed.
- Before August 2026 the posting template didn't ask about escalation, so "none
  mentioned" does not mean "none".
- Coding involved judgement calls on vague posts.
- `rfe_or_noid_reported` counts members who chose to post an approval. It is not an RFE rate for all
  I-130s: USCIS doesn't publish one. It covers every nationality in the channel, so it differs from the
  American Visa Guide timeline form, which is mostly London cases.

Built by `node scripts/build-post-totals.mjs`, which needs the private rows.

## Petitioner interview rates on /data/escalations

These come from a separate reading of the same channel, on 22 Dec 2026, and are not in the totals file. They cover spouse
approvals posted from 28 Sep 2026, when posts began answering the interview question, to 12 Dec 2026. Posts that gave no
answer are left out, where `petitioner_interview` in the totals file counts them as `no`. An interview counts as after an
escalation if the post says so or its dates show it.

## Changes

- 30 Dec 2026, later: added 1 spouse approval posted in December, with a dated demand letter. /data/escalations was updated to match.
- 30 Dec 2026: added 2 spouse approvals posted in December. /data/escalations was updated to match.
- 29 Dec 2026: added 1 spouse and 1 parent approval posted in December. /data/escalations was updated to match. Two quartiles moved by 0.1 with no new cases behind them, which is within the rounding of the stored waits (1 decimal): `months_to_demand_letter` p25 for spouses who filed from May 2025, and `months_to_wom` p75 for spouses who filed before Mar 2025.
- 24 Dec 2026: added 1 spouse approval posted in December. /data/escalations was updated to match.
- 23 Dec 2026: added 1 spouse approval posted in December. /data/escalations was updated to match.
- 22 Dec 2026: added how long spouse petitioners had waited when they escalated: 76 dated demand letters and 36 dated writs, by band and by filing period, and the days to approval before and after 18 months. No other totals changed.
- 22 Dec 2026: added how the petitioner interview rates on /data/escalations were counted. No totals changed.
- 22 Dec 2026: added 1 spouse approval posted in December. /data/escalations was updated to match.
- 21 Dec 2026: added 2 spouse approvals posted in December. /data/escalations was updated to match.
- 19 Dec 2026: this file replaced a file with one coded row per member. Those rows had no usernames or exact
  dates, but some could have been matched to a post. The rows are now kept private.

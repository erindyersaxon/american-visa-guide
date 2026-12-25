# Green card and SSN timelines: member-reported dataset

`gc-ssn-2026-totals.csv` holds totals from 121 timelines by members who entered the US on an immigrant visa
between June 2025 and November 2026. Members posted them in the green card and SSN timelines channel of the
[Track My Visa](https://trackmyvisa.com) Discord between 22 Nov 2025 and 6 Dec 2026. American Visa Guide read and coded them on
12 Dec 2026. These are posts members wrote, not data released by [Track My Visa](https://trackmyvisa.com).

The rows behind these totals are private. They hold no usernames.

**Left out:** the channel's template post. Six posts were updates to an earlier post by the same
member about the same entry; each pair counts once.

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
| `days_entry_to_ssn` | Entry to the Social Security card arriving. Blank if the member already had an SSN, gave no date, or was still waiting |
| `had_ssn_before` | `yes` if the member already had an SSN from an earlier stay in the US |
| `days_entry_to_card_production` | Entry to the day USCIS case status said the green card was being produced |
| `days_entry_to_card_received` | Entry to the green card arriving |
| `days_production_to_received` | "Card is being produced" to the card arriving |
| `fee_paid_before_entry` | `yes` if the USCIS Immigrant Fee was paid on or before the entry date, `no` if after |
| `ssa_office` | `yes` if the member went to, or booked, a Social Security office visit about their SSN |
| `contacted_uscis` | `yes` if the member called, emailed or chatted with USCIS about their card, including only to get a tracking number |

Blank means the post didn't say, or the date given didn't fit the rest of the timeline.

## How we cleaned it

- Posts use many date formats ("23 December 2025", "Dec, 23, 2025", "12/23/25"). Each was read as
  day, month and year.
- A date without a year gets the year that puts it on or after the entry date. A year typo is fixed
  only when the case's other dates show it (for example, an SSN dated September 2025 for an entry in
  July 2026).
- Members could edit posts after posting, so a milestone can be later than the post date.
- A gap that came out negative or longer than 250 days after these fixes is left blank. One
  green card arrived on a date before the entry date, which must be a typo; that gap is blank.

## Caveats

- Members choose to post, and most post once their card has arrived. Anyone still waiting is
  missing, so these figures run faster than the true picture, most of all for the latest months.
- Few cases entered before October 2025 (7) or after September 2026 (3).
- This channel draws members from every embassy, not only London.
- Not legal advice.

Built by `node scripts/build-post-totals.mjs`, which needs the private rows.

## Changes

- 19 Dec 2026: this file replaced a file with one coded row per member. Those rows had no usernames or exact
  dates, but some could have been matched to a post. The rows are now kept private.

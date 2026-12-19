# First entry to the US: member-reported dataset

`first-entry-2026-totals.csv` holds totals from 144 first entries to the US on an immigrant visa, with flights
from February 2025 to December 2026; all but 2 are from June 2025 on. Members posted them in the first entry
experience channel of the [Track My Visa](https://trackmyvisa.com) Discord between 21 Jul 2025 and 5 Dec 2026. American Visa Guide
read and coded them on 12 Dec 2026. These are posts members wrote, not data released by [Track My Visa](https://trackmyvisa.com).

The rows behind these totals are private. They hold no usernames.

**Left out:** the channel's template post, and one member's second post about the same entry.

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
| `entry_mode` | `air`, `preclearance` (CBP cleared them at an airport abroad) or `land` |
| `secondary` | `yes` if CBP sent the member to secondary inspection (a separate room, desk or station), `no` if everything was done at the first desk. Blank if the post didn't say |
| `minutes_queue_to_exit` | Minutes from joining the queue to leaving CBP. A range ("20-30 minutes") is stored as its midpoint. Blank if not given |
| `documents_asked` | `passport only`, `marriage certificate` (asked for, or shown to get the IR1 stamp), or `other` (a driver's license, a DS-260 errata sheet, a boarding pass, or an embassy packet). Blank if not given |
| `cr1_after_two_years` | For members whose visa said CR1 but who entered on or after their second wedding anniversary: `stamped IR1` or `stamped CR1` at entry. Blank for everyone else, and for 5 posts that raise it without saying how it ended |
| `global_entry_lane` | `yes` if the member used the Global Entry lane for their first entry |

## How we coded it

- Members answered a template, but many wrote free text. About 30 posts were coded by hand.
- `secondary` counts any move away from the first desk for the stamp or questions, including a desk
  "just off to the side". Members often called it "soft secondary".
- Times are as members gave them, rounded by them; "about an hour" is 60.

## Caveats

- Members choose to post, so this is not a random sample of everyone who entered.
- 1 to 17 entries a month. From September 2026, each month has 4 or fewer.
- This channel draws members from every embassy, not only London.
- Not legal advice.

Built by `node scripts/build-post-totals.mjs`, which needs the private rows.

## Changes

- 19 Dec 2026: this file replaced a file with one coded row per member. Those rows had no usernames or exact
  dates, but some could have been matched to a post. The rows are now kept private.

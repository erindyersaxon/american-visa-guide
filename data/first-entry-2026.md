# First entry to the US: member-reported dataset

`first-entry-2026.csv` holds 144 self-reported first entries to the US on an immigrant visa, with
flights from February 2025 to December 2026; all but 2 are from June 2025 on. Members posted them
in the first entry experience channel of the [Track My Visa](https://trackmyvisa.com) Discord
between 21 Jul 2025 and 5 Dec 2026. American Visa Guide read and coded them on 12 Dec 2026. These
are posts members wrote, not data released by Track My Visa.

**Anonymised:** no usernames, nationalities, departure or arrival airports, embassies or free-text
comments, and no exact dates. The entry date is given only to the month. Rows are in entry-month
order, shuffled within each month, so IDs (`F001`…) don't follow the order of the posts.

**Left out:** the channel's template post, and one member's second post about the same entry.

## Columns

| Column | Meaning |
|---|---|
| `entry_month` | `YYYY-MM` the member entered the US on their immigrant visa |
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

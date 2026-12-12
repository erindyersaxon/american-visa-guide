# I-130 approvals 2026: escalation dataset

`i130-approvals-2026.csv` holds 569 self-reported I-130 approvals that members posted in the
[Track My Visa](https://trackmyvisa.com) Discord approvals channel, approved 19 Nov 2025 – 11 Dec 2026,
read and coded by hand by American Visa Guide on 4, 9 and 12 Dec 2026. This is not data released by
Track My Visa.

**Anonymised:** no usernames, nationalities, field offices or free-text comments, and no
exact dates. Dates are given only to the month; the gaps that matter (PD to approval,
demand letter or WOM to approval) are stored as durations. Rows are in approval-month
order, shuffled within each month, so IDs (`A001`…) don't follow the order of the posts.

**Left out:** F2A and F2A-upgrade cases, adjustment of status, an N-400 post, duplicates and
blank posts (20 in all).

## Columns

| Column | Meaning |
|---|---|
| `category` | `spouse` (IR1/CR1), `parent` (IR5), `child` (IR2/CR2) |
| `priority_month`, `approval_month` | `YYYY-MM`. Date typos in the posts (wrong year, day/month order) fixed before coarsening |
| `period` | `0 before 2026`, `1 Jan-mid Feb` (cut at 15 Feb), `2 mid Feb-Jul`, `3 Aug-Dec` |
| `wait_months` | Priority date to approval, in months (days ÷ 30.44, 1 decimal). Where a post gave only a month, the 15th was assumed |
| `methods` | Every escalation mentioned: `C` congressional/Senate inquiry, `W` White House, `O` Ombudsman, `E` expedite request, `Q` request for review / USCIS email or service request (no deadline), `D` demand letter (incl. notice of intent to file WOM), `M` writ of mandamus, `K` K-3 inquiry, `F` FOIA, `A` "yes"/"everything", unspecified, `N` the post said no escalation |
| `days_demand_letter_to_approval`, `days_wom_to_approval` | Days from demand letter sent / WOM filed (or delivered / served, if that is all the post gave) to approval. Blank if no date was given |
| `petitioner_interview` | 1 if a petitioner interview came before approval |
| `rfe_response_before_approval` | 1 if approval came soon after an RFE/NOID response |
| `urgent_expedite_recent_pd` | 1 for urgent expedites with PDs from Dec 2025 onward (outliers, excluded from wait analysis) |

## Caveats

- **Approvals only.** Escalations that haven't (yet) worked aren't here, so this can't give
  success rates, only what approved people did and how soon approval followed.
- Before August 2026 the posting template didn't ask about escalation, so an empty
  `methods` then means "not mentioned", not "none".
- Coding involved judgement calls on vague posts.

Analysis: `python3 scripts/analyze-i130-escalations.py`

## Changes

- 12 Dec 2026: added 3 approvals posted 10–11 Dec (approved 9–11 Dec: 2 spouse, 1 parent). December rows were
  shuffled again, so IDs `A543`–`A569` changed; earlier IDs did not. Documented the `N` code, already in use.
  The /data/escalations page still shows the 9 Dec snapshot.

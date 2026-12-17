# I-130 approvals 2026: escalation dataset

`i130-approvals-2026.csv` holds 575 self-reported I-130 approvals that members posted in the
[Track My Visa](https://trackmyvisa.com) Discord approvals channel, approved 19 Nov 2025 – 14 Dec 2026,
read and coded by hand by American Visa Guide on 4, 9, 12, 13, 15 and 17 Dec 2026. This is not data released by
Track My Visa.

**Anonymised:** no usernames, nationalities, field offices or free-text comments, and no
exact dates. Dates are given only to the month; the gaps that matter (PD to approval,
demand letter or WOM to approval) are stored as durations. Rows are in approval-month
order, shuffled within each month, so IDs (`A001`…) don't follow the order of the posts.

**Left out:** F2A and F2A-upgrade cases, adjustment of status, an N-400 post, duplicates and
blank posts (21 in all).

## Columns

| Column | Meaning |
|---|---|
| `category` | `spouse` (IR1/CR1), `parent` (IR5), `child` (IR2/CR2) |
| `priority_month`, `approval_month` | `YYYY-MM`. Date typos in the posts (wrong year, day/month order) fixed before coarsening |
| `period` | `0 before 2026`, `1 Jan-mid Feb` (cut at 15 Feb), `2 mid Feb-Jul`, `3 Aug-Dec` |
| `wait_months` | Priority date to approval, in months (days ÷ 30.44, 1 decimal). Where a post gave only a month, the 15th was assumed |
| `methods` | Every escalation mentioned: `C` congressional/Senate inquiry, `W` White House, `O` Ombudsman, `E` expedite request, `Q` request for review / USCIS email or service request (no deadline), `D` demand letter (incl. notice of intent to file WOM), `M` writ of mandamus, `K` K-3 filing (Form I-129F), `F` FOIA, `A` "yes"/"everything", unspecified, `N` the post said no escalation |
| `days_demand_letter_to_approval`, `days_wom_to_approval` | Days from demand letter sent / WOM filed (or delivered / served, if that is all the post gave) to approval. Blank if no date was given |
| `petitioner_interview` | 1 if a petitioner interview came before approval |
| `rfe_or_noid_reported` | 1 if the member said they had a Request for Evidence (RFE) or a Notice of Intent to Deny (NOID) at any point, 0 if they said they had none, blank if the post didn't say or couldn't be matched (52 rows). Added 12 Dec 2026: see Changes |
| `rfe_response_before_approval` | 1 if approval came soon after an RFE/NOID response |
| `urgent_expedite_recent_pd` | 1 for urgent expedites with PDs from Dec 2025 onward (outliers, excluded from wait analysis) |

## Caveats

- **Approvals only.** Escalations that haven't (yet) worked aren't here, so this can't give
  success rates, only what approved people did and how soon approval followed.
- Before August 2026 the posting template didn't ask about escalation, so an empty
  `methods` then means "not mentioned", not "none".
- Coding involved judgement calls on vague posts.
- `rfe_or_noid_reported` counts members who chose to post an approval. It is not an RFE rate for all
  I-130s: USCIS doesn't publish one. It covers every nationality in the channel, so it differs from the
  American Visa Guide timeline form, which is mostly London cases.

Analysis: `python3 scripts/analyze-i130-escalations.py`

## Changes

- 17 Dec 2026: added 1 spouse approval posted 16 Dec (approved 5 Dec). It mentioned a congressional inquiry
  and an expedite request made through the congressional office, coded `CE`. An F2A approval posted 17 Dec was
  read and left out, as the dataset leaves out F2A cases, so 21 posts are now left out. December rows were
  shuffled again, so IDs `A543`–`A575` changed; earlier IDs did not. /data/escalations and the K-3 denominator
  on /guide/i130/while-you-wait were updated to match.
- 15 Dec 2026: added 2 spouse approvals posted 14 Dec. One mentioned no escalation, so its `methods` is blank.
  The other mentioned inquiries, an expedite request and one dated demand letter. December rows were shuffled
  again, so IDs `A543`–`A574` changed; earlier IDs did not. /data/escalations and the K-3 denominator on
  /guide/i130/while-you-wait were updated to match.
- 13 Dec 2026: added 3 approvals posted 12–13 Dec (approved 11–13 Dec: 1 spouse, 2 child). The spouse post
  mentioned a K-3 filing (`K`), a congressional and Senate inquiry and an undated demand letter. The two child
  rows come from one post about two step-children, with one dated demand letter covering both. December rows
  were shuffled again, so IDs `A543`–`A572` changed; earlier IDs did not. /data/escalations and the K-3 count
  on /guide/i130/while-you-wait were updated to match.
- 13 Dec 2026, correction: `K` was described here as a "K-3 inquiry". /guide/i130/while-you-wait counts it
  as a K-3 filing, and the 13 Dec row was coded from a post that said the couple filed one. The description
  now says "K-3 filing". No row changed.
- 12 Dec 2026: added `rfe_or_noid_reported`. Each row was matched back to its post by priority month,
  approval month, wait and escalation methods (524 of 569 rows), and coded from the post's RFE answer, with any
  NOID counted as yes. Every row with `rfe_response_before_approval` = 1 is also 1. Where rows are identical in
  every other column, an answer may sit on a look-alike row; no total by any other column changes. Overall
  114 of 517 (22%). Other columns unchanged.
- 12 Dec 2026: added 3 approvals posted 10–11 Dec (approved 9–11 Dec: 2 spouse, 1 parent). December rows were
  shuffled again, so IDs `A543`–`A569` changed; earlier IDs did not. Documented the `N` code, already in use.
  The /data/escalations page still shows the 9 Dec snapshot.

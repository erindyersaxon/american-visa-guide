# Guide map

Which page of The Guide covers which part of a London case. Titles were checked against the site source on 19 December 2026. The 2026 timeline is live once this update is deployed.

## Confirm every page by its title

The site serves its homepage, with a normal success status, for any URL that does not exist. A fetch "working" proves nothing. After fetching a page, compare its `<title>` with the Expected title below.

- Title matches: use the page.
- Title is `American Visa Guide | UK to US Family Visa` or anything else unexpected: treat the page as not found. Do not quote it. Link the Guide hub (`https://www.americanvisaguide.com/guide`) instead and say the specific page could not be loaded.

## Pages

| Topic | URL | Expected title |
|---|---|---|
| Guide hub | `https://www.americanvisaguide.com/guide` | `Visa Guide \| American Visa Guide` |
| I-130 | `https://www.americanvisaguide.com/guide/i130` | `Stage 1: USCIS / I-130 \| American Visa Guide` |
| Delayed I-130 | `https://www.americanvisaguide.com/guide/delayed-i130` | `If your I-130 is delayed \| American Visa Guide` |
| NVC | `https://www.americanvisaguide.com/guide/nvc` | `Stage 2: National Visa Center (NVC) \| American Visa Guide` |
| NVC financial documents and the I-864 | `https://www.americanvisaguide.com/guide/nvc/financial` | `Steps 4 and 5: the I-864 and financial documents \| American Visa Guide` |
| NVC civil documents and police certificates | `https://www.americanvisaguide.com/guide/nvc/documents` | `Steps 6 to 9: the DS-260 and civil documents \| American Visa Guide` |
| Waiting for the interview letter | `https://www.americanvisaguide.com/guide/waiting` | `Stage 3: Waiting for the interview letter \| American Visa Guide` |
| Interview letter received | `https://www.americanvisaguide.com/guide/interview-letter` | `Stage 4: Interview letter (IL) received \| American Visa Guide` |
| Medical exam | `https://www.americanvisaguide.com/guide/medical` | `US visa medical at VisaMedicals London: booking, fees, what to bring \| American Visa Guide` |
| Embassy interview | `https://www.americanvisaguide.com/guide/interview` | `Stage 6: Embassy interview \| American Visa Guide` |
| Interview preparation, including third-country nationals | `https://www.americanvisaguide.com/guide/interview/prepare` | `Prepare for your interview \| American Visa Guide` |
| Interview question bank | `https://www.americanvisaguide.com/guide/interview/questions` | `Interview questions \| American Visa Guide` |
| Reinterview after 221(g), and pause-only refusals (section `#pause-only`) | `https://www.americanvisaguide.com/guide/interview/reinterview` | `Called back to interview after a 221(g) \| American Visa Guide` |
| After the interview, and the review after approval (section `#not-issued`) | `https://www.americanvisaguide.com/guide/after-interview` | `Stage 7: After the interview \| American Visa Guide` |
| 221(g) | `https://www.americanvisaguide.com/guide/after-interview/221g` | `Handed a 221(g): the green sheet and what to send \| American Visa Guide` |
| Administrative processing | `https://www.americanvisaguide.com/guide/after-interview/administrative-processing` | `Administrative processing: history requests and technology checks \| American Visa Guide` |
| Before you leave the UK | `https://www.americanvisaguide.com/guide/before-you-leave` | `Stage 8: Before you leave the UK \| American Visa Guide` |
| US entry | `https://www.americanvisaguide.com/guide/us-entry` | `Stage 9: US entry \| American Visa Guide` |
| CRBA | `https://www.americanvisaguide.com/guide/crba` | `CRBA: if your child is already a US citizen \| American Visa Guide` |
| Embassy and visa news (whether interview letter drops have restarted, embassy changes) | `https://www.americanvisaguide.com/news` | `Embassy and visa news \| American Visa Guide` |
| What happened in 2026: the pause, the training, court status | `https://www.americanvisaguide.com/2026-timeline` | `What happened in 2026 \| American Visa Guide` |
| Public charge | `https://www.americanvisaguide.com/public-charge` | `Public charge at US Embassy London: what to prove for an immigrant visa \| American Visa Guide` |
| Sponsors and the I-864 | `https://www.americanvisaguide.com/public-charge/sponsors` | `Sponsors and the I-864 \| American Visa Guide` |
| Financial evidence pack, worksheet items and translations | `https://www.americanvisaguide.com/public-charge/evidence` | `The evidence pack \| American Visa Guide` |
| 212(a)(4) refusal | `https://www.americanvisaguide.com/public-charge/refused` | `If the officer refuses under 212(a)(4) \| American Visa Guide` |
| Public charge: what is confirmed, and sources | `https://www.americanvisaguide.com/public-charge/sources` | `What is confirmed, and sources \| American Visa Guide` |
| Naturalization | `https://www.americanvisaguide.com/naturalization` | `Become a US citizen: step by step \| American Visa Guide` |
| When can I apply for citizenship | `https://www.americanvisaguide.com/naturalization/when-can-i-apply` | `When can you apply for US citizenship? \| American Visa Guide` |

Old URLs such as `/interview/221g` and `/interview/visa-pause` redirect to the pages above. Use the URLs in this table.

In the table, `\|` stands for a plain `|` in the real title.

## /api/data

`https://www.americanvisaguide.com/api/data` returns live timelines built from members' reported dates for London cases. Add a cache-busting query (for example `?cb=` plus a random value) so the numbers are current.

**Use only these fields:**

- `phases`: one entry per step (`key`, `label`, `group`, `median`, `p25`, `p75`, `n`, `suppressed`, `small_sample`, `still_waiting`, `window_days`). Days are calendar days.
- `phase_groups`: the stage each phase belongs to (`nvc`, `waiting`, `interview`, `after`).
- `intervals`: longer spans such as `dq_to_il` and `il_to_interview` (`median`, `p25`, `p75`, `n`, `suppressed`, `small_sample`).
- `outcomes`: counts of reported interview outcomes, as community context only. Never turn them into odds for the person's case, and give no count below 10.
- `il_schedule`: only `last_il_drop`, `latest_dq_with_il`, and `recent_drops` (each drop's `date`, `dq_from`, `dq_to`).
- `il_to_interview_lookup`: which interview month an interview letter month has usually led to.
- `meta.last_updated`: when the numbers were built. Always state it.

**Never use:**

- `this_week`: it lists individual members by name. Do not read it, quote it, or summarize it.
- `key_stats`, `trends`, `calculator`, `stage_avgs`, and `il_schedule.avg_gap_days`: these carry averages. The Guide reports medians and IQR only.
- `il_schedule.estimated_next_window`: a forecast that can be months out of date. Never predict when the next drop will come.
- `outcomes.approval_pct`: a percentage reads as odds for the person's own case.
- `entry_airports`, `state_distribution`, `expedited`: not needed to check a case.

## Mapping a person's stage to data

| Where the person is | Guide page | Data |
|---|---|---|
| I-130 filed, not approved | I-130 (or Delayed I-130 if past USCIS's published estimate) | none in `/api/data`; use the page |
| I-130 approved, NVC steps | NVC | `phases` with `group: "nvc"` |
| DQ, waiting for interview letter | Waiting for the interview letter | `intervals.dq_to_il`, `il_schedule` |
| Interview letter received | Interview letter received, Medical exam, Interview preparation, Financial evidence pack | `intervals.il_to_interview`, `il_to_interview_lookup`, `phases` with `group: "interview"` (letter to medical, medical to interview) |
| Interview done | After the interview (221(g) if relevant) | `phases` with `group: "after"`, `outcomes` |
| Approved at the window, visa not printed | After the interview (section `#not-issued`) | `phases` with `group: "after"` |
| Refused under 212(a)(4) | 212(a)(4) refusal | none; use the page |
| Refused under 221(g) only because of the 75-country pause | Reinterview (section `#pause-only`), What happened in 2026 | none; use the page |
| Visa issued | Before you leave the UK, US entry | `phases` with `group: "after"` |

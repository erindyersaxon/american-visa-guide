# "How long will it take?" page: design

Date: 29 November 2026
Status: approved by Erin, 29 November 2026. Amendments A1–A3 below were found while planning; A1 and A2 add copy and need Erin's yes with the plan.
Page: `/guide/how-long`

## Amendments found while planning

- **A1. I-130 pace (new copy).** `/guide/i130` already reports that early-November approvals in Track My Visa's sample ran at about half the pace of late January, and that its forecast assumes the pace doubles by March 2027. So 20–24 months assumes a recovery that hasn't been measured. After "according to Track My Visa." add: *Approvals in its sample in early November ran at about half the pace of late January 2026. Our 20–24 months assumes that pace recovers.*
- **A2. Staleness (new copy).** A review date alone doesn't say when to stop trusting the page. Under the summary box add: *We aim to review this page every month. If the review date above is more than six weeks old, treat the figures as out of date.*
- **A3. Page shell.** Build it like `/guide/waiting` (stage page shell), not `/guide/i130/rfe`. A test treats every file directly in `public/guide/` as a stage page and fails if it uses the article-page classes. The tables still use `article-table`. Guard its ids in `test/stage-pages.test.js` and `test/fixtures/stage-ids.json`, not the article-page test.

- **A4. Review fixes (proposed, need Erin's yes).** This moves the A1 sentences to the end of the I-130 paragraph. Wording changed where the review found the page contradicting itself: the 28-month end, the two meanings of "half", people already at NVC, and USCIS's 29.5-month figure. Erin approved raising the range to 28–38 on 29 November 2026: London's upper bound is 7.5 + 2 = 9.5, rounded up to 10.

## Why

Newcomers always ask how long the whole process takes. The usual answer, an average, no longer works:

- The tracker's finished cases are nearly all from people who filed before April 2025. Their median from filing to interview was 19.3 months (middle 80%: 17.5 to 23.1). About 15 members have filed since.
- Medians count only people who got out. USCIS approved 64% fewer immediate-relative I-130s in April–June 2026 than in July–September 2025, and its published median was about 13 months in both quarters.
- London has sent no interview letters since 14 July 2026.

Erin wants a range, with the context of what the delay in each phase means for new petitions filed since the stalls.

## Goals

- Answer in the first screen: a planning range, what it covers, and the date it was reviewed.
- Show how much each phase adds, and why, for someone filing now.
- Explain that the stalls affect each other.
- Help people already part-way count only the phases ahead of them.
- Be quick to review each month.

## Non-goals

- No predicted date, percentage chance, simulation or calculator.
- No interactive stage picker in this version.
- No change to `/api/data` or live data. The page is static HTML.
- No family preference (F1–F4, F2A, F2B) or K-1 range. Point F readers to the Visa Bulletin explanation.
- No fix here for the slow-case filters in `api/data.js` (see "Separate from this page").

## Anti-goals (this fails even if it works)

- A reader treats the range as a promise.
- Past waits and the planning range look like the same kind of number.
- Assumptions look like measurements.
- The page goes stale without saying so.
- Any member name or row-level case appears on the page or in its source.

## Approaches considered

| | What it is | Trade-off | Decision |
|---|---|---|---|
| A. New page `/guide/how-long` | One short page, linked from the places newcomers start | One more page to review each month | **Recommended; Erin asked for this page, 29 Nov 2026** |
| B. Section on `/data/wait-times` | Add it to the existing page | Less work, but mixes past waits with a planning range | Rejected |
| C. Calculator | Enter dates, get a date | Implies precision the data doesn't have; the DQ calculator is already switched off for this reason | Rejected |

For the estimate itself, Erin chose a labelled total range over stage-by-stage figures with no total.

## Page layout

An article page like `/guide/i130/rfe`, using the existing `guide-article` styles and `article-table`. No new CSS unless the tables need it at phone width.

1. Breadcrumb: Home › Guide › How long will it take?
2. H1, meta line with the review date, summary box
3. Table: what each phase adds
4. What each delay means
5. Already part-way?
6. What this changes for you
7. What would change the range
8. How we worked this out, and sources

## Page copy

Use as written. Links in brackets are instructions.

### Header

**H1:** How long will it take?

**Meta line:** For spouses of US citizens, through London · Reviewed 29 November 2026

**Title tag:** How long will it take? | American Visa Guide

**Meta description:** How long a spouse visa through London may take if you file the I-130 now: a planning range, what each delay adds, and what would change it.

**Summary box:**

> **If you file now, plan for about 28 to 38 months from filing the I-130 to the London interview.** Before the stalls it was about 19 months. It could take longer, and nobody can give you a date.
>
> After an approval, the passport has usually come back in about a week. A 221(g) or 212(a)(4) adds time we can't estimate (we call it "a black hole" for a reason). That's why it's really important to make the highest-quality submission you can at each stage, so nothing on your end causes a delay. It's also why The Guide aims for a very high standard: to help you avoid the black hole.

[Link "221(g)" to `/interview/221g` and "212(a)(4)" to `/public-charge/refused`.]

### What each phase adds

| Phase | Before the stalls | Plan for now | Added |
|---|---|---|---|
| I-130 (USCIS) | about 13 months | 20–24 months | 7–11 months |
| NVC, to DQ | about 1.5 months | 3–4 months | 1.5–2.5 months |
| London: DQ to interview | about 4.5 months | 5–10 months | 0.5–5.5 months |
| **Filing to interview** | **about 19 months** | **28–38 months** | **9–19 months** |

> "Before the stalls" is what members experienced. "Plan for now" is our planning estimate, not a measurement.

### What each delay means for a new petition

**I-130: most of your extra wait.** USCIS decided very few consular cases from mid-February to late October 2026. By 19 November it was approving petitions filed around 6 March 2025, according to Track My Visa. A petition filed today has almost 21 months of filings ahead of it. To get back to 13 months, USCIS would have to work through those about 1.6 times as fast as they were filed. If it worked through them at half the rate they were filed, the I-130 alone would take over three years. We can't yet say which way it will go: approvals in Track My Visa's sample in early November ran at about half the pace of late January 2026, which is a different measure. Our 20–24 months assumes that pace recovers. [Link "Track My Visa" to trackmyvisa.com; link "very few consular cases" to `/guide/i130#i130-status`.]

**NVC: a smaller delay, and partly yours to control.** On 23 November 2026, NVC's document review was about 70 days behind. Among members who reached DQ in January to March 2026, the median review took 10 to 27 days, depending on the month. Having your documents and fee payments ready saves time. [Link to `/guide/nvc`.]

**London: today's freeze may not be the one you meet.** London hasn't sent interview letters since 14 July 2026. On this plan you wouldn't reach London until late 2028 or later. What matters to you is the queue when you arrive. [Link to `/data/interview-letters`.]

**The stalls affect each other.**

- *For now, the I-130 stall means fewer new cases reach London.* Members reported about 19 DQs a month from September 2025 to March 2026, and only 14 in total from April to November. Some of that drop may be under-reporting.
- *When USCIS catches up, those cases will move together.* A faster I-130 could mean a longer wait at NVC and London. So treat 28 months as the hopeful end: it needs every phase to go at its faster figure.
- *London has other work to clear and other visas to process.* It is still rebooking canceled interviews, and some have moved again to January 2027.

### Already part-way?

| Where you are | Count only |
|---|---|
| I-130 pending | The I-130 line from your filing date, then NVC and London. If you filed around March 2025, you are near the front. Our London figure is for people filing now, so see the DQ row instead. |
| At NVC | NVC, then London. No one can estimate London until letters restart. |
| DQ, waiting for a letter | London. No one can estimate this until letters restart. See [interview letters](/data/interview-letters). |
| Interviewed | See [after the interview](/guide/after-interview), or [221(g)](/interview/221g) |

### What this changes for you

- **You will probably get a 10-year green card.** If you've been married two years when you enter the US, you enter as IR1, not CR1, and don't file an I-751. At 28 months or more from filing, that would be every couple, because you must be married to file. [Link to `/life#life-i751`.]
- **Gather lasting documents now, and time-limited ones later.** An ACRO certificate lasts 12 months for embassy purposes, and a medical lasts 6. Sponsor evidence will need refreshing too.
- **Don't resign, sell a home or book movers from this estimate.**

### What would change the range

| Sign to watch | What it means |
|---|---|
| The I-130 line moves more than a month of filings each month | Shorter |
| It moves less than that for three months | Longer |
| London letters restart and cover about a month of DQ dates each month | London nearer 5 months |
| I-130 approvals jump before London recovers | I-130 shorter, London longer |

### How we worked this out

- **I-130, 20–24 months.** Two rough methods agree. The front of the line was about 20.8 months back on 28 November. And 786,723 immediate-relative petitions were waiting at the end of June, which is 23.8 months of work at the April–June decision rate. USCIS's count includes people adjusting status inside the US, so it is only a guide. USCIS's own field-office figure is higher, 29.5 months for 8 in 10 cases on 25 November 2026. We didn't use it because USCIS doesn't say which cases it counts, but it's a reason to plan for the longer end.
- **NVC, 3–4 months.** About 70 days for review, plus time for NVC to create the case and for you to pay fees and upload documents.
- **London, 5–10 months. This is our weakest estimate.** 5 assumes a thinner queue clears quickly. 10 assumes letters restart at about their old pace from DQ 14 April 2026, 7.5 months back, with the interview about two months after the letter, rounded up.
- **Family preference (F) cases:** this range doesn't apply. You also wait for your priority date. [Link to `/news`, where the item `visa-bulletin-2026-12` explains it.]
- **Sources:** USCIS quarterly I-130 reports [link `/data/i130-us`]; NVC timeframes, 23 November 2026; [Track My Visa](https://trackmyvisa.com/blog/i130-ir-consular-processing-shows-signs-of-recovery), 19 November 2026; member timelines read 28 November 2026.

## Links to the page

| Where | Change |
|---|---|
| `js/section-nav.js`, guide, first group | Add "How long will it take?" after "Guide overview" |
| `guide.html`, above the stages table | "Filing now? See how long it will take." |
| `index.html`, Guide card | The card is one link, so add a separate text link below the cards, or a plain line above them. Builder's choice. |
| `data/wait-times.html`, the "Historical data, not a forecast" note | "Filing now? See how long to plan for." |
| `guide/i130.html`, status box | One link at the end |
| `sitemap.xml`, `vercel.json` (`.html` redirect) | Add the page, as for the other guide pages |

Bump `section-nav.js`'s `?v=` on every page that loads it: `/js` is cached for a year.

**Fix while there:** the hub's NVC row says "~14 days per review", which contradicts 70 days. Change it to "Review about 70 days behind (23 November 2026)".

## Monthly review

Update four lines and the review date, then recheck the range:

1. I-130 front filing date
2. NVC review days behind
3. Latest DQ date with a London letter, and the last letter date
4. USCIS pending and decided figures, when a new quarter publishes

Each review also adds a row to `data/timeline-lines.csv` (not served publicly): `checked_on, i130_front_pd, nvc_review_days, london_last_dq, london_last_letter, range_low, range_high`. First row: `2026-11-29, 2025-03-06, 70, 2026-04-14, 2026-07-14, 28, 38`. After a few months this measures the pace, and shows whether our own ranges held up.

Not decided: who or what reminds Erin. Left out of this version.

## Checks

- `npm test` passes. Add `guide/how-long` to `PAGES` in `test/article-pages.test.js`, with its ids in `test/fixtures/article-ids.json`. Don't add it to `STAGE_PAGES` in `scripts/workbook/extract.mjs`: it has no action list.
- Breadcrumb and sidebar tests pass; no horizontal scroll at 375px; tables keep their headers for screen readers; "Added" never relies on colour.
- Search index includes the page.
- Every figure on the page matches this document.

## Claude's calls, for Erin to check

1. **"Before" is 19 months, not 20.** My earlier table used 2.5 months for NVC. The members' median from approval to DQ is 42 days, about 1.5 months, and the corrected total matches the measured 19.3. So NVC now adds 1.5–2.5. (The range has since become 28–38; see A4.)
2. **January, not February 2027.** February came from what may have been one 221(g) second interview that Erin can't confirm. January is already reported on `/news`. Change it if February is confirmed.
3. **"Today's freeze may not be the one you meet"** replaces "is unlikely to be". The data can't support "unlikely".
4. **"Late 2028 or later"** replaces "about 2028 or later": filing now plus 23–28 months to DQ.
5. **No stage picker.** The "Already part-way?" table does the job with nothing to maintain.
6. **The CSV log is included** because past positions of the line can't be recovered later.

## Separate from this page

`api/data.js` (lines 276–277) ignores approval-to-DQ waits over 120 days. That drops 20 of 174 members and lowers the median from 42 days to 38. Fixing it would change numbers on the homepage and `/data`, so it should be its own change.

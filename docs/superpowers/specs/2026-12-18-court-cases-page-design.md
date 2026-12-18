# Court cases page: design

**Date:** 18 December 2026
**Status:** Draft for Erin's review. Nothing built. Open questions in §7.
**Scope:** a new page, `/news/court-cases`, listing the federal cases the site follows, plus the data file behind it.
**Rules applied:** `docs/style-guide.md` (dates §7, sources), `docs/site-labels.md` (section addresses), CLAUDE.md (primary sources, as-of dates, privacy).

## 1. Recommendation

Add one page under News that lists each case the site follows. For each case it gives the court and docket number, what the case means for a London applicant, the last ruling, the next date, and an as-of date. It links to the CourtListener docket for the full record.

Readers today find case news in three places: dated items on `/news`, footnotes on guide pages, and the lawsuit box on `/public-charge/sources`. No page says which cases are live and where each one stands.

## 2. What the reader gets

A reader with a pause refusal wants to know whether CLINIC v. Rubio has a ruling yet and when the next one could come. A reader worried about public charge wants to know whether New York v. DHS changes their interview. (It does not: the rule it challenges governs USCIS, not consular officers.)

Each case gets one card:

| Field | Example (CLINIC, S.D.N.Y.) | Source |
|---|---|---|
| Case name and court | Catholic Legal Immigration Network, Inc. v. Rubio, S.D.N.Y. | CourtListener docket |
| Docket number | No. 1:26-cv-00858 | CourtListener docket |
| What it means for you | One or two plain sentences | Erin, from the filings |
| Where it stands | "The judge has the preliminary injunction motion. The government opposed it on 17 December 2026 (ECF 165)." | The filing, linked |
| Next date | The next deadline or hearing the docket shows, or "None set" | Scheduling order, linked |
| As of | 18 December 2026 | Date Erin last checked the docket |
| Related pages | Re-interview, Public charge | Site links |
| News | Link to `/news` filtered to the case, if the news page supports it | `public/js/news.js` |

Cards sort by how many London applicants each case reaches, not by date. A short "Cases we cite but don't follow" list at the foot covers Medani v. Trump (cables filed as exhibits) and any other case the guide cites for a single document.

## 3. Cases at launch

| Case | Court | CourtListener docket | Feed id in `sources.mjs` |
|---|---|---|---|
| CLINIC v. Rubio | S.D.N.Y. | 72218277 | `docket-clinic-sdny` |
| CLINIC v. Rubio (appeal) | 2d Cir. | 74793181 | `docket-clinic-ca2` |
| State of New York v. DHS | S.D.N.Y. | 74784748 | `docket-ny-dhs-sdny` |
| Kennedy Human Rights Center v. DHS | D.D.C. | 69938653 | `docket-ombudsman-dcd` |

All four are in the published CourtListener tag `american-visa-guide` (tag 5660), created 18 December 2026.

## 4. Data

One hand-edited file, `public/data/court-cases.json`, with one object per case: the fields in §2, plus `docketId`, `feedId` and `asOf`. The page renders from it with a small script, the way `news.js` renders `/news`.

Erin updates "Where it stands", "Next date" and `asOf` when she approves a docket item in `npm run news:review`. A test fails if any case's `asOf` is more than 30 days old, so a stale card can't sit unnoticed.

**Not chosen: pulling the last filing date from CourtListener automatically.** Two ways exist, and both have a cost:

- At build time on Vercel: adds a network call to every deploy, and a CourtListener outage would fail or blank the build.
- From the daily collector: the collector would commit `court-cases.json` every day, and `vercel.json`'s `ignoreCommand` only skips queue-only commits, so the site would redeploy daily.

The hand-edited date also says the right thing: "Erin checked the docket on this date," which an automatic filing date does not.

## 5. Page placement

- Address `/news/court-cases`, so the News menu item lights up (site-labels: pages live under their section's address).
- Link from the top of `/news`, from `/public-charge/sources#lawsuit`, and from the re-interview page's sources list.
- Standard article header with the `page-dates` line and a page history (style guide §7).
- Add it to `sitemap.xml` and `scripts/build-search.mjs` inputs if search indexes article pages by list.

## 6. Later: same-day updates

The collector runs once a day at 06:30 UTC. CourtListener docket alerts already email Erin within minutes for CLINIC (both courts) and New York v. DHS. If email isn't fast enough, a CourtListener webhook could call a function in `api/` that starts the news workflow through GitHub's `repository_dispatch`. The function would need a GitHub token in Vercel's environment and a check that the request came from CourtListener. Not part of this build.

## 7. Open questions for Erin

1. **The tag's public address includes your CourtListener username** (`courtlistener.com/tag/<username>/american-visa-guide/`). CLAUDE.md bars member usernames from public pages. It says nothing about your own, but if the username identifies you beyond "Erin", leave the tag link off the page or change the username first.
2. **Kennedy Human Rights Center v. DHS**: keep it on the page, or list it under "cited, not followed"? It affects I-130 delay readers, not the London interview.
3. **Card order**: by reach (recommended) or by most recent activity?
4. **News filter**: should `/news` gain a per-case filter so each card can link to its own news items?

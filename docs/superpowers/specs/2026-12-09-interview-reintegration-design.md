# Interview reintegration: design

**Date:** 9 December 2026
**Status:** Decisions settled 9 December 2026 (§8). Phases 1 and 2 built 9 December 2026 (§10, §11). Phases 3 and 4 not started.
**Scope:** every page a reader uses from the interview letter to the passport coming back: `/interview` and its 13 pages, Stages 4 to 7 of the Guide, the interview tools on `/tools`, and the shared nav (`js/nav.js`, `js/section-nav.js`).
**Rules applied:** `docs/style-guide.md`, `docs/site-labels.md`, `EDITORIAL_STANDARDS_REVIEW.md` (H1 to H13), `SITE_ARCHITECTURE_REVIEW.md` (F1 to F15), `INTERVIEW_NAVIGATION_REVIEW.md`.

## 1. Recommendation

Fold the interview hub back into the Guide. Stage 6 becomes the interview's home page and gains child pages, the way Stage 1 and Stage 2 already work. Stage 7 gains the 221(g) and administrative processing pages as its children. `/interview` redirects to Stage 6. The top-nav item "Interview" goes; readers reach Stage 6 from the Guide menu.

The reader then gets one sidebar, one action list and one order to read things in: prepare, the day, after.

Erin expects a new wave of first interviews. The design serves two readers:

- **New readers** have an interview letter and no history with the site. They open Guide ▾ › Embassy interview, or the homepage stage picker, and land on the countdown.
- **Returning readers** have a case with history: a 221(g), a re-interview, a result to act on. They use the "Which of these is you?" chooser on Stage 6, or a bookmarked address that keeps working through redirects.

## 2. What goes wrong today

The September review built `/interview` as a router for five situations. It did its job during the cancellations. The architecture review (F2) then flagged the cost: the site has two interview homes, and each one hides half the material.

| Problem | Evidence | Rule it breaks |
|---|---|---|
| Two sidebars for one task | Stage 6 shows the Guide sidebar, which lists only "Interview: start here" and "Avoiding a 221(g)" under Related. The 13 interview pages show the Interview sidebar, which lists Stages 6 and 7 but not Stage 4 (letter) or Stage 5 (medical), where the binder and date work starts. | Consistency (Nielsen heuristic 4); one local nav per task (F2) |
| Two action lists that disagree | The hub's "First interview" list has six steps and starts with the public charge statement. Stage 6's action list has five items and leaves the statement out; Stage 3 carries it, and Stage 6's "Before you move on" confirms it. A reader who lands on Stage 6 cold, as a new reader with a short-notice letter does, never sees the step the hub calls most likely to cause a 221(g). | One canonical home per fact (`STAGE_PAGE_RESTRUCTURE.md`, C2) |
| Stage 6 is too long | 5,889 words. The style guide splits any page section past five H3s or about 1,200 words (H2). | Page length rule |
| 221(g) content spans two phases on one page | `/interview/221g` (3,799 words) mixes prevention, which the reader needs weeks before, with resolution, which they need after the window. | Lead with the answer for the reader's stage (style guide §1) |
| Interview tools sit in three places | `/tools/checklist-binder`, `/tools/checklist-interview` under Tools; `/interview/dates`, `/interview/day-sheet`, `/interview/templates`, `/interview/questions` under Interview; `/public-charge/statement` under Public charge. Breadcrumbs and sidebars change as the reader moves between them. | Pages live under their section's address (site-labels) |
| Time-bound content in a permanent spot | The hub's "Rescheduled interview" block and the nav banner (`nav.js:22`) still describe the August to October 2026 cancellations. | Review triggers (style guide §7) |

## 3. Options considered

**A. Reintegrate into the Guide (recommended).** Stage 6 becomes the parent page. Interview pages become Stage 6 or Stage 7 children. One sidebar, one breadcrumb trail, one action list. Cost: about 20 redirects and a one-time anchor map.

**B. Keep `/interview` as its own section and widen its sidebar to Stages 4 to 7.** Cheaper to build. It keeps two parallel homes for Stage 6 content, so the action-list drift in §2 returns with every edit.

Option A matches the architecture review's own suggestion (F2, option b) and the Stage 1 pattern readers already use.

## 4. New structure

### 4.1 Guide sidebar, Stages 4 to 7

```
4: Interview letter (IL) received
5: Medical exam
6: Embassy interview                    /guide/interview
     Prepare for your interview         /guide/interview/prepare
     Interview questions                /guide/interview/questions
     On the day                         /guide/interview/on-the-day
     Called back to interview           /guide/interview/reinterview
7: After the interview                  /guide/after-interview
     Handed a 221(g)                    /guide/after-interview/221g
     Administrative processing          /guide/after-interview/administrative-processing
```

Under "Related", the sidebar keeps cross-stage topics: Public charge, Petitioner domicile, Tools, Glossary.

The child-page labels describe the reader's situation, matching "If your I-130 is delayed" and "If you get an RFE" in Stage 1.

### 4.2 Stage 6 overview: `/guide/interview`

Target: under 1,500 words. It replaces both the hub and the top of today's Stage 6.

```
Home › Guide › Embassy interview
H1  Stage 6: Embassy interview
    Last reviewed · Last updated · What changed
[London live notice]

You are here     You have an interview date.
What happens     A consular officer checks your case against CEAC and decides it at the window.
Do this first    Send your public charge statement 5 working days before.

H2  Which of these is you?
    I have my first interview date          → Your interview countdown (#countdown)
    I've been called back after a 221(g)    → Called back to interview
    I was just handed a 221(g)              → Stage 7 › Handed a 221(g)
    I'm waiting after my interview          → Stage 7

H2  Your interview countdown              (id="countdown"; the action list)
    | When                     | Do this                                  | Tool                    |
    | As soon as the IL lands  | Book the medical; start your binder       | Binder layout           |
    | Once you know the date   | Check statement deadline, medical window  | Date checker            |
    | 5 working days before    | Send the public charge statement          | Statement builder       |
    | Last week                | Every financial document in CEAC; rehearse| Interview checklist, Question bank |
    | Night before             | Pack; print the day sheet                 | Interview-day sheet     |
    | On the day               | South Pavilion, 30 to 45 minutes early    | None                    |
    | After                    | Passport by courier, or a 221(g)          | Stage 7                 |

H2  Tools for this stage                   (existing component; RELATED_TOOLS)
H2  Before you move on                      (existing component)
H2  Notes
```

The countdown table becomes the one action list for the interview. It keeps the Beneficiary / Petitioner / Either tags and the Public charge and Domicile thread tags the stage pages already use. Each row links to the child page that holds the detail. The hub's six steps and Stage 6's five items merge here, so the statement step appears once.

Every timing in the table already appears on the site: 5 working days (`/public-charge`), 30 to 45 minutes (Stage 6 arrival), 6-month medical window (Stage 5 `#medical-validity`). The table adds no new figures.

### 4.3 Stage 6 children

Each child gets the article layout, a breadcrumb `Home › Guide › Embassy interview › …`, the right rail and a previous/next pager in countdown order.

**Prepare for your interview** (`/guide/interview/prepare`). The weeks before. H2s in the order the reader does them:

1. Build your binder (summary; the layout lives at `/tools/checklist-binder`)
2. Check your dates (statement deadline, medical, passport, ACRO; links the date checker)
3. Send your public charge statement 5 working days before (summary; the detail stays on `/public-charge`)
4. Put every financial document in CEAC (from `/interview/221g` "The most common cause: money" and "Prevent it")
5. If you had no document check (from hub and Stage 5)
6. If your work is technical or scientific (from the hub; links the history worksheet)

The hub's "Rescheduled interview" block is deleted, not moved. The rules in it that apply to any interview already live elsewhere: "You can only move your interview later" is on Stage 6 (moves to On the day with the appointment pack), the GDIT address for AIS errors is on Stage 4, and medical validity is on Stage 5 (`#medical-validity`). The "Submit your timeline" prompt for rebooked dates goes too.

**Interview questions** (`/guide/interview/questions`). Today's question bank, plus Stage 6's "What officers assess" and "Common interview questions" sections. The bank keeps its filters, flashcards and `?theme=` / `?cat=` deep links.

**On the day** (`/guide/interview/on-the-day`). Stage 6's Arrival, What to bring and Interview structure, then Community interview experiences with the post-worksheet accounts first. Links the day sheet and the interview checklist at the top.

**Called back to interview** (`/guide/interview/reinterview`). Today's `/interview/reinterview`, plus the nationality visa pause addendum (§4.5).

### 4.4 Stage 7 and its children

**Stage 7 overview** (`/guide/after-interview`) keeps its current content and absorbs "221(g) vs 212(a)(4) vs administrative processing vs visa refused" into Possible outcomes, so the reader sorts their result on one page.

**Handed a 221(g)** (`/guide/after-interview/221g`). From `/interview/221g`: What a 221(g) is, The green sheet, The public charge box, If you already have a 221(g), the one-year clock. Links green sheet triage at the top.

**Administrative processing** (`/guide/after-interview/administrative-processing`). Today's page, plus the AP section from `/interview/221g`.

`/interview/221g` stops existing as a page. Its prevention half goes to Prepare and its resolution half to Stage 7. A small anchor map (`public-charge-anchors.js` is the template) sends every old `#anchor` to its new home.

### 4.5 Cross-stage topics

| Page | Now | Proposed | Why |
|---|---|---|---|
| Public charge and its 8 children | `/public-charge/*` | No change | Already a cross-stage topic with its own sidebar (architecture step 7) |
| Petitioner domicile | `/interview/221g/domicile` | `/guide/domicile` | Its "When to do what" table runs from Stage 1 to Stage 9, so it belongs to no single stage |
| Visa pause ruling | `/interview/visa-pause` | Addendum on Called back to interview (`#pause-only`) | A record of the 21 August 2026 ruling, not a step. Only readers with a pause-only 221(g) still need it, and their next step is the re-interview |

#### The visa pause addendum

The re-interview page already has a section, "A pause-only 221(g): sent back, not to the start" (`#pause-only`). That section becomes the pause's only home on the site:

1. Two or three sentences on what the pause was and what the court decided on 21 August 2026, condensed from `/interview/visa-pause` `#what` and `#decided`.
2. What that means for your re-interview (the section's current text).
3. "If you interviewed in London and are not a UK national": kept as an H3, because it is the one group the ruling still affects directly.
4. **Follow the case on News:** links to the existing dated entries on `/news` (the reconsideration reports, the queue order, "London approves a pause case refused in May", the rescission and appeal). News keeps the running record; the guide keeps one stable explainer.
5. "Read the decision yourself" and the page's sources move into the re-interview page's Notes.

The other `/interview/visa-pause` sections ("What has happened since", "What embassies have been told") duplicate news entries, so the addendum links to those entries instead of copying them. `/interview/visa-pause` redirects to `/guide/interview/reinterview#pause-only`.

The pause glossary (`js/pause-glossary.js`) stays on the re-interview page only. Its "Interview cancellations" row describes the August to October 2026 cancellations; mark it ended, or drop it if Erin prefers.

A news item alone would scatter the explainer across ten dated entries with no single page to link a reader to. That is why the design uses the addendum.

### 4.6 Tools

Tools move under `/tools`, so every tool shares one breadcrumb and the left-sidebar layout (style guide §2, D1). Saved ticks key on checklist id, not address, so readers lose nothing.

| Tool | Now | Proposed | Countdown row |
|---|---|---|---|
| Interview binder layout | `/tools/checklist-binder` | No change | As soon as the IL lands |
| Interview date checker | `/interview/dates` | `/tools/interview-dates` | Once you know the date |
| Statement builder | `/public-charge/statement` | No change | 5 working days before |
| Interview day checklist | `/tools/checklist-interview` | No change | Last week |
| Interview-day sheet | `/interview/day-sheet` | `/tools/interview-day-sheet` | Night before |
| Interview email templates | `/interview/templates` | `/tools/interview-emails` | Any time |
| Green sheet triage | `/interview/221g/green-sheet` | `/tools/green-sheet` | After |
| 15-year history worksheet | `/interview/221g/history-worksheet` | `/tools/history-worksheet` | Prepare, or after a request |

The question bank moves into the Guide (§4.3) because most of its value sits in the officer context around the questions.

The `/tools` page keeps its "use this first / in the last week / the night before" labels. Its Stage 6 and Stage 7 groups link to the new Stage 6 overview in place of "Interview: start here".

## 5. Navigation changes

| Place | Change |
|---|---|
| Top nav | Remove "Interview". The nav becomes Guide ▾ · Data · News · Tools · Search, plus "Submit your timeline". `ACTIVE_MAP` lights "Guide" for every `/guide` page; drop the `interview` and `public-charge` → interview entries. Public charge lights "Guide". |
| Guide ▾ menu | Add "Embassy interview" after "Visa guide", pointing at `/guide/interview`. It is the one stage with its own menu entry, because it is the one new readers search for by name. |
| `site-labels.md` | Delete the Interview row. Update "Where each section sits" to the new Guide ▾ list. |
| Guide sidebar | Children as in §4.1. Remove "Interview: start here" and "Avoiding a 221(g)" from Related. |
| Interview sidebar | Delete the `interview` entry in `SECTIONS`. |
| `RELATED_TOOLS` | Re-key the moved pages. The Stage 6 overview lists the tools in countdown order. |
| Homepage stage picker | Its interview shortcuts point at Stage 6 situation anchors. |
| Nav banner (`nav.js:22`) | Retire. It describes the September rescheduling and points at `/interview`. The live notice on Stages 3 to 7 covers London changes. |
| Live notice text | Review its wording for rescheduling content once the block on the hub is gone. |
| Live notice (D3) | Mounts on Stages 3 to 7 only; drop `/interview` from the list and from `style-decisions.test.js`. |

## 6. Redirects

Every move gets a permanent redirect in `vercel.json`, with and without `.html`, and a row in `scripts/url-map.json`. The inbound link counts below come from `public/**/*.html` today; external links from Reddit and Facebook will rely on the redirects.

| Old | New | Internal links today |
|---|---|---|
| `/interview` | `/guide/interview` (hub anchors mapped by script; `#rescheduled` maps to the countdown) | 32 |
| `/interview/221g` | `/guide/after-interview/221g`, with an anchor map for prevention anchors to `/guide/interview/prepare` | 48 |
| `/interview/221g/domicile` | `/guide/domicile` | 23 |
| `/interview/reinterview` | `/guide/interview/reinterview` | 19 |
| `/interview/221g/administrative-processing` | `/guide/after-interview/administrative-processing` | 16 |
| `/interview/questions` | `/guide/interview/questions` (query string kept) | 14 |
| `/interview/visa-pause` | `/guide/interview/reinterview#pause-only` | 14 |
| `/interview/dates`, `/day-sheet`, `/templates`, `/221g/green-sheet`, `/221g/history-worksheet` | `/tools/…` per §4.6 | 67 |

Anchors on today's Stage 6 (`#arrival`, `#what-to-bring`, `#structure`, `#questions`, `#community`, `#officers`) redirect to the matching child page by script, as `public-charge-anchors.js` does.

## 7. Build order

Each phase ships on its own, passes `npm test`, and leaves no broken link.

| Phase | Work | Readers notice |
|---|---|---|
| 1 | Split Stage 6 into overview plus Prepare, Questions, On the day. Merge the two action lists into the countdown. Anchor map for old Stage 6 anchors. Delete the hub's rescheduled block and the nav banner. | Shorter Stage 6; one action list; no stale rescheduling text |
| 2 | Move re-interview, 221(g) and administrative processing into the Guide. Retire `/interview/221g`. Domicile to `/guide/domicile`. | Before and after content separated |
| 3 | Move tools under `/tools`. Redirect `/interview`. Remove "Interview" from the top nav and add "Embassy interview" to Guide ▾. Update labels, sidebars, `RELATED_TOOLS`, sitemap, homepage, tests (`breadcrumbs`, `section-nav`, `style-decisions`, `homepage`). | One sidebar throughout |
| 4 | Visa pause addendum; retire `/interview/visa-pause`. | One page to send a pause-case reader to |

Phase 1 alone fixes the missing statement step, the page length and the stale text, so it should ship before new interview letters arrive. Phases 2 and 3 carry the redirect risk; they can follow straight after, since Erin has cleared the traffic for redirects.

## 8. Decisions (settled 9 December 2026)

| Question | Decision |
|---|---|
| Top-nav label | Remove "Interview". Readers reach the interview through Guide ▾, which gains an "Embassy interview" entry. |
| Rescheduled-interview content | Delete the block. Its lasting rules already sit on Stages 4, 5 and 6. |
| Visa pause ruling page | Addendum on Called back to interview, linking to the dated news entries. The page redirects there. |
| Redirect traffic | Redirect all old addresses; no address needs to stay live. |

## 9. Principles behind the choices

- **One local nav per task.** Nielsen Norman Group, "Local navigation" and Nielsen heuristic 4 (consistency and standards). The current split shows a different sidebar depending on which interview page the reader lands on.
- **Content ordered by the reader's sequence.** GOV.UK Service Manual, "Structuring content as a step by step". The countdown orders tasks by when the reader does them.
- **Page length and splitting.** `EDITORIAL_STANDARDS_REVIEW.md` H2; `docs/style-guide.md` §3.
- **One canonical home per fact.** `STAGE_PAGE_RESTRUCTURE.md` C2. The merged action list removes the drift in §2.
- **Address follows hierarchy.** `docs/site-labels.md`; `SITE_ARCHITECTURE_REVIEW.md` F3.

## 10. Phase 1: what shipped (9 December 2026)

| Change | Where |
|---|---|
| Stage 6 is an overview (about 1,200 words): situation chooser, one action list in date order, tools, an "In this stage" list, Before you move on | `public/guide/interview.html` |
| Four child pages, with blocks moved word for word and footnotes renumbered per page | `/guide/interview/prepare`, `/questions`, `/on-the-day`, `/experiences` |
| Old Stage 6 anchors (`#arrival`, `#community`, `#chris-ir1` and 10 more) jump to the new page | `public/js/moved-anchors.js` |
| Internal links to those anchors point at the new pages | 8 files, including `js/checklist-data.js` |
| Rescheduled block and its chooser card deleted from the hub | `public/interview.html` |
| Homepage Stage 6 shortcuts: "I have an interview date" goes to the action list; "I have been called back after a 221(g)" replaces "My interview was rescheduled" | `public/index.html` |
| Stage 3's link to the deleted block points at the weekly news roundup | `public/guide/waiting.html` |
| Guide sidebar, related tools, `/guide` outline and sitemap list the four child pages | `js/section-nav.js`, `guide.html`, `sitemap.xml` |
| Tests: id snapshots, child-page checks, workbook skip list | `test/` |

**Where Phase 1 departs from §4:**

- **Action list, not a countdown table.** The heading stays "Action list", as on every other stage, and each item leads with its timing ("At least five working days before…"). The master workbook reads stage action lists item by item, so a table would have broken its Tasks tab. Items that repeat earlier stages carry `data-workbook="skip"`.
- **A fifth page: Community interview accounts.** Moving the accounts onto On the day made that page 4,700 words. On their own page, On the day is about 1,250 words. The accounts page runs to about 3,500 words; it is a collection of separate accounts, so it stays one page.
- **Question bank not merged yet.** `/guide/interview/questions` holds Stage 6's officer and question sections, and renders the same bank. Moving `/interview/questions` itself waits for Phase 3 with the other address changes.
- **The nav banner needed no change.** It was already switched off (`BANNER_ENABLED = false`). Its stale text goes when Phase 3 removes the Interview nav item.

**Dates.** The moved content keeps "Last reviewed 7 December 2026", because nobody checked it against sources again. "Last updated" moves to 9 December on the pages whose wording changed.

## 11. Phase 2: what shipped (9 December 2026)

| Old address | New address | Notes |
|---|---|---|
| `/interview/reinterview` | `/guide/interview/reinterview` | Stage 6 child, after the community accounts in the pager |
| `/interview/221g` | `/guide/after-interview/221g` ("Handed a 221(g)") | Keeps what a 221(g) is, the green sheet, the public charge box, how to respond, and the comparison table |
| `/interview/221g/administrative-processing` | `/guide/after-interview/administrative-processing` | Stage 7 child |
| `/interview/221g/domicile` | `/guide/domicile` | Cross-stage topic, listed under Related in the Guide sidebar beside Public charge |

- **Prevention moved to Prepare for your interview:** "The most common cause: money", "The petitioner's domicile problem", the stage-by-stage list (now "Avoid a 221(g): what to do at each stage"), the "short version" summary and the official sources behind them. Prepare is about 1,700 words; no section passes 1,200.
- **Old links:** `vercel.json` sends each old address (with and without `.html`) to the new one, and the older pre-November redirects now skip the middle step. `scripts/url-map.json` records the moves. Old 221(g) anchors that moved (`#prevent`, `#financial`, `#domicile`, `#reinterview`, `#security`, `#dualuse`) jump on from the new page via `moved-anchors.js`; the browser keeps the anchor through the server redirect. 39 files link straight to the new addresses. A link that spoke of preventing or avoiding a 221(g) now points at Prepare; the rest point at Handed a 221(g).
- **Frame:** the four pages use the stage frame (`stage.css`, eyebrow, previous/next pager) like the other guide child pages, in place of the article frame and its "Back to" links. Content, anchors and sources are unchanged apart from the 221(g) page's opening paragraph, which no longer promises the prevention content.
- **Stage 7** gains an "In this stage" list, and its 221(g) callout now sends readers to Handed a 221(g), with a link to Prepare for avoiding one.

**Where Phase 2 departs from §4:**

- The comparison table ("221(g) vs 212(a)(4) vs administrative processing vs visa refused") stays on Handed a 221(g). Stage 7's Possible outcomes already summarises each outcome, so moving the table there would repeat it.
- Old `#reinterview` and `#security` links land at the top of their new page, since the content behind those anchors was a summary of that page.
- Green sheet triage and the 15-year history worksheet stay at `/interview/221g/…` until Phase 3 moves the tools. Their breadcrumbs drop the 221(g) step in the meantime.

## 12. Phase 3, with Phase 4 folded in: what shipped (9 December 2026)

Closing `/interview` would have left `/interview/visa-pause` without a section, so the visa pause addendum (Phase 4) shipped in the same change.

| Old address | New address | Notes |
|---|---|---|
| `/interview` | `/guide/interview` | The hub is deleted. Its anchors jump on through `moved-anchors.js`: `#first` → Stage 6 `#situation`, `#reinterview` → the re-interview page, `#handed` → Handed a 221(g), `#waiting` → Stage 7 |
| `/interview/dates` | `/tools/interview-dates` | |
| `/interview/day-sheet` | `/tools/interview-day-sheet` | |
| `/interview/templates` | `/tools/interview-emails` | |
| `/interview/221g/green-sheet` | `/tools/green-sheet` | |
| `/interview/221g/history-worksheet` | `/tools/history-worksheet` | |
| `/interview/questions` | `/guide/interview/questions` | Vercel keeps `?theme=` and `?cat=`; links inside the site add `#questions` |
| `/interview/visa-pause` | `/guide/interview/reinterview#pause-only` | Condensed into the re-interview page |

- **Navigation:** the top-nav Interview item is gone. Guide ▾ lists Visa guide, Embassy interview, Life in the USA and Naturalization. Stages 6 and 7 and the public charge pages light Embassy interview. The `interview` sidebar is deleted; the tools use the Tools sidebar and breadcrumbs (Home › Tools), and their "Back to your interview hub" links go to All tools. The Guide and Public charge sidebars drop "Interview: start here".
- **Question bank:** the filters, search and flashcards moved into `js/question-bank-tool.js` and `css/question-bank.css` (every rule under `.qb-tool`). The static list stays for readers without JavaScript; the tool hides it once it runs. Flashcard progress keeps the old `avg-qb-known` key, so returning readers keep their "got it" marks.
- **Visa pause:** the re-interview page's pause-only section now opens with what the pause was and what the court decided, then the existing guidance, a progress box (`#pause-progress`, figures as of 3 December 2026 and the 19 March 2027 deadline), an H3 "If you interviewed in London and are not a UK national" (`#london`), and an H3 "Follow the case on News" (`#follow-pause`) linking eight News entries. The CourtListener docket, the opinion PDF, the appeal, the *Medani* docket, the queue cables and Proclamation 10998 joined the page's sources. Links elsewhere now say "a pause-only 221(g)". The section is about 900 words.
- **Pause glossary:** the "Interview cancellations" row now reads "Mostly rebooked" rather than ended. The 26 November News roundup says London was still working through the canceled interviews, and the first new interview letter since July was reported on 7 December, so "ended" would overstate it. It links to News; the old `/guide#interview-cancellations` target no longer existed.
- **Elsewhere:** homepage card and chips, the /guide outline, the tools page, 404 and search pages, `sitemap.xml`, `llms.txt` (and `scripts/fair/build-fair.mjs`), `docs/site-labels.md` and the style guide's D3 rule. `nav.js`, `section-nav.js`, `moved-anchors.js`, `news.js` and `pause-glossary.js` carry `?v=20261209p3`.

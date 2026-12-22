# When members escalated: design

**Why:** Readers ask how long is long enough before a demand letter or a writ of mandamus. The page showed days from escalation to approval, but not how long people had waited first.

**Approaches:** A timeline by priority date, a calendar scatter (one dot per person, so a post could be matched), and counts by months waited. Erin asked for the time to escalate, for demand letters and writs. Counts by months waited answer that, so that is what we build, with a small table by priority date.

**What it shows** (`/data/escalations#when`)
- Two bar charts on one scale: months from priority date to letter, and to writ.
- Median days to approval for people who escalated before and after 18 months.
- Median wait before escalating, by priority date group.

**Rules**
- 2026 spouse approvals with a dated step. Someone with both steps counts as a writ.
- Medians only. No band under 5 people. A median from fewer than 10 is marked "few cases".
- No success rate and no recommended month: people still waiting are missing from the posts.
- Figures come from `scripts/build-post-totals.mjs`; tests tie the page, the API and the totals together.

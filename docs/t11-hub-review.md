# T11 and T13: section hubs against the `/guide` hub pattern (audited 10 December 2026)

The pattern, from `GUIDE_HUB_REVIEW.md` and PR #314: a hub lists every page in its section, in order, with one line each, and drops figures another page owns. Target under 600 words.

## Where each hub stands

| Hub | Words | Pages linked | Repeats another page |
|---|---|---|---|
| `/interview` | none | n/a | Closed in #351; redirects to `/guide/interview`, a stage page. Nothing to do. |
| `/data` | 526 | 10 of 11 | No. Missing `/data/how-long`. |
| `/tools` | 1,094 | 18 of 18 top-level tools | Mostly no. 16 of 25 cards run to 2 or 3 sentences. The 8 relationship-evidence category examples are linked from `/tools/relationship-evidence/example`, which is fine. |
| `/naturalization` | 1,389 | 13 of 13 | Yes: the UK-born citizen figures (also on `/data/uk-born`, the oath page and the calculator) and the reduced fee and fee waiver (also on `/naturalization/file-n400`). |
| `/public-charge` | 2,743 | 8 of 8 | No. Its factors, risks, benefits and submission sections exist only here. |

## Proposed changes

- **H1 `/data`.** Add `/data/how-long` to the list, first under "From members", with one line: "Our planning estimate for a petition filed now, phase by phase."
- **H2 `/tools`.** Cut each card to one sentence. Drop the form-edition note ("Updated for the 08/24/26 form edition") from the two I-864 cards; the tool pages carry it. No tools move.
- **H3 `/naturalization`.**
  - Drop the "Did you know?" UK-born figures; link `/data/uk-born` from "What changed" or sources instead.
  - Move the proposed fee rule (Federal Register 2026-12542) into the fee section of `/naturalization/file-n400`, which already has the $380 reduced fee and Form I-912. On the hub, "Help with the fee" becomes one line linking there.
  - Keep "Get free and low-cost help" and the Track My Visa naturalization server: no other page carries them, and they cut across steps, like "Topics across stages" on `/guide`.
  - Re-review date: the hub shows Last reviewed 11 November 2026, due monthly.
- **H4 `/public-charge` (T13).** This hub is the section's main article: about 1,900 of its 2,743 words (the five factors, where cases go wrong, benefits, how to submit) appear on no other page, and stage pages link to its anchors. Two ways forward:
  - **(a) Keep it as an article hub.** Trim only what repeats: "Then do these four things" restates the stage table below it. Saves about 150 words.
  - **(b) Split it.** Move the factors, risks and benefits to a new child page and the submission steps into `/public-charge/statement`; the hub keeps the intro, the builder, the stage table and the page list. Gets it near 900 words, but moves anchors that the stage pages and the builder link to (`#factors`, `#risks`, `#benefits`, `#submit`), so each needs a redirect or a link update.
  - Recommendation: (a) now. Reconsider (b) with T8, which splits `/life` the same way.

## Applied 10 December 2026

Erin approved H1 to H3 and option (a) for H4.

- `/data`: "How long will it take?" heads the "From members" list. Page history updated.
- `/tools`: 14 cards cut to one sentence; the I-864 cards drop the form edition. New page history line; Last updated 10 December 2026.
- `/naturalization`: the "Did you know?" UK-born figures are gone (they stay on `/data/uk-born`, the oath page and the calculator; the history line links `/data/uk-born`). "Help with the fee" is one line linking `/naturalization/file-n400#fee`; the step list and "What changed" link there too. The `#fee` heading stays on the hub, so the checklist PDF's old link still lands. Reviewed 10 December 2026: I rechecked the 120-day court option against 8 USC 1447(b) and the Federal Register for a final fee rule (none; only correction C1-2026-12542 of 8 July 2026).
- `/naturalization/file-n400`: new "Reduced fee, fee waiver and the proposed rule" section (`#fee`) with the card, the three fee routes and their sources, in the page's own callout style. Page history line added. `js/n400-checklist.js` links there (`?v=20261210t11`).
- `/public-charge`: "Then do these four things" removed; its flashcards link moved to the rehearsal item under "Where cases go wrong". Logged in "What changed on this page".
- Word counts after: `/data` 556, `/tools` 1,020, `/naturalization` 1,249, `/public-charge` 2,694.

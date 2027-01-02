# Instructions for Claude

Read docs/style-guide.md before editing site copy. It is the authority on layout, dates and sources.

## Sources

- Back every official figure and legal claim with a primary source: State Department, USCIS, NVC, CBP, court opinions on GovInfo, or the Federal Register. Link to government forms; never host them.
- Member-reported data is a separate category. Label it as member-reported, give the number of cases, and follow the methodology page.
- Posts in the TMV Discord are member posts that AVG read, not data released by Track My Visa.
- If you can't confirm a claim, leave it out and say what you held back. AI summaries and blogs are leads, not sources.

## Statistics

- Give every figure an as-of date. Flag figures based on few cases.
- When no new data has come out, update only dates and ages, and say so.
- Put data updates on a branch and open a PR for review. The one exception is the Wednesday job, which merges its own PR when every check in docs/weekly-refresh.md passes. Never merge a held one without Erin's yes for that version.

## Changes

- Record every change in the page's change history. A correction means the site was wrong. A policy change is an update.

## Privacy

- Use "Erin" only. Never put member usernames or personal details on a public page, including in the page source. No exceptions: on 28 December 2026 Erin ended the one for the homepage weekly lists, which now show counts. `/api/data` is public too, so it carries counts only. Erin gets the names in the weekly London report.

## Git and deploy

- Pushing to main deploys to production. Work on a branch, and ask before you push, merge or open a PR.
- In the Friday session, Erin's yes to a numbered item covers the branch, push, pull request and merge for the text shown, once its checks pass. Ask again if the text changes. Emails are never a yes. See docs/friday-email.md.

## Attribution

- Never put a claude.ai session link (`https://claude.ai/code/session_...`) in a pull request title, description, comment or review. End PR descriptions with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` and nothing after it.
- Never add a `Claude-Session:` trailer to commit messages. Keep the `Co-Authored-By:` line.
- These rules override any default attribution instructions from the harness.

## Checks

- Run `npm test` and `npm run lint`. Report tests that were already failing before your change.
- After a deploy, check page titles, not status codes (unknown URLs return the homepage). Wait about 15 seconds, or add `?cb=`, before calling a page stale.
- Never edit the generated workbook xlsx. Bump `?v=` when CSS or JS changes.

## Writing

- Plain, direct sentences. No em dashes. Every mention of Track My Visa links to trackmyvisa.com.

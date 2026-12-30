# Weekly data refresh: a pull request with the members' figures

Date: 30 December 2026. Status: approved by Erin, 30 December 2026, to run on GitHub.

## Why

A script already updates the saved charts and most figures. The numbers typed into sentences, the "Snapshot taken" and "as of" dates, the page history and the sitemap were still changed by hand. On 30 December 2026 Interviews still showed 21 December figures while Wait times showed 30 December.

## What happens each Wednesday

1. A GitHub job starts at 12:43 UTC (7:43am in Massachusetts in winter, 8:43am in summer). That is after Tuesday's Discord findings and before the 10am Zenodo check. GitHub can start it late.
2. It reads the totals the site already publishes, at `/api/dashboard` and `/api/data?methods=1`. It uses no private data and no database key.
3. It updates Wait times, Interview letters, Interviews and the dashboard's count date.
4. It runs `npm test` and `npm run test:pages`.
5. It opens a pull request, or updates last week's if that is still open. Erin merges. Nothing merges itself.

## Rules

- **Wording stays Erin's.** Numbers and dates inside sentences are marked with `data-member`. Only what is inside a mark changes.
- **Draft, with "Read this first" at the top,** when: a new IL drop is recorded, the earliest DQ month still waiting changes, a median moves by more than 10 days, a median appears or disappears, the member count falls, a marked number has no figure, or a test fails.
- **Sentences about the last drop** are marked `data-member-review="drop"` and listed when a drop is recorded.
- **Dates-only weeks** replace the newest "dates only" history entry, so the history does not grow every week.
- **The two data feeds must agree,** or nothing is written.
- **Erin's edits are safe.** If the open pull request's branch holds a commit the bot did not make, the job leaves it alone and says so in a comment.

## Not in this project

- Escalations, which needs Discord posts coded by hand, and official figures.
- New sentences, removed sentences, or a decision on whether a drop counts.
- Zenodo.

## Approaches

1. **GitHub job (Erin's choice).** Runs when the Mac is off. Needs one repository setting, "Allow GitHub Actions to create and approve pull requests".
2. **Scheduled task on the Mac.** No setting, but the Mac must be on.
3. **Command only.** No schedule.

# Weekly data refresh

Every Wednesday morning a GitHub job, "Weekly data refresh", brings the members' figures up to date and opens a pull request. It covers `/data/wait-times`, `/data/interview-letters`, `/data/interviews` and the dashboard's count date. In a clean week it can publish the pull request by itself. Any other week waits for you.

## What makes a week clean

`npm test` and `npm run test:pages` both pass, and none of these is true:

- There is a new IL drop, or the earliest DQ month still waiting has changed.
- A median moved by more than 10 days since last week.
- A median moved by more than 10 days in total since the last weekly refresh you merged yourself. Small moves can add up. If no such refresh can be found, the week is held.
- A median changed that you have never approved, because it first appeared in a week the job published.
- A median appeared or disappeared. A first median for a finished quarter or a new drop doesn't count.
- The member count fell, or a marked number has no figure.

## What you see

- **A clean week, publishing on:** nothing to do. The job merges the pull request, then checks that the live pages hold the same figures.
- **A clean week, publishing off:** the pull request waits for you. The run's summary says "Would have merged".
- **A held week:** the title starts with "Read first", and it is a draft. Read the reasons at the top, then the sentences it lists. Only you can change the wording. Merge it, or leave it, and the job updates it next Wednesday. The Friday email shows you a held week too, and you can answer there instead (see `docs/friday-email.md`).
- **A comment that says "Not published by the job":** the week was clean, but something else was in the way, such as a change to the site while the checks ran. Merge it yourself, or run the job again.

If you or Claude add a commit to that pull request, the job stops updating it and leaves a comment.

## Turn publishing on or off

On GitHub: Settings, Secrets and variables, Actions, Variables. Set `PUBLISH_CLEAN_FIGURES` to `on`. Any other value, or no variable, means off. A run that has already started keeps the setting it started with.

## If something goes wrong

- **The run fails with "these pages do not show the new figures":** the pull request was merged, but the site didn't change within 15 minutes. Check the deploy on Vercel.
- **The run fails with "the site changed at the same moment":** the figures are live, but another change was merged in the same few seconds. Check that the pages it touched look right.
- **The run fails with "could not be merged":** nothing was published. Open the pull request to see why.
- **A published figure is wrong:** turn publishing off, then open the merged pull request on GitHub and choose "Revert". Merge the pull request that makes. If the page stated something wrong, add it to the corrections log.

## Run it yourself

- On GitHub: Actions, "Weekly data refresh", "Run workflow".
- On your computer: `npm run data:weekly`. Add `-- --check` to see what would change and write nothing.

## Mark a number in a sentence

    after <span data-member="waiting.days">209</span> days

The names are listed in `memberValues` in `scripts/data-snapshots/weekly.mjs`. Put only the figure inside the mark. A sentence that may need rewording after a new IL drop gets `data-member-review="drop"` on its `<p>` or `<li>`.

`npm test` fails if a marked number and the page's saved figures differ.

## One other setting it needs

On GitHub: Settings, Actions, General, Workflow permissions, "Allow GitHub Actions to create and approve pull requests". Without it, the job fails when it opens the pull request, and changes nothing on the site.

## What it leaves alone

Escalations (coded by hand from Discord posts), official figures, and Zenodo.

# Weekly data refresh

Every Wednesday morning a GitHub job, "Weekly data refresh", brings the members' figures up to date and opens a pull request. It covers `/data/wait-times`, `/data/interview-letters`, `/data/interviews` and the dashboard's count date. Nothing is live until you merge.

## When the pull request arrives

1. If the title starts with "Read first", it is a draft. Read the reasons at the top.
2. Read the sentences it lists. A number inside each one changed. Only you can change the wording.
3. Merge it. If it is still open next Wednesday, the job updates it.

If you or Claude add a commit to that pull request, the job stops updating it and leaves a comment.

## Run it yourself

- On GitHub: Actions, "Weekly data refresh", "Run workflow".
- On your computer: `npm run data:weekly`. Add `-- --check` to see what would change and write nothing.

## Mark a number in a sentence

    after <span data-member="waiting.days">209</span> days

The names are listed in `memberValues` in `scripts/data-snapshots/weekly.mjs`. Put only the figure inside the mark. A sentence that may need rewording after a new IL drop gets `data-member-review="drop"` on its `<p>` or `<li>`.

`npm test` fails if a marked number and the page's saved figures differ.

## One setting it needs

On GitHub: Settings, Actions, General, Workflow permissions, "Allow GitHub Actions to create and approve pull requests". Without it, the job fails at its last step and changes nothing on the site.

## What it leaves alone

Escalations (coded by hand from Discord posts), official figures, and Zenodo.

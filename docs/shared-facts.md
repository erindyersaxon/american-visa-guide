# Shared facts

Each fee the site quotes is stored once, in `data/facts.json`. One command writes it into every page that uses it.

## Change a fee

1. Check the new amount at the fee's `source` link.
2. In `data/facts.json`, change `amount` (type 1440, with no comma or quotes) and set `checked` to today. Add or change `effective` if the source gives a start date.
3. Run `npm run facts`.
4. Read the sentences it lists at the end. They depend on the fee, and only you can reword them. Copy the list into the pull request, because the command shows it only once.
5. Run `npm test`, then open a pull request.

To see what would change first, run `npm run facts -- --check`. It writes nothing.

If you check a fee and it has not changed, set `checked` to today. No page changes.

On each page where a figure changed, the command also moves "Last updated", adds a page history entry with the old and new amounts, and updates the sitemap. It never changes "Last reviewed", old history entries, news or the corrections log.

If the site was wrong, and the fee did not change, reword the new history entries as corrections and add one to the corrections log. The command always writes "update".

An N-400 fee also appears in the naturalization checklist PDF, which the command rebuilds. The Google Docs copy is separate, so replace it by hand.

## Record NVC's weekly update

1. Open NVC's timeframes page in your browser and note its "As of" date and the three dates it is working on.
2. Run the command with those dates:

       npm run nvc:record -- --as-of 2027-01-04 --case-creation 2026-12-22 --document-review 2026-10-15 --inquiry 2026-12-30

3. Read the sentences it lists, such as comparisons with earlier weeks, and reword them if they need it. Copy the list into the pull request, because the command shows it only once.
4. If a news item follows these waits, update it in `public/js/news.js`. The command does not change news.
5. Run `npm test`, then open a pull request.

The dates go in `data/official-stats/nvc_timeframes.csv`, and `data/timeline-lines.csv` gets the review wait for /data/how-long. The command then updates the five pages that show the figures, their charts and histories, and the sitemap. It also moves the homepage's "Updated" dates, which match /data/how-long. It prints the SQL for Supabase at the end.

If you typed a date wrong:

- **One of the three dates:** run it again with the same "As of" date and the right dates.
- **The "As of" date:** run it again with the right dates and add `--instead-of` with the wrong one, such as `--instead-of 2027-01-05`.
- **It is already live:** that is a correction, so reword the new history entries and add one to the corrections log.

The command stops if a date does not exist, is in the future, or moves a wait by more than 60 days. If a wait really did move that far, add `--sure`. If anything fails, it puts every file back.

A date from an earlier year than the "As of" date shows its year. The page marks are:

| Mark | Shows |
|---|---|
| `nvc.asof` | 28 December 2026 |
| `nvc.review.date`, `nvc.creation.date`, `nvc.inquiry.date` | 10 October |
| `nvc.review.days`, `nvc.creation.days`, `nvc.inquiry.days` | 79 days |
| `nvc.review.wait` | a 79-day |
| `nvc.review.weeks` | 11 |
| `nvc.review.short` | 10 Oct 2026 |

A page that shows any of these also needs an `nvc.asof` mark.

## Use a stored fee on a page

Put the mark around the amount only:

    <span data-fact="fee.nvc.visa">$325</span>

In `public/js/checklist-data.js`, escape the quotes: `<span data-fact=\"fee.nvc.visa\">$325</span>`.

If a sentence depends on a fee but the command cannot reword it, mark the sentence. The command lists it when the fee changes:

    <span data-fact-review="fee.medical.45plus">£400–530</span>

## Add a fee

Add it to `data/facts.json` with `label`, `amount`, `currency` (`USD` or `GBP`), `source` and `checked`. The label finishes the sentence "the ... is now $330", so start it in lower case unless it is a name. For a total, give `label` and `sum`, a list of the fees to add up.

## When the command stops

It puts every file back and says what went wrong, so you can fix the cause and run it again.

- **"No stored figure is called ...":** the name in a mark is misspelled.
- **"A mark cannot be read":** use double quotes, and put the mark around the amount only.
- **"Executable doesn't exist":** the browser that rebuilds the contents boxes and the PDF is missing. Run `npx playwright install chromium`.

## When a test fails

- **"Run npm run facts":** a page and the stored fee differ.
- **"Mark each figure":** someone typed a stored amount without a mark. Mark it. The test looks for words such as "ACRO" or "adult" near the amount, so unrelated prices pass. If it still picks out a different price, add that to `EXCEPTIONS` in `test/facts.test.js` with a reason.
- **"NEAR needs a line":** you added a fee. Add words that appear beside it to `NEAR` in the same file.

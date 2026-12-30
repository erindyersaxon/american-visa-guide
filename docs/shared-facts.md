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

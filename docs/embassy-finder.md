# The embassy finder: monthly check

The finder on [`/guide/other-embassies`](../public/guide/other-embassies.html) names the embassy for an IR or CR case. Its answers are only as good as the last check, so it **hides itself 60 days after the oldest of its three check dates**. The rest of the page stays up. From day 31, the weekly link check summary asks for a new check.

The State Department and embassy sites refuse automated reading, so a person opens each page.

## Each month

1. **Save the list.** Open the [official list](https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/list-of-posts.html) in a browser and save it as a PDF, the same way each time.
2. **Compare it** (on a Mac):

   ```bash
   npm run finder:compare -- "path/to/list.pdf"
   ```

   Fix `places` and `posts` in `public/js/embassy-data.js` for each change it prints. Then run it again with `--accept` and today's date, such as `--accept 2027-01-26`, to save the new list. `npm test` then fails if `places` and the list disagree. It can't match six places by name, so look at those by eye: they are listed in `test/embassy-list.test.js`.
3. **Check the travel ban.** Open the State Department's [suspension page](https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html). Confirm it is still in effect and names the same 39 countries as `ban`.
4. **Check the five warnings.** Open each embassy's newest alert and read "Operational Status". The links below are the ones last used, so look on the same site for a newer one. Update or remove its entry in `notices`. Look at the [newsroom](https://travel.state.gov/en/newsroom.html) for other embassies that need one.

   | Embassy | Start here |
   |---|---|
   | Abu Dhabi | [1 September alert](https://ae.usembassy.gov/security-alert-u-s-embassy-abu-dhabi-united-arab-emirates-september-1-2026/), and its [notice about visa services resuming](https://ae.usembassy.gov/important-notice-resumption-of-routine-visa-services/). On 26 December 2026 the notice, dated 8 August 2026, said only that "limited visa processing is available" |
   | Baghdad | [Visas page](https://iq.usembassy.gov/visas/) |
   | Kinshasa | [Pause notice](https://travel.state.gov/en/newsroom/visas/2026/temporary-pause-of-visa-operations.html) |
   | Muscat | [11 December alert](https://om.usembassy.gov/security-alert-u-s-embassy-muscat-december-11-2026/) |
   | Riyadh | [16 December alert](https://sa.usembassy.gov/security-alert-u-s-mission-to-saudi-arabia-december-16-2026/) |

5. **Check Jerusalem.** Open its [immigrant visa page](https://il.usembassy.gov/immigrant-visas/) and confirm it still names residents of the West Bank and Gaza.
6. **Update the page.** Change the three dates in `checked`. Change the travel ban's date on the page, bump `embassy-data.js?v=`, and add a page history line. Then open a PR.

## Rules

- Change a date in `checked` only after doing that check.
- A warning says only what the notice says, with its date. If a notice doesn't mention immigrant visas, say so.
- Never write that an embassy is "routine" or "back to normal".
- Keep the wording "This nationality is affected by the travel ban".
- If a page won't open, leave its date alone. The finder hiding itself is the safe result.
- Palestinian territories isn't on the official list. That entry comes from the Jerusalem embassy's own page.

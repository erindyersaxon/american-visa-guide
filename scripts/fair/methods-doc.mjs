// METHODS.md in the Zenodo deposit: how every member figure is calculated, for
// a reader who wants to check or challenge it. The rules come from methods.mjs,
// so the site, the README and this file cannot state different ones.

import { PHASES, groupType } from '../../api/_lib/phases.js'
import { liveRules, importNote, METHODS_VERSION } from './methods.mjs'

const list = (key) => PHASES.filter(p => groupType(p.key) === key).map(p => `  - ${p.label}`).join('\n')

export function methodsDoc(META, { version, exportedAt, runs, seed }) {
  return `# How the member figures are calculated

Methods version ${METHODS_VERSION.dataset}. Dataset version ${version}, exported ${exportedAt.slice(0, 10)}.

These figures describe members of American Visa Guide with cases at the US Embassy in London. They are not a sample of all London cases and not a forecast.

## Rules

Each rule is given first in plain words, then in technical terms.

${liveRules('dataset').map((r, i) => `${i + 1}. **${r.plain}** ${r.technical}`).join('\n')}

## Who is in the data

Members choose to share their dates, at any stage of their case. ${importNote(META)}

The README lists who is left out and how duplicate submissions are handled.

## Letter batches

London sends interview letters in batches. One decision sets the date for many members, so members in one batch are not independent. Treating them as independent would make the margins too narrow.

Each letter dated no more than 2 days after the one before it joins the same batch. Batches are built from member reports, so a batch can be one person.

## Margins

1. Take the members behind the published median, and only them.
2. Put them in groups. The group for each step is listed below. A member with no letter logged is a group of one.
3. Draw as many groups as there are, at random, allowing repeats. Take the median.
4. Repeat ${runs.toLocaleString('en-US')} times, starting from the fixed seed ${seed}.
5. The margin runs from the 2.5th to the 97.5th percentile of those medians.

This is a cluster bootstrap percentile interval. The window of dates is held fixed, so the margin does not cover the choice of window. Fewer than 5 groups gives no margin. Fewer than 10 is marked approximate, because this method can be too narrow with few groups.

Groups by step:

- Letter batch:
${list('letter batch')}
- Interview date:
${list('interview date')}
- Member:
${list('member')}

\`method_checks.csv\` also gives \`drop_one_low\` and \`drop_one_high\`: the lowest and highest median after removing each group in turn, where there are at least 5 groups. That check uses no random draws and no probability theory.

## The letter wait curve

\`letter_wait_curve.csv\` covers one step: documentarily qualified (DQ) to interview letter, by the quarter of the DQ date.

- **Finished:** a member with a letter counts from the day it came. Cases where the letter is dated on or before the DQ date are left out as entry errors.
- **Not finished:** a member with no letter logged counts as waiting until their last submission, then drops out of the calculation. That date is only used for entries made through our form. For records we loaded, and records with no source noted, the date can be the day we loaded them, so they drop out on the DQ date.
- **Later step, no letter date:** we take the letter to have come by the first later step after DQ (medical, interview or passport). We do not know the day, so these members drop out of the Kaplan-Meier calculation on the DQ date. The band counts them as having a letter from that later step.
- **Estimate:** one minus the Kaplan-Meier estimate. For each day *t* on which letters came, with *d* letters and *n* members not yet finished or dropped out, the share still without a letter is multiplied by (1 - *d*/*n*). Where the result is below \`band_low_pct\`, we use \`band_low_pct\`, because at least that share is known to have had a letter.
- **Band:** \`band_low_pct\` assumes none of the members we cannot account for had a letter by that day. \`band_high_pct\` assumes all of them did.
- **Margin:** as above, with whole letter batches redrawn, and members with no letter logged redrawn separately, one by one. An estimate of 0% or 100% has no margin, because this method would wrongly return no uncertainty. It is marked \`do_not_quote\`.
- **What is left out:** quarters with fewer than 10 members, and days on which we can account for fewer than 80% of them.

Points are every 10 days, because an exact day can be one member's wait.

## Past figures against what happened

\`backtest.csv\` checks one figure: the median wait from DQ to interview letter.

1. Take each letter batch with at least 5 members.
2. Rebuild the median and middle half from letters sent before that batch, with the same window rules. Skip the batch if fewer than 10 members had finished.
3. Compare that median with the median wait in the batch. A difference of less than 1 day counts as the same.

It uses today's records, so it shows what the method would have said, not what we published at the time. We give no result with fewer than 5 comparisons.

The earlier median looks back, so it runs low while waits grow. It also counts only finished waits, which would pull it down if batches often skipped people. They rarely seem to: a batch usually goes out on one day and takes members up to a DQ date. Of 181 members with a letter in a regular batch after the first one, 13 (7%) had a DQ date that an earlier batch had already passed. That leaves out the member with the latest DQ date in each batch, because one case can run ahead of the rest. Counting those members too, it is 44. Both counts are as of 19 December 2026.

## What we have checked

- **Curve, against a published example.** It matches a published table for 21 leukemia patients at every week, to within 0.0001. The table has tied dates and patients who drop out. An automated test repeats this check. Source: Loyola University Chicago, [Corrected Kaplan Meier Calculations for 6-MP Patients](https://webpages.math.luc.edu/~tobrien/courses/newab/Corrected_KM_Leukemia.pdf).
- **Curve, on our own data.** On 19 December 2026, a second program using exact fractions gave the same shares.
- **Margins.** Automated tests check that each margin uses the same members as the median beside it, and that the same data always gives the same margin. We have not compared the margins with a published statistics package.

## Known weaknesses

- **Who joins.** Members choose to take part. We cannot say how they differ from other London cases.
- **Who is missing from the curve.** Members can add their dates at any stage, and that does not change how long anyone waited. The curve is a share of members, though. If people still waiting are less likely to have joined, the share with a letter can look too high for a recent quarter.
- **Who stops updating.** The curve assumes that members who stop updating wait as long as those who do not. The band drops that assumption.
- **Few batches.** Margins for steps tied to the letter often rest on fewer than 10 batches, and may be too narrow. Read them with \`groups\` and the group check.
- **Finished cases only.** Medians leave out members still waiting, so they can understate waits while a backlog grows.
- **What a margin leaves out.** It covers chance only, not who joined, wrong dates or missing updates.
- **Rules set after seeing the data.** We chose these rules in December 2026, after looking at the data. Later changes are logged with a new methods version.
- **Limits on checking.** The code is public, but individual records are private. Outsiders can check the code and the totals, but cannot rerun the code on the records.

## References

1. Parker et al. (2017). *Vital and Health Statistics*, Series 2, No. 175. Used for the \`do_not_quote\` limits on members and width, which it sets for proportions. We read its standards.
2. Kaplan and Meier (1958). *Journal of the American Statistical Association*, 53(282), 457-481. The curve. We checked the citation only.
3. Field and Welsh (2007). *Journal of the Royal Statistical Society, Series B*, 69(3), 369-390. Redrawing whole groups. We read the abstract. It supports the approach, not the accuracy of our margins with few batches.
4. Cameron, Gelbach and Miller (2008). *Review of Economics and Statistics*, 90(3), 414-427. The warning that 5 to 30 groups is few. We read the abstract. Its correction is for regression, so we do not use it.

Code: ${META.repository} (\`api/_lib/phases.js\` and \`api/_lib/uncertainty.js\`). Plain-language version: ${META.methodology_url}
`
}

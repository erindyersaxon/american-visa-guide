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

## Interview letter (IL) drops

London sends interview letters in groups, usually all on one day. Members call each one an IL drop. One decision sets the date for many members, so members in one IL drop are not independent. Treating them as independent would make the margins too narrow.

Each letter dated no more than 2 days after the one before it joins the same IL drop. IL drops are built from member reports, so an IL drop can be one person.

## Margins

1. Take the members behind the published median, and only them.
2. Put them in groups. The group for each step is listed below. A member with no letter logged is a group of one.
3. Draw as many groups as there are, at random, allowing repeats. Take the median.
4. Repeat ${runs.toLocaleString('en-US')} times, starting from the fixed seed ${seed}.
5. The margin runs from the 2.5th to the 97.5th percentile of those medians.

This is a cluster bootstrap percentile interval. The window of dates is held fixed, so the margin does not cover the choice of window. Fewer than 5 groups gives no margin. Fewer than 10 is marked approximate, because this method can be too narrow with few groups.

Groups by step:

- IL drop:
${list('letter batch')}
- Interview date:
${list('interview date')}
- Member:
${list('member')}

\`method_checks.csv\` also gives \`drop_one_low\` and \`drop_one_high\`: the lowest and highest median after removing each group in turn, where there are at least 5 groups. That check uses no random draws and no probability theory.

## Why there is no survival curve

A survival curve would show the share of members with a letter by each day after DQ. That reads as if each person has some chance of a letter every day. London does not work that way: letters go out on set days, to most people DQ'd up to a certain date. How long someone waits depends mostly on their DQ date and when the next IL drop goes out.

The method also assumes that members with no letter logged would wait as long as the rest. I cannot check that. So I give the median wait in each IL drop instead, as \`median_wait_days\` in \`interview_letter_drops.csv\`. It covers only members who got a letter in that IL drop.

## Past figures against what happened

\`backtest.csv\` checks one figure: the median wait from DQ to interview letter.

1. Take each IL drop with at least 5 members.
2. Rebuild the median and middle half from letters sent before that IL drop, with the same window rules. Skip the IL drop if fewer than 10 members had finished.
3. Compare that median with the median wait in the IL drop. A difference of less than 1 day counts as the same.

It uses today's records, so it shows what the method would have said, not what I published at the time. I give no result with fewer than 5 comparisons.

The earlier median looks back, so it runs low while waits grow. It also counts only finished waits, which would pull it down if IL drops often skipped people. They rarely seem to: an IL drop usually goes out on one day and takes members up to a DQ date. Of 181 members with a letter in a regular IL drop after the first one, 13 (7%) had a DQ date that an earlier IL drop had already passed. That leaves out the member with the latest DQ date in each IL drop, because one case can run ahead of the rest. Counting those members too, it is 44. Both counts are as of 19 December 2026.

## What I have checked

- **Margins.** Automated tests check that each margin uses the same members as the median beside it, and that the same data always gives the same margin. I have not compared the margins with a published statistics package.

## Known weaknesses

- **Who joins.** Members choose to take part. I cannot say how they differ from other London cases.
- **Few IL drops.** Margins for steps tied to the letter often rest on fewer than 10 IL drops, and may be too narrow. Read them with \`groups\` and the group check.
- **Finished cases only.** Medians leave out members still waiting, so they can understate waits while a backlog grows.
- **What a margin leaves out.** It covers chance only, not who joined, wrong dates or missing updates.
- **Rules set after seeing the data.** I chose these rules in December 2026, after looking at the data. Later changes are logged with a new methods version.
- **Limits on checking.** The code is public, but individual records are private. Outsiders can check the code and the totals, but cannot rerun the code on the records.

## References

1. Parker et al. (2017). *Vital and Health Statistics*, Series 2, No. 175. The comparison for my limits on small samples. It covers proportions, not medians. I read its standards.
2. Field and Welsh (2007). *Journal of the Royal Statistical Society, Series B*, 69(3), 369-390. Redrawing whole groups. I read the abstract. It supports the approach, not the accuracy of my margins with few IL drops.
3. Cameron, Gelbach and Miller (2008). *Review of Economics and Statistics*, 90(3), 414-427. The warning that 5 to 30 groups is few. I read the abstract. Its correction is for regression, so I do not use it.

Code: ${META.repository} (\`api/_lib/phases.js\` and \`api/_lib/uncertainty.js\`). Plain-language version: ${META.methodology_url}
`
}

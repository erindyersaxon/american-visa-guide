// The statistical rules behind every member figure, written once. `plain` is
// the wording on /data/methodology (npm run build:fair writes it there).
// `technical` is the wording in the Zenodo README and METHODS.md.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md
//
// `live` says where a rule is in force. A place may not state a rule that is not
// in force there. Raise METHODS_VERSION for that place when a rule changes or
// goes live, and log site changes in the methodology page's history.

import { PHASES } from '../../api/_lib/phases.js'

export const METHODS_VERSION = { site: '1.2', dataset: '1.2' }

const LIVE = { site: true, dataset: true }

const limits = PHASES.filter(p => p.cap).map(p => `${p.label} (${p.cap} days)`).join(', ')

export const RULES = [
  { id: 'evidence', live: LIVE,
    plain: 'Every figure is an official count, a member report or our estimate, and says which.',
    technical: 'Three evidence classes (official counts, member reports, our estimates), kept in separate files in this dataset. Planning estimates on the site can draw on more than one, and say so.' },
  { id: 'members-only', live: LIVE,
    plain: 'Member figures describe our members, not everyone at London.',
    technical: 'The sample is self-selected. We apply no weighting and make no claim about all London cases.' },
  { id: 'median', live: LIVE,
    plain: 'We show the middle wait, the middle half and the number of members.',
    technical: 'Median and quartiles by linear interpolation, with n. This dataset has no means for waits. One chart on the site marks the mean beside the median.' },
  { id: 'margin', live: LIVE,
    plain: 'We show how far chance could move a wait. We call this the margin.',
    technical: '95% percentile interval from a cluster bootstrap of the published median (5,000 runs, fixed seed). Groups are letter batches, interview dates or members, as `group_type` says. No interval with fewer than 5 groups; marked approximate with fewer than 10. It covers chance only, not who joined, wrong dates or missing updates.' },
  { id: 'missing', live: LIVE,
    plain: 'For the interview letter wait, we say who is missing. The download also counts members still waiting at other steps.',
    technical: 'Published beside the statistics: members still waiting (`still_waiting`), members we cannot account for (`unaccounted`) and gaps left out by a length limit (`over_limit`).' },
  { id: 'curve', live: LIVE,
    plain: 'For the letter wait, we show the share who had one by each day.',
    technical: 'One minus the Kaplan-Meier estimate, by quarter of DQ, every 10 days. The band is a worst case: none, then all, of the members we cannot account for had a letter. A point needs at least 10 members, with at least 80% accounted for.' },
  { id: 'small-samples', live: LIVE,
    plain: 'We mark wait figures from fewer than 10 members and leave out the middle half. The download leaves out the median too, and flags figures from fewer than 30.',
    technical: 'Our own rule for waits: withhold under 10, flag under 30. The US National Center for Health Statistics suppresses proportions based on fewer than 30 cases (Parker et al., 2017), but sets no threshold for medians or percentiles.' },
  { id: 'percent-margin', live: LIVE,
    plain: "On the letter wait curve, we don't quote a percentage when its margin is too wide or too few members are behind it.",
    technical: '`do_not_quote` is true when the interval is 30 points wide or more, or over 5 points and over 130% of the estimate (after Parker et al., 2017, which uses Clopper-Pearson intervals). It is also true with fewer than 30 members (the same report), with fewer than 5 groups, and for every estimate of 0% or 100%.' },
  { id: 'long-gaps', live: LIVE,
    plain: 'We leave out unusually long gaps. Some are typing mistakes and some may be real, so a wait could be a little longer than we show.',
    technical: `Six steps have a fixed limit: ${limits}. We cannot tell which gaps over a limit are entry errors and which are real, so leaving them out may bias a median down. \`over_limit\` in phases.csv counts them.` },
  { id: 'changes-in-waits', live: LIVE,
    plain: 'We only say a wait changed if the data can support it.',
    technical: 'No claim that a wait changed is made from two medians alone.' },
  { id: 'backtest', live: LIVE,
    plain: 'We check our letter wait against what happened next, and say how far off it was.',
    technical: 'For each letter batch of 5 or more members, the DQ to letter median is rebuilt from letters sent before it and compared with the batch\'s own median. `backtest.csv` gives the result. It uses today\'s records, not the figures published at the time.' },
  { id: 'versions', live: LIVE,
    plain: 'We record every change to these rules.',
    technical: 'Each deposit names its methods version. Changes are logged on the methodology page.' },
]

// place: 'site' or 'dataset'.
export const liveRules = (place) => {
  if (!(place in METHODS_VERSION)) throw new Error('liveRules: say site or dataset')
  return RULES.filter(r => r.live[place])
}

const day = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// The records loaded in bulk. Refresh metadata.json imported_records, and its
// as_of date, whenever this is republished.
export const importNote = ({ imported_records: r }) =>
  `${r.count} of our ${r.london_total} London records, as of ${day(r.as_of)}, come from the Google form and spreadsheet we used before moving to our current form in May 2026. Erin cleaned them by hand. ` +
  `${r.together} were loaded together on ${day(r.loaded)}. ` +
  'Each has a load date, not the date of the last update, so some may be outdated.'

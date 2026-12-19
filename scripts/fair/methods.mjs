// The statistical rules behind every member figure, written once. `plain` is
// the wording on /data/methodology (npm run build:fair writes it there).
// `technical` is the wording in the Zenodo README.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md
//
// A rule with live: false is agreed but not built yet, so neither place may
// state it. Raise METHODS_VERSION when a rule changes or goes live, and log the
// change in the methodology page's history.

import { PHASES } from '../../api/_lib/phases.js'

export const METHODS_VERSION = '1.0'

const limits = PHASES.filter(p => p.cap).map(p => `${p.label} (${p.cap} days)`).join(', ')

export const RULES = [
  { id: 'evidence', live: true,
    plain: 'Every figure is an official count, a member report or our estimate, and says which.',
    technical: 'Three evidence classes (official counts, member reports, our estimates), kept in separate files in this dataset. Planning estimates on the site can draw on more than one, and say so.' },
  { id: 'members-only', live: true,
    plain: 'Member figures describe our members, not everyone at London.',
    technical: 'The sample is self-selected. We apply no weighting and make no claim about all London cases.' },
  { id: 'median', live: true,
    plain: 'We show the middle wait, the middle half and the number of members.',
    technical: 'Median and quartiles by linear interpolation, with n. This dataset has no means for waits. One chart on the site marks the mean beside the median.' },
  { id: 'margin', live: false,
    plain: 'We show a margin, based on how many letter batches we have.',
    technical: '95% percentile interval from a cluster bootstrap.' },
  { id: 'missing', live: true,
    plain: 'For the interview letter wait, we say who is missing. The download also counts members still waiting at other steps.',
    technical: 'Published beside the statistics: members still waiting (`still_waiting`), members we cannot account for (`unaccounted`) and gaps left out by a length limit (`over_limit`).' },
  { id: 'curve', live: false,
    plain: 'For the letter wait, we show the share who had one by each day.',
    technical: 'One minus the Kaplan-Meier estimate, with worst-case bounds.' },
  { id: 'small-samples', live: true,
    plain: 'We mark wait figures from fewer than 10 members and leave out the middle half. The download leaves out the median too, and flags figures from fewer than 30.',
    technical: 'Our own rule for waits: withhold under 10, flag under 30. The US National Center for Health Statistics suppresses proportions based on fewer than 30 cases (Parker et al., 2017), but sets no threshold for medians or percentiles.' },
  { id: 'percent-margin', live: false,
    plain: "We don't quote a percentage when its margin is 30 points wide or more.",
    technical: 'Suppress at an interval width of 30 points or more, or at 5 to 30 points if the width is over 130% of the estimate (Parker et al., 2017), applied to our bootstrap interval.' },
  { id: 'long-gaps', live: true,
    plain: 'We leave out unusually long gaps. Some are typing mistakes and some may be real, so a wait could be a little longer than we show.',
    technical: `Six steps have a fixed limit: ${limits}. We cannot tell which gaps over a limit are entry errors and which are real, so leaving them out may bias a median down. \`over_limit\` in phases.csv counts them.` },
  { id: 'changes-in-waits', live: true,
    plain: 'We only say a wait changed if the data can support it.',
    technical: 'No claim that a wait changed is made from two medians alone.' },
  { id: 'backtest', live: false,
    plain: 'We check our estimates against what happened.',
    technical: 'The backtest error is published with each estimate.' },
  { id: 'versions', live: true,
    plain: 'We record every change to these rules.',
    technical: 'Each deposit names its methods version. Changes are logged on the methodology page.' },
]

export const liveRules = () => RULES.filter(r => r.live)

const day = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// The records loaded in bulk. Refresh metadata.json imported_records, and its
// as_of date, whenever this is republished.
export const importNote = ({ imported_records: r }) =>
  `${r.count} of our ${r.london_total} London records, as of ${day(r.as_of)}, come from the Google form and spreadsheet we used before moving to our current form in May 2026. Erin cleaned them by hand. ` +
  `${r.together} were loaded together on ${day(r.loaded)}. ` +
  'Each has a load date, not the date of the last update, so some may be outdated.'

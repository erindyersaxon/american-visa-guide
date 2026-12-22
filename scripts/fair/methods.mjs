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
    plain: 'Every figure is an official count, a member report or my estimate, and says which.',
    technical: 'Three evidence classes (official counts, member reports, my estimates), kept in separate files in this dataset. Planning estimates on the site can draw on more than one, and say so.' },
  { id: 'members-only', live: LIVE,
    plain: 'Member figures describe members, not everyone at London.',
    technical: 'The sample is self-selected. I apply no weighting and make no claim about all London cases.' },
  { id: 'median', live: LIVE,
    plain: 'I show the middle wait, the middle half and the number of members.',
    technical: 'Median and quartiles by linear interpolation, with n. This dataset has no means for waits. The site shows no means either.' },
  { id: 'margin', live: LIVE,
    plain: 'I show how far chance could move a wait. I call this the margin.',
    technical: '95% percentile interval from a cluster bootstrap of the published median (5,000 runs, fixed seed). Groups are letter batches, interview dates or members, as `group_type` says. No interval with fewer than 5 groups; marked approximate with fewer than 10. It covers chance only, not who joined, wrong dates or missing updates. The margins are in `phases.csv` and `method_checks.csv`; `dq_quarters.csv` has none yet.' },
  { id: 'missing', live: LIVE,
    plain: 'For the interview letter wait, I say who is missing. The download also counts members still waiting at other steps.',
    technical: 'Published beside the statistics: members still waiting (`still_waiting`), members I cannot account for (`unaccounted`) and gaps left out by a length limit (`over_limit`).' },
  { id: 'drop-wait', live: LIVE,
    plain: 'For the interview letter wait, I also show the middle wait at each letter drop.',
    technical: 'Median days from DQ to letter in each letter batch, with the number of members. Letters go out on set days, so I publish no share of members with a letter by day.' },
  { id: 'small-samples', live: LIVE,
    plain: 'I mark wait figures from fewer than 10 members and leave out the middle half. The download leaves out the median too, and flags figures from fewer than 30.',
    technical: 'My own rule for waits: withhold under 10, flag under 30. The US National Center for Health Statistics suppresses proportions based on fewer than 30 cases (Parker et al., 2017), but sets no threshold for medians or percentiles.' },
  { id: 'long-gaps', live: LIVE,
    plain: 'I leave out unusually long gaps. Some are typing mistakes and some may be real, so a wait could be a little longer than I show.',
    technical: `Six steps have a fixed limit: ${limits}. I cannot tell which gaps over a limit are entry errors and which are real, so leaving them out may bias a median down. \`over_limit\` in phases.csv counts them.` },
  { id: 'changes-in-waits', live: LIVE,
    plain: 'I only say a wait changed if the data can support it.',
    technical: 'No claim that a wait changed is made from two medians alone.' },
  { id: 'backtest', live: LIVE,
    plain: 'I check my letter wait against what happened next, and say how far off it was.',
    technical: 'For each letter batch of 5 or more members, the DQ to letter median is rebuilt from letters sent before it and compared with the batch\'s own median. `backtest.csv` gives the result. It uses today\'s records, not the figures published at the time.' },
  { id: 'versions', live: LIVE,
    plain: 'I record every change to these rules.',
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
  `${r.count} of the ${r.london_total} London records, as of ${day(r.as_of)}, come from the Google form and spreadsheet I used before moving to the current form in May 2026. I cleaned them by hand. ` +
  `${r.together} were loaded together on ${day(r.loaded)}. ` +
  'Each has a load date, not the date of the last update, so some may be outdated.'

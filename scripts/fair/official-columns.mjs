// What each column in data/official-stats means, for the Zenodo data
// dictionary: [type, unit, description]. A column name means the same thing in
// every file unless BY_FILE says otherwise. test/fair.test.js checks that every
// column has an entry and that its type matches the data.

const petitions = (what) => ['integer', 'petitions', what]
const visas = (cls, what) => ['integer', 'visas', `${cls} visas issued at London in the month: ${what}.`]
const people = (what) => ['integer', 'people', `${what}. DHS rounds to the nearest 10.`]
const rank = (what) => ['integer', 'rank', `Rank among states by ${what}, 1 being the most.`]

const COLUMNS = {
  month: ['string', '', 'Calendar month (YYYY-MM).'],
  label: ['string', '', 'Period as shown on the site.'],
  received: petitions('Petitions USCIS received in the period, all I-130 categories.'),
  approved: petitions('Petitions approved in the period.'),
  denied: petitions('Petitions denied in the period.'),
  pending: petitions('Petitions pending at the end of the period.'),
  pending_over_6_months: petitions('Pending petitions that had waited more than 6 months.'),
  avg_processing_months: ['number', 'months', 'Average processing time for petitions decided in the month, all I-130 categories. An average, not a median.'],
  fiscal_year: ['string', '', 'US fiscal year, 1 October to 30 September, named for the year it ends.'],
  ir_median_months: ['number', 'months', 'Median processing time for immediate-relative I-130 petitions decided in the period.'],
  quarter: ['string', '', 'US fiscal quarter, such as FY24Q1 (October to December 2023).'],
  quarter_end: ['string', '', 'Last month of the quarter.'],
  ir_received: petitions('Immediate-relative petitions received in the quarter.'),
  ir_approved: petitions('Immediate-relative petitions approved in the quarter.'),
  ir_denied: petitions('Immediate-relative petitions denied in the quarter.'),
  ir_pending: petitions('Immediate-relative petitions pending at the end of the quarter.'),
  scops_received: petitions('Immediate-relative petitions received by service centers (SCOPS).'),
  fod_received: petitions('Immediate-relative petitions received by field offices (FOD).'),
  scops_pending: petitions('Immediate-relative petitions pending at service centers (SCOPS).'),
  fod_pending: petitions('Immediate-relative petitions pending at field offices (FOD).'),
  IR1: visas('IR1', 'spouses of US citizens married 2 years or more'),
  CR1: visas('CR1', 'spouses of US citizens married less than 2 years'),
  spouse_total: ['integer', 'visas', 'IR1 plus CR1 visas issued at London in the month.'],
  IR2: visas('IR2', 'unmarried children under 21 of US citizens'),
  CR2: visas('CR2', 'children under 21 of US citizens, conditional status'),
  IR5: visas('IR5', 'parents of US citizens'),
  F1: visas('F1', 'unmarried adult sons and daughters of US citizens'),
  F2A: visas('F2A', 'spouses and children of permanent residents'),
  F2B: visas('F2B', 'unmarried adult sons and daughters of permanent residents'),
  F3: visas('F3', 'married sons and daughters of US citizens'),
  F4: visas('F4', 'brothers and sisters of US citizens'),
  worldwide_IR1_CR1: ['integer', 'visas', 'IR1 plus CR1 visas issued at all posts in the month.'],
  post: ['string', '', 'Embassy or consulate that issued the visas.'],
  visa_class: ['string', '', 'Immigrant visa class, as the State Department codes it.'],
  issued: ['integer', 'visas', 'Visas issued in the class at the post in the month.'],
  stage: ['string', '', 'NVC task: case creation, document review or Public Inquiry Form replies.'],
  as_of: ['date', '', 'Date NVC gave for the reading (ISO 8601).'],
  working_on: ['date', '', 'Date of the cases, documents or inquiries NVC was working on.'],
  days_behind: ['integer', 'days', 'Days from working_on to as_of.'],
  state: ['string', '', 'US state or territory of residence.'],
  new_green_cards: people('New green card holders living in the state'),
  new_green_cards_rank: rank('new green card holders'),
  already_in_us: people('New green card holders who were already in the US (adjustment of status)'),
  new_arrivals: people('New green card holders who arrived from abroad on an immigrant visa'),
  naturalized: people('People who became US citizens'),
  naturalized_rank: rank('new citizens'),
  uk_born_new_green_cards: people('New green card holders born in the United Kingdom'),
  uk_born_naturalized: people('New US citizens born in the United Kingdom'),
  broad_class: ['string', '', 'Broad class of admission, as DHS names it.'],
  uk_born: people('New green card holders in the class born in the United Kingdom, fiscal year 2024'),
  all: people('New green card holders in the class born in any country, fiscal year 2024'),
  all_new_green_cards: people('New green card holders born in any country'),
  all_naturalized: people('New US citizens born in any country'),
  all_naturalization_applications_filed: ['integer', 'applications', 'Naturalization applications filed. DHS rounds to the nearest 10.'],
  all_naturalization_applications_denied: ['integer', 'applications', 'Naturalization applications denied. DHS rounds to the nearest 10.'],
  london_immigrant_visas_issued_all_classes: ['integer', 'visas', 'Immigrant visas of every class issued at London in the fiscal year.'],
  uk_born_immediate_relative_visas_worldwide: ['integer', 'visas', 'Immediate-relative visas issued at any post to people born in the United Kingdom.'],
  id: ['string', '', 'Machine key for the measure.'],
  measure: ['string', '', 'What the figure measures, and over which cases.'],
  months: ['number', 'months', 'Value of the measure.'],
  period: ['string', '', 'Period the figure covers, or the date we read it.'],
  source: ['string', '', 'Report or page the figure was read from.'],
  form: ['string', '', 'USCIS form number.'],
  completions: petitions('Approvals plus denials in the quarter.'),
  median_months: ['number', 'months', 'Median processing time for forms decided in the quarter.'],
}

const routeCount = (what) => ['integer', 'people', `${what}. DHS rounds to the nearest 10 from fiscal year 2023.`]

const BY_FILE = {
  'ohss_route_uk_born.csv': {
    uk_born_new_arrivals: routeCount('Immediate relatives of US citizens born in the United Kingdom who entered the US on an immigrant visa'),
    uk_born_adjustments: routeCount('Immediate relatives of US citizens born in the United Kingdom who were already in the US (adjustment of status)'),
    all_new_arrivals: routeCount('Immediate relatives of US citizens born in any country who entered the US on an immigrant visa'),
    all_adjustments: routeCount('Immediate relatives of US citizens born in any country who were already in the US (adjustment of status)'),
  },
  'ohss_route_by_relationship.csv': {
    relationship: ['string', '', 'spouses, children or parents of US citizens, or family_preference (F1 to F4). Spouses include people who entered on a K-1 fiancé(e) visa and then adjusted.'],
    new_arrivals: routeCount('New green card holders who entered the US on an immigrant visa'),
    adjustments: routeCount('New green card holders who were already in the US (adjustment of status)'),
  },
  'uscis_quarterly_forms_extract.csv': {
    label: ['string', '', 'Name of the form.'],
    received: ['integer', 'forms', 'Forms USCIS received in the quarter.'],
    approved: ['integer', 'forms', 'Forms approved in the quarter. Blank where USCIS withholds or does not give it.'],
    denied: ['integer', 'forms', 'Forms denied in the quarter. Blank where USCIS withholds or does not give it.'],
    pending: ['integer', 'forms', 'Forms pending at the end of the quarter.'],
    completions: ['integer', 'forms', 'Forms USCIS completed in the quarter, as it reports them.'],
  },
}

export const officialColumn = (file, name) => BY_FILE[file]?.[name] || COLUMNS[name]

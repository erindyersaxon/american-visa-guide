// Problems the page checks found that are already on the site. Listing one here
// stops it failing the run; anything not listed still fails.
//
// Each entry covers one problem on one page:
//   page    the address
//   width   'phone' or 'desktop'; leave it out if it happens at both
//   check   the check's name, or 'axe:<rule>' for an accessibility rule
//   where   text that must appear in the finding ("<path to the element>: <detail>")
//   reason  what is wrong
// Keep `where` narrow, so a second problem of the same kind still fails.
// When a run says an entry was not found, check it is fixed and delete it.

// Cards on /tools whose hidden label ("Master workbook: View workbook") replaces the
// text on the card. One line each, so a new card with the same fault fails.
const TOOL_CARDS = [
  '/tools/master-checklist',
  '/tools/workbook',
  '/tools/checklist-i130',
  '/tools/relationship-evidence',
  '/tools/relationship-evidence/example',
  '/tools/case-data-reader',
  '/guide/delayed-i130',
  '/tools/checklist-nvc',
  '/tools/i864-household',
  '/tools/worksheet-i864',
  '/tools/worksheet-ds260',
  '/tools/checklist-medical',
  '/tools/checklist-binder',
  '/tools/checklist-interview',
  '/tools/interview-day-sheet',
  '/public-charge/statement',
  '/public-charge/template#template',
  '/guide/interview/questions#questions',
  '/tools/interview-dates',
  '/tools/interview-emails',
  '/tools/green-sheet',
  '/tools/history-worksheet',
];

// A label drawn past the edge of its chart, into the space beside it. All are still
// readable today; they would be cut off, or run into other text, in a tighter layout.
const pastEdge = (page, width, draw, label, reason) => ({ page, width, check: 'clipped-label', where: `[data-draw="${draw}"]: "${label}`, reason });

export const KNOWN_ISSUES = [
  pastEdge('/data/dashboard', 'phone', 'steps', '0 d"', 'The first axis label is centered on the left edge of the chart, so half of it sits outside.'),
  pastEdge('/data/wait-times', 'phone', 'steps', '0 d"', 'Same chart as on the dashboard: half of the first axis label sits outside the left edge.'),
  pastEdge('/data/dashboard', undefined, 'passport', '0 d"', 'Half of the first axis label sits outside the left edge.'),
  pastEdge('/data/dashboard', undefined, 'dq-wait-bars', '180"', 'The last axis label is centered near the right edge. Shows only when the longest wait puts a tick there.'),
  pastEdge('/data/dashboard', undefined, 'london', 'median ', 'The label for the median line is wider than the margin kept for it on the right.'),
  pastEdge('/data/dashboard', undefined, 'coverage', "Oct '26\"", 'The last month label is centered near the right edge.'),
  pastEdge('/data/dashboard', 'phone', 'office', 'FY26 Q4"', 'The last quarter label is centered near the right edge.'),
  pastEdge('/data/dashboard', 'phone', 'world', "Feb '26\"", 'The last month label is centered near the right edge.'),
  pastEdge('/data/dashboard', 'phone', 'waits', "Jan '27\"", 'The last month label is centered near the right edge.'),
  { page: '/news', width: 'desktop', check: 'clipped-text', where: 'aside.news-rail > ol > li > a > span: ',
    reason: 'The "News by date" list cuts long headlines to two lines on purpose. The full headline is in the main list.' },
  { page: '/news', width: 'phone', check: 'axe:label-content-name-mismatch', where: ' data-month="',
    reason: 'The month links show "Dec" but are named "December 2026", so a voice command using the visible word may not match.' },
  ...TOOL_CARDS.map((href) => ({ page: '/tools', check: 'axe:label-content-name-mismatch', where: `<a href="${href}" class="tool-card-link"`,
    reason: 'The hidden label leaves out the description shown on the card, so screen readers never read it and voice commands using it may fail.' })),
];

export const matches = (issue, page, width, finding) => issue.page === page && (!issue.width || issue.width === width)
  && issue.check === finding.check && `${finding.where}: ${finding.detail}`.includes(issue.where);

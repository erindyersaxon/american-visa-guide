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

export const KNOWN_ISSUES = [
  { page: '/news', width: 'desktop', check: 'clipped-text', where: 'aside.news-rail > ol > li > a > span: ',
    reason: 'The "News by date" list cuts long headlines to two lines on purpose. The full headline is in the main list. Permanent: Erin kept it, 23 December 2026.' },
  { page: '/news/2026-11', width: 'desktop', check: 'clipped-text', where: 'aside.news-rail > ol > li > a > span: ',
    reason: 'The "News by date" list cuts long headlines to two lines on purpose. The full headline is in the main list. Permanent: Erin kept it, 23 December 2026.' },
];

export const matches = (issue, page, width, finding) => issue.page === page && (!issue.width || issue.width === width)
  && issue.check === finding.check && `${finding.where}: ${finding.detail}`.includes(issue.where);

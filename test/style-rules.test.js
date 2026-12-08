const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Rules from docs/style-guide.md that hold on every page (SITE_CONSISTENCY_TASKS.md, T2).
// Each rule lists the pages that break it today. A listed page fails the
// test once it is fixed, so take it off the list: the lists only shrink.
// Rules tested elsewhere: the right rail (section-nav.test.js), one live
// notice mount on the right pages (style-decisions.test.js, D3), dates under
// the h1 and source badges (page-dates.test.js).

const PUB = path.join(__dirname, '..', 'public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});
const PAGES = walk(PUB).map((f) => {
  const html = fs.readFileSync(f, 'utf8');
  const m = html.match(/<main\b[\s\S]*?<\/main>/);
  return { rel: path.relative(PUB, f).split(path.sep).join('/'), html, main: m ? m[0] : '' };
});

// Pages that are not content: nothing to review.
const NOT_CONTENT = ['404.html', 'search.html'];

// (a) Every content page says when it was last checked against its sources
// (HKS H6). Left to do: T14.
const NO_REVIEW_DATE_YET = [
  'about.html', 'about/corrections.html', 'about/editorial-policy.html', 'about/funding.html', 'glossary.html', 'index.html',
  'life.html', 'news.html', 'privacy.html', 'tools.html', 'data.html',
  'data/escalations.html', 'data/family-visas.html', 'data/how-long.html', 'data/i130-us.html',
  'data/interview-letters.html', 'data/interviews.html', 'data/methodology.html', 'data/tracker-vs-uscis.html',
  'data/uk-born.html', 'data/wait-times.html',
  'interview/221g/green-sheet.html', 'interview/221g/history-worksheet.html', 'interview/dates.html',
  'interview/day-sheet.html', 'interview/questions.html', 'interview/templates.html',
  'naturalization/english-test.html',
  'public-charge.html', 'public-charge/children-and-parents.html', 'public-charge/evidence.html',
  'public-charge/questions.html', 'public-charge/refused.html', 'public-charge/sources.html',
  'public-charge/sponsors.html', 'public-charge/statement.html', 'public-charge/template.html',
  'tools/case-data-reader.html', 'tools/checklist-binder.html', 'tools/checklist-i130.html',
  'tools/checklist-interview.html', 'tools/checklist-medical.html', 'tools/checklist-nvc.html',
  'tools/i864-household.html', 'tools/master-checklist.html', 'tools/relationship-evidence.html',
  'tools/relationship-evidence/adopted-child-example.html', 'tools/relationship-evidence/example.html',
  'tools/relationship-evidence/married-son-daughter-example.html',
  'tools/relationship-evidence/parent-child-example.html', 'tools/relationship-evidence/parent-example.html',
  'tools/relationship-evidence/permanent-resident-spouse-example.html',
  'tools/relationship-evidence/sibling-example.html', 'tools/relationship-evidence/stepchild-example.html',
  'tools/relationship-evidence/unmarried-son-daughter-example.html',
  'tools/workbook.html', 'tools/worksheet-ds260.html', 'tools/worksheet-i864.html',
];

// (b) No heading skips a level (HKS H5; W3C WAI headings tutorial). Left to do: T16.
const HEADING_SKIPS_YET = [
  'public-charge/sponsors.html', 'tools/checklist-binder.html', 'tools/checklist-i130.html',
  'tools/checklist-interview.html', 'tools/checklist-medical.html', 'tools/checklist-nvc.html',
  'tools/master-checklist.html',
];

// (e) No closed accordions or "Expand all" outside tools (HKS accordion rule). Left to do: T8.
const ACCORDIONS_YET = ['life.html'];

const content = PAGES.filter((p) => !NOT_CONTENT.includes(p.rel));

function firstSkip(main) {
  const levels = [...main.replace(/<script[\s\S]*?<\/script>|<template[\s\S]*?<\/template>/g, '')
    .matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) return `h${levels[i - 1]} to h${levels[i]}`;
  }
  return null;
}

function holdsRule(name, pages, breaks, allowlist) {
  test(name, () => {
    for (const p of pages) {
      const why = breaks(p);
      if (allowlist.includes(p.rel)) {
        assert.ok(why, `${p.rel} now follows the rule: take it off the list in test/style-rules.test.js`);
      } else {
        assert.ok(!why, `${p.rel}: ${why}`);
      }
    }
    for (const rel of allowlist) assert.ok(pages.some((p) => p.rel === rel), `${rel} is listed but does not exist`);
  });
}

holdsRule('(a) every content page shows "Last reviewed"', content,
  (p) => (/Last reviewed <time datetime=/.test(p.main) ? null : 'no "Last reviewed" date'),
  NO_REVIEW_DATE_YET);

holdsRule('(b) no heading skips a level', content,
  (p) => firstSkip(p.main), HEADING_SKIPS_YET);

holdsRule('(e) no closed accordions or Expand all outside tools',
  PAGES.filter((p) => !p.rel.startsWith('tools/')),
  (p) => (/sub-acc-trigger/.test(p.html) ? 'sub-acc-trigger' : />\s*Expand all\s*</.test(p.html) ? '"Expand all" button' : null),
  ACCORDIONS_YET);

test('every page has one <main> with one h1', () => {
  for (const p of PAGES) {
    assert.ok(p.main, `${p.rel}: no <main>`);
    assert.equal((p.main.match(/<h1\b/g) || []).length, 1, `${p.rel}: h1 count`);
  }
});

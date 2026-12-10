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
// (H6). T14 cleared the list.
const NO_REVIEW_DATE_YET = [];

// (b) No heading skips a level (H5; W3C WAI headings tutorial). T16 cleared the list.
const HEADING_SKIPS_YET = [];

// (e) No closed accordions or "Expand all" outside tools (page length rule). Left to do: T8.
const ACCORDIONS_YET = []; // /life opened its accordions on 10 December 2026 (T8)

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

// (f) A fold holds only what the style guide lets you fold: sources, page
// history, templates, worked examples, a chart's figures as a table, and a
// method note. A rule the reader must see stays open. T10 opened the rest.
const FOLD_KINDS = [
  ['sources', (a) => /class="sources"/.test(a)],
  ['page history', (a, s) => /id="(?:page|overview)-history"/.test(a) || /^What changed/.test(s)],
  ['source list', (a, s) => /^Published authorities/.test(s)],
  ['template', (a) => /id="template-[a-z]+"/.test(a)],
  ['worked example', (a) => /id="(?:london-account|timeline)"/.test(a)],
  ['figures as a table', (a, s) => /class="od-details"/.test(a) || /^Show /.test(s)],
  ['method note', (a, s) => s === 'How we calculated these figures'],
];
test('(f) folds outside tools are sources, history, templates, examples, tables or method notes', () => {
  const bad = [];
  for (const p of PAGES.filter((q) => !q.rel.startsWith('tools/'))) {
    const html = p.html.replace(/<script[\s\S]*?<\/script>|<template[\s\S]*?<\/template>/g, '');
    for (const m of html.matchAll(/<details\b([^>]*)>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>/g)) {
      const summary = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (!FOLD_KINDS.some(([, ok]) => ok(m[1], summary))) bad.push(`${p.rel}: "${summary}"`);
    }
  }
  assert.deepEqual(bad, []);
});

// (g) A bold label on its own line that introduces a list is a heading:
// make it an H2 to H4 with an id (style guide, Bold; H4). T19 converted 25.
// The two left are group labels inside the folded source list on
// /public-charge/sources, where a heading would point the rail into a closed fold.
const BOLD_LABEL_LISTS_ALLOWED = [
  'public-charge/sources.html: Not published. Weigh claims that rest on these with care.',
  'public-charge/sources.html: Practitioner analysis of the cable.',
];
test('(g) no bold label on its own line introduces a list', () => {
  const found = [];
  for (const p of content) {
    for (const m of p.main.matchAll(/<p\b[^>]*>\s*<(strong|b)>([^<]+)<\/\1>\s*<\/p>\s*<(?:ul|ol)\b/g)) {
      found.push(`${p.rel}: ${m[2].trim()}`);
    }
  }
  assert.deepEqual(found, BOLD_LABEL_LISTS_ALLOWED);
});

// (h) Copy rules (style guide; H8, H10, H11, H13): paragraphs of 60 words at most,
// links instead of "below" or "above", no "This page covers" openers, "Please"
// or "Note:" once per page at most, and one bold first sentence per section at
// most. Templates, block quotes and history lines are left out. T20 works
// through the list in nine batches; batch 1 cleared the delay pages.
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&[a-z]+;|&#\d+;/g, ' ').replace(/\s+/g, ' ').trim();
const POINTER = /\b(see|listed|shown|set out|described|explained|reproduced|the (table|list|section|form|steps?|checklist|tool|calculator|box|links?|button|chart|questions?|details|markers|stages))\s+(below|above)\b|\b(below|above)\b[,.:;)]|\b(below|above)\s+(to|for|shows?|lists?|and|reflect|follow|reproduces|apply)\b|^(below|above) is\b/i;
const SELF_REF = /\bthis (page|guide|section|tool|checklist|article) (covers|explains|shows|lists|walks|sets out|gives|is about|describes)\b/i;
function copyBreak(p) {
  const main = p.main.replace(/<script[\s\S]*?<\/script>|<template[\s\S]*?<\/template>|<style[\s\S]*?<\/style>/g, '')
    .replace(/<div class="template-block"[\s\S]*?<\/div>|<blockquote\b[\s\S]*?<\/blockquote>/g, '');
  for (const m of main.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/g)) {
    if (/id="page-history"/.test(m[1])) continue;
    const t = plain(m[2]);
    const n = t.split(' ').length;
    if (n > 60) return `paragraph of ${n} words: "${t.slice(0, 60)}…"`;
  }
  const sentences = plain(main.replace(/id="page-history"[\s\S]*?<\/p>/, '>')).split(/(?<=[.!?])\s+/);
  const dir = sentences.find((s) => POINTER.test(s));
  if (dir) return `points "below" or "above": "${dir.slice(0, 80)}"`;
  const self = sentences.find((s) => SELF_REF.test(s));
  if (self) return `self-referential opener: "${self.slice(0, 80)}"`;
  const please = (plain(main).match(/\bplease\b|\bnote:/gi) || []).length;
  if (please > 1) return `"Please" or "Note:" ${please} times`;
  for (const sec of main.split(/<h[1-4]\b/)) {
    const bold = [...sec.matchAll(/<p\b[^>]*>\s*<(strong|b)>([^<]*)<\/\1>(?!\s*<\/p>)/g)].filter((m) => !/:\s*$/.test(m[2]));
    if (bold.length > 1) return `${bold.length} bold first sentences in one section: ${bold.map((m) => m[2]).join(' / ')}`;
  }
  return null;
}
const COPY_PASS_YET = [
  'about/editorial-policy.html',
  'data/dashboard.html',
  'data/escalations.html',
  'data/family-visas.html',
  'data/how-long.html',
  'data/i130-us.html',
  'data/interview-letters.html',
  'data/methodology.html',
  'data/tracker-vs-uscis.html',
  'data/uk-born.html',
  'data/wait-times.html',
  'guide.html',
  'guide/after-interview.html',
  'guide/before-you-leave.html',
  'guide/domicile.html',
  'guide/i130.html',
  'guide/i130/evidence.html',
  'guide/i130/filing.html',
  'guide/i130/mistakes-and-denials.html',
  'guide/i130/petitioner-interview.html',
  'guide/i130/rfe.html',
  'guide/i130/while-you-wait.html',
  'guide/interview-letter.html',
  'guide/interview/on-the-day.html',
  'guide/interview/prepare.html',
  'guide/interview/questions.html',
  'guide/medical.html',
  'guide/nvc.html',
  'guide/nvc/documents.html',
  'guide/nvc/dq.html',
  'guide/nvc/financial.html',
  'guide/us-entry.html',
  'guide/waiting.html',
  'life/citizenship.html',
  'life/first-30-days.html',
  'life/first-year.html',
  'life/keeping-your-green-card.html',
  'life/tax.html',
  'life/visiting-the-uk.html',
  'naturalization.html',
  'naturalization/after-citizenship.html',
  'naturalization/checklist.html',
  'naturalization/delays-and-denials.html',
  'naturalization/eligibility.html',
  'naturalization/english-test.html',
  'naturalization/file-n400.html',
  'naturalization/good-moral-character.html',
  'naturalization/interview.html',
  'naturalization/oath.html',
  'naturalization/paths.html',
  'naturalization/test.html',
  'naturalization/when-can-i-apply.html',
  'privacy.html',
  'public-charge.html',
  'public-charge/children-and-parents.html',
  'public-charge/evidence.html',
  'public-charge/questions.html',
  'public-charge/refused.html',
  'public-charge/sources.html',
  'public-charge/sponsors.html',
  'public-charge/statement.html',
  'public-charge/template.html',
  'tools/case-data-reader.html',
  'tools/checklist-binder.html',
  'tools/checklist-i130.html',
  'tools/checklist-interview.html',
  'tools/checklist-medical.html',
  'tools/checklist-nvc.html',
  'tools/green-sheet.html',
  'tools/history-worksheet.html',
  'tools/i864-household.html',
  'tools/interview-emails.html',
  'tools/relationship-evidence.html',
  'tools/relationship-evidence/adopted-child-example.html',
  'tools/relationship-evidence/married-son-daughter-example.html',
  'tools/relationship-evidence/parent-child-example.html',
  'tools/relationship-evidence/permanent-resident-spouse-example.html',
  'tools/relationship-evidence/sibling-example.html',
  'tools/relationship-evidence/stepchild-example.html',
  'tools/relationship-evidence/unmarried-son-daughter-example.html',
  'tools/worksheet-i864.html',
];

holdsRule('(h) copy rules: paragraph length, pointers, openers, Please, bold', content,
  copyBreak, COPY_PASS_YET);

test('every page has one <main> with one h1', () => {
  for (const p of PAGES) {
    assert.ok(p.main, `${p.rel}: no <main>`);
    assert.equal((p.main.match(/<h1\b/g) || []).length, 1, `${p.rel}: h1 count`);
  }
});

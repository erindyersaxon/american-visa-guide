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
  ['page history', (a, s) => /class="page-history/.test(a) && s === 'Page history'],
  ['source list', (a, s) => /^Published authorities/.test(s)],
  ['template', (a) => /id="template-[a-z]+"/.test(a)],
  ['worked example', (a) => /id="(?:london-account|timeline)"/.test(a)],
  ['figures as a table', (a, s) => /class="od-details"/.test(a) || /^Show /.test(s)],
  // Written by scripts/fill-contents.mjs; section-nav.js folds a list of more than 8
  ['contents box', (a, s) => /^On this page \(\d+\)$/.test(s)],
  ['method note', (a, s) => s === 'How I calculated these figures'],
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
// The one left is a group label inside the folded source list on
// /public-charge/sources, where a heading would point the rail into a closed fold.
const BOLD_LABEL_LISTS_ALLOWED = [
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
// most; a callout box counts as its own section. A bold label ending in a colon
// or a question mark (a Q&A) is a label, not a sentence. Templates, block
// quotes, quoted emails (.email-mock), email templates (pre[data-template]),
// template folds, history lines and history folds are left out. T20 brought
// every page into line in nine batches, so the rule now holds on every page.
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&[a-z]+;|&#\d+;/g, ' ').replace(/\s+/g, ' ').trim();
const POINTER = /\b(see|listed|shown|set out|described|explained|reproduced|the (table|list|section|form|steps?|checklist|tool|calculator|box|links?|button|chart|questions?|details|markers|stages))\s+(below|above)\b|\b(below|above)\b[,.:;)]|\b(below|above)\s+(to|for|shows?|lists?|and|reflect|follow|reproduces|apply)\b|^(below|above) is\b/i;
const SELF_REF = /\bthis (page|guide|section|tool|checklist|article) (covers|explains|shows|lists|walks|sets out|gives|is about|describes)\b/i;
function copyBreak(p) {
  const main = p.main.replace(/<script[\s\S]*?<\/script>|<template[\s\S]*?<\/template>|<style[\s\S]*?<\/style>/g, '')
    .replace(/<div class="template-block"[\s\S]*?<\/div>|<blockquote\b[\s\S]*?<\/blockquote>|<div class="email-mock"[\s\S]*?<\/p>\s*<\/div>|<pre\b[^>]*data-template[\s\S]*?<\/pre>/g, '')
    .replace(/<details\b[^>]*(?:class="page-history|id="template-[a-z]+")[\s\S]*?<\/details>/g, '')
    // A shared-fact mark holds a figure inside a word such as "($675", so it adds no space.
    .replace(/<(span|time) data-(?:fact(?:-review)?|member)="[^"]*"[^>]*>([^<]*)<\/\1>/g, '$2');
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
  for (const sec of main.split(/<h[1-4]\b|class="callout\b/)) {
    const bold = [...sec.matchAll(/<p\b[^>]*>\s*<(strong|b)>([^<]*)<\/\1>(?!\s*<\/p>)/g)].filter((m) => !/[:?]\s*$/.test(m[2]));
    if (bold.length > 1) return `${bold.length} bold first sentences in one section: ${bold.map((m) => m[2]).join(' / ')}`;
  }
  return null;
}
holdsRule('(h) copy rules: paragraph length, pointers, openers, Please, bold', content,
  copyBreak, []);

// (i) On a phone, stage.css shows a table row as a block with each cell under
// its column name, so the table never scrolls sideways. Every body cell needs
// a data-label, except a row's first cell when it is the row's title. Fee
// tables, wrap-table (short tables that fit a phone) and the hub table keep
// their own layouts. Added 11 December 2026.
function unlabelledCell(p) {
  if (!/stage\.css/.test(p.html)) return null;
  for (const t of p.main.match(/<table\b[\s\S]*?<\/table>/g) || []) {
    if (/^<table[^>]*\b(?:fee-table|wrap-table|hub-toc-table)\b/.test(t)) continue;
    const body = (t.match(/<tbody\b[\s\S]*?<\/tbody>/) || [''])[0];
    for (const row of body.match(/<tr\b[\s\S]*?<\/tr>/g) || []) {
      const cells = [...row.matchAll(/<(td|th)\b([^>]*)>/g)];
      const bad = cells.slice(1).find((c) => c[1] === 'td' && !/data-label="[^"]+"/.test(c[2]));
      if (bad) return `a table cell without data-label: ${row.replace(/\s+/g, ' ').slice(0, 80)}`;
    }
  }
  return null;
}
holdsRule('(i) tables on stage pages stack on a phone: every cell has a data-label', content,
  unlabelledCell, []);
test('(i) fee tables have two columns, because they do not stack on a phone', () => {
  for (const p of content) {
    for (const t of p.main.match(/<table[^>]*\bfee-table\b[\s\S]*?<\/thead>/g) || []) {
      assert.equal((t.match(/<th\b/g) || []).length, 2, p.url || p.file || t.slice(0, 120));
    }
  }
});
test('(i) the N-400 calculator labels its table cells', () => {
  const js = fs.readFileSync(path.join(PUB, 'js', 'n400-calculator.js'), 'utf8');
  assert.match(js, /data-label="What it is for"/);
  assert.match(js, /data-label="Fee"/);
});
test('(i) stage.css stacks tables on a phone instead of a scroll box', () => {
  const css = fs.readFileSync(path.join(PUB, 'css', 'stage.css'), 'utf8');
  assert.doesNotMatch(css, /table \{\s*display: block;\s*overflow-x: auto;/);
  assert.match(css, /td\[data-label\]::before \{\s*content: attr\(data-label\)/);
});
// Data pages opt in with stack-table: the open tables stack on a phone and
// every cell after the row title carries a data-label. Folded tables stay
// tables. The two JS-built tables label their cells in script. Added 11
// December 2026.
test('(i) open data tables stack on a phone', () => {
  const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
  assert.match(read('css/data-section.css'), /\.stack-table td\[data-label\]::before \{\s*content: attr\(data-label\)/);
  const open = {
    'data/i130-us.html': ['od-k-table', 'od-rc-table', 'od-n400-table'],
    'data/uk-born.html': ['od-class-table', 'od-state-table'],
  };
  for (const [f, ids] of Object.entries(open)) {
    const html = read(f);
    for (const id of ids) {
      const t = (html.match(new RegExp(`<table[^>]*id="${id}"[\\s\\S]*?</table>`)) || [''])[0];
      assert.match(t, /class="[^"]*\bstack-table\b/, `${f} #${id}: no stack-table`);
      for (const row of t.match(/<tbody\b[\s\S]*?<\/tbody>/)[0].match(/<tr\b[\s\S]*?<\/tr>/g)) {
        for (const c of [...row.matchAll(/<td\b([^>]*)>/g)]) assert.match(c[1], /data-label="[^"]+"/, `${f} #${id}: ${row.slice(0, 80)}`);
      }
    }
  }
  assert.match(read('data/methodology.html'), /<table class="stack-table">/);
  const tracker = read('data/tracker-vs-uscis.html');
  assert.match(tracker, /id="table-quarters" class="stack-table/);
  assert.match(tracker, /cell\.dataset\.label = labels\[i\]/);
  assert.match(read('tools/relationship-evidence.html'), /'data-label': \['Month'/);
  assert.match(read('css/relationship-evidence.css'), /\.calls td::before \{ content: attr\(data-label\)/);
});

test('every page has one <main> with one h1', () => {
  for (const p of PAGES) {
    assert.ok(p.main, `${p.rel}: no <main>`);
    assert.equal((p.main.match(/<h1\b/g) || []).length, 1, `${p.rel}: h1 count`);
  }
});

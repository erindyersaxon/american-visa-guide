const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('public/data/how-long.html');
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&ndash;/g, '–').replace(/&rsquo;/g, '’')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/’/g, "'");
const [head, ...rows] = read('data/timeline-lines.csv').trim().split('\n').map((l) => l.split(','));
const last = Object.fromEntries(head.map((h, i) => [h, rows.at(-1)[i]]));

test('the log has the agreed columns', () => {
  assert.deepEqual(head, ['checked_on', 'i130_front_pd', 'nvc_review_days', 'london_last_dq',
    'london_last_letter', 'range_low', 'range_high']);
});

test('the page matches the newest row of the log', () => {
  const t = text(html);
  assert.match(html, new RegExp(`<time datetime="${last.checked_on}">`));
  assert.ok(t.includes(`plan for about ${last.range_low} to ${last.range_high} months`));
  assert.ok(t.includes(`about ${last.nvc_review_days} days behind`));
});

test('the phases add up to the total', () => {
  const section = html.slice(html.indexOf('id="phases"'), html.indexOf('id="delays"'));
  const trs = section.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).match(/\d+(\.\d+)?/g).map(Number)));
  assert.equal(trs.length, 4);
  const total = trs.pop();
  total.forEach((want, col) => want.forEach((n, i) =>
    assert.equal(Math.round(trs.reduce((sum, r) => sum + (r[col][i] ?? r[col][0]), 0)), n,
      `column ${col}, value ${i}`)));
});

test('every table header says what it heads', () => {
  for (const th of html.match(/<th\b[^>]*>/g)) assert.match(th, /scope="(col|row)"/, th);
});

test('Track My Visa is always a link', () => {
  const outside = html.replace(/<a\b[\s\S]*?<\/a>/g, '').replace(/<head>[\s\S]*?<\/head>/, '');
  assert.doesNotMatch(outside, /Track My Visa/);
  assert.match(html, /href="https:\/\/trackmyvisa\.com/);
});

test('the page labels its estimates and says when to distrust them', () => {
  const t = text(html);
  for (const s of ['our planning estimate, not a measurement', 'nobody can give you a date',
    'This is our weakest estimate', 'moved again to January 2027',
    'assumes that pace recovers', 'more than six weeks old']) assert.ok(t.includes(s), s);
});

test('every page loads the same build of the sidebar', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : p.endsWith('.html') ? [p] : [];
  });
  const builds = new Set(walk(path.join(ROOT, 'public')).flatMap((f) =>
    [...fs.readFileSync(f, 'utf8').matchAll(/section-nav\.js(?:\?v=([0-9a-z]+))?"/g)].map((m) => m[1] || `none: ${f}`)));
  assert.equal(builds.size, 1, [...builds].join(', '));
});

test('newcomers can find the page', () => {
  for (const p of ['guide.html', 'index.html', 'data/wait-times.html', 'guide/i130.html'])
    assert.match(read(`public/${p}`), /href="\/data\/how-long"/, p);
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/www\.americanvisaguide\.com\/data\/how-long<\/loc>/);
  const { redirects } = JSON.parse(read('vercel.json'));
  for (const source of ['/guide/how-long.html', '/guide/how-long', '/data/how-long.html'])
    assert.deepEqual(redirects.find((r) => r.source === source),
      { source, destination: '/data/how-long', permanent: true }, source);
});

// The Guide Hub links here for timings and carries none of its own: one
// wording per figure, kept on / and /data/how-long (GUIDE_HUB_REVIEW.md, G1).
test('the hub links here and repeats no wait figures', () => {
  const hub = read('public/guide.html');
  const main = hub.slice(hub.indexOf('<main'), hub.indexOf('</main>'));
  assert.match(main, /href="\/data\/how-long"/);
  assert.doesNotMatch(main, /Typical wait|days behind|\d+-day average/);
});

// stage.css turns every row of a plain table into its own table at 600px and
// below, so columns stop lining up. These tables opt out.
test('tables keep their columns aligned on a phone', () => {
  for (const t of html.match(/<table\b[^>]*>/g)) assert.match(t, /\bwrap-table\b/, t);
  const css = read('public/css/stage.css');
  for (const rule of [/table\.wrap-table \{[^}]*display: table;[^}]*white-space: normal/,
    /table\.wrap-table thead \{[^}]*table-header-group/, /table\.wrap-table tbody \{[^}]*table-row-group/,
    /table\.wrap-table tr \{[^}]*table-row/]) assert.match(css, rule);
});

// Monthly-review guards: each of these once let a half-finished update through.
const cells = (() => {
  const section = html.slice(html.indexOf('id="phases"'), html.indexOf('id="delays"'));
  return section.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).trim()));
})();
const nums = (s) => s.match(/\d+(\.\d+)?/g).map(Number);
// Day, full month, year: 14 July 2026.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

test('the total row matches the range in the log', () => {
  assert.deepEqual(nums(cells[3][1]), [Number(last.range_low), Number(last.range_high)]);
});

test('in every row, added is plan minus before', () => {
  for (const [before, plan, added] of cells) {
    const [b] = nums(before);
    assert.deepEqual(nums(added), nums(plan).map((n) => n - b), `${before} | ${plan} | ${added}`);
  }
});

test('the dates in the log are the dates on the page', () => {
  const t = text(html);
  for (const k of ['i130_front_pd', 'london_last_dq', 'london_last_letter'])
    assert.ok(t.includes(longDate(last[k])), `${k}: ${longDate(last[k])}`);
});

test('the review date readers see is the machine-readable one', () => {
  const [, iso, shown] = html.match(/<time datetime="([^"]+)">([^<]+)<\/time>/);
  assert.equal(shown, longDate(iso));
});

test('the method section uses the ranges in the table', () => {
  const t = text(html);
  ['I-130', 'NVC', 'London'].forEach((name, i) =>
    assert.ok(t.includes(`${name}, ${cells[i][1]}`), `${name}, ${cells[i][1]}`));
  assert.ok(t.includes(`Our ${cells[0][1]} assumes`));
});

test('the wording does not contradict the numbers', () => {
  const t = text(html);
  assert.doesNotMatch(t, /don't combine the best case/); // the low total adds every low figure
  assert.doesNotMatch(t, /At half speed/);               // half of what?
  assert.ok(t.includes('it needs every phase to go at its faster figure'));
  assert.ok(t.includes('28 months of workload at that pace'));
  assert.doesNotMatch(t, /filings ahead/);
  // Erin approved this sentence on 2026-12-19 and asked for it back after #462 removed it.
  assert.ok(t.includes('If USCIS stays at that slower rate, plan for about 28 months for the I-130, and up to about 42 months in total.'));
  assert.ok(t.includes('NVC, then London. No one can estimate London until letters restart.'));
  assert.ok(t.includes('27.5 months for 8 in 10 cases'));
});

// Moved from the Guide menu to the Data section on 2026-12-02.
test('the page lives in the Data section, not the Guide menu', () => {
  const nav = read('public/js/nav.js');
  const start = nav.indexOf('id="nav-guide-menu"');
  const menu = nav.slice(start, nav.indexOf('</ul>', start));
  assert.deepEqual([...menu.matchAll(/href="([^"]+)"/g)].map((m) => m[1]),
    ['/guide', '/life', '/naturalization']);
  assert.doesNotMatch(nav, /how-long/);
  const snav = read('public/js/section-nav.js');
  const start2 = snav.indexOf('data: {');
  const data = snav.slice(start2, snav.indexOf('\n    },\n', start2));
  assert.match(data, /href: '\/data\/how-long'/);
  assert.match(html, /section-nav\.js\?v=[^"]*" data-section="data"/);
  assert.match(html, /class="avg-crumbs"[\s\S]*?href="\/data">Data</);
});

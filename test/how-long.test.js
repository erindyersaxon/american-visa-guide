const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('public/guide/how-long.html');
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

test('every page that loads the sidebar loads the new build', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : p.endsWith('.html') ? [p] : [];
  });
  for (const f of walk(path.join(ROOT, 'public'))) {
    const m = fs.readFileSync(f, 'utf8').match(/section-nav\.js\?v=([0-9a-z]+)/);
    if (m) assert.equal(m[1], '20261129hl', f);
  }
});

test('newcomers can find the page', () => {
  for (const p of ['guide.html', 'index.html', 'data/wait-times.html', 'guide/i130.html'])
    assert.match(read(`public/${p}`), /href="\/guide\/how-long"/, p);
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/www\.americanvisaguide\.com\/guide\/how-long<\/loc>/);
  const { redirects } = JSON.parse(read('vercel.json'));
  assert.deepEqual(redirects.find((r) => r.source === '/guide/how-long.html'),
    { source: '/guide/how-long.html', destination: '/guide/how-long', permanent: true });
});

test('the hub no longer promises a 14-day NVC review', () => {
  const hub = read('public/guide.html');
  assert.doesNotMatch(hub, /~14 days per review/);
  assert.ok(hub.includes('Review about 70 days behind (23 November 2026)'));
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

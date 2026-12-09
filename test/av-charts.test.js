// Shared chart renderers (js/av-charts.js, css/av-charts.css): the dashboard
// and the /data subpages draw with the same code, from live data or a dated
// snapshot embedded in the page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const js = read('js/av-charts.js');
const css = read('css/av-charts.css');

const registered = new Set([...js.matchAll(/dash\.draw\('([a-z0-9-]+)'/g)].map((m) => m[1]));
const drawsOn = (html) => [...new Set([...html.matchAll(/data-draw="([a-z0-9-]+)"/g)].map((m) => m[1]))];
// Pages that draw with the shared renderers.
const pages = fs.readdirSync(path.join(PUBLIC, 'data')).filter((f) => f.endsWith('.html'))
  .map((f) => ['data/' + f, read('data/' + f)]).filter(([, html]) => /\/js\/av-charts\.js\?v=/.test(html));

test('the dashboard draws with the shared chart files', () => {
  const html = read('data/dashboard.html');
  assert.match(html, /\/js\/av-charts\.js\?v=/);
  assert.doesNotMatch(html, /\/js\/dashboard\.js/);
  assert.ok(!fs.existsSync(path.join(PUBLIC, 'js/dashboard.js')), 'dashboard.js is gone');
  const shared = html.indexOf('/css/av-charts.css'), page = html.indexOf('/css/dashboard.css');
  assert.ok(shared > 0 && shared < page, 'av-charts.css loads before dashboard.css');
});

test('every chart a page asks for has a renderer', () => {
  assert.ok(pages.length >= 1);
  for (const [name, html] of pages) {
    for (const d of drawsOn(html)) assert.ok(registered.has(d), `${name}: no renderer for data-draw="${d}"`);
  }
});

test('a page that draws with the shared renderers loads their styles and D3 first', () => {
  for (const [name, html] of pages) {
    assert.match(html, /\/css\/av-charts\.css\?v=/, name);
    assert.ok(html.indexOf('d3.min.js') > 0 && html.indexOf('d3.min.js') < html.indexOf('/js/av-charts.js'), `${name}: D3 before av-charts.js`);
  }
});

test('a page with a snapshot draws from it and says how old it is', () => {
  assert.match(js, /getElementById\('av-snapshot'\)/);
  assert.match(js, /\[data-av-asof\]/);
  for (const [name, html] of pages) {
    const m = html.match(/<script type="application\/json" id="av-snapshot">([\s\S]*?)<\/script>/);
    if (!m) continue;
    const snap = JSON.parse(m[1]);
    assert.match(snap.as_of, /^\d{4}-\d{2}-\d{2}$/, `${name}: as_of is a date`);
    assert.match(html, /data-av-asof/, `${name}: shows the snapshot date`);
    const ids = new Set([...html.matchAll(/data-source="([^"]+)"/g)].flatMap((x) => x[1].split(/\s+/)));
    for (const id of ids) assert.ok(id in snap.data, `${name}: snapshot is missing ${id}`);
  }
});

test('chart variables apply on the dashboard and inside any .av-charts wrapper', () => {
  assert.match(css, /^\.avd, \.av-charts \{/m);
  for (const v of ['--av-members', '--av-official', '--av-warn-mark', '--av-later', '--av-refused']) assert.match(css, new RegExp(v + ':'));
});

// WCAG 2.2 1.4.11: chart marks need 3:1 against the white card they sit on.
const lum = (hex) => {
  const c = hex.match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('every data-mark colour has 3:1 contrast on white', () => {
  const ds = read('css/data-section.css');
  for (const name of ['members', 'official', 'warning', 'approved-later', 'refused']) {
    const m = ds.match(new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6})'));
    assert.ok(m, `--${name} is defined`);
    assert.ok(contrast(m[1], '#FFFFFF') >= 3, `--${name} ${m[1]}: ${contrast(m[1], '#FFFFFF').toFixed(2)}:1`);
  }
});

test('Do members’ waits match USCIS? draws every chart with the shared renderers', () => {
  const html = read('data/tracker-vs-uscis.html');
  for (const d of ['waits', 'coverage', 'cats', 'states']) assert.match(html, new RegExp(`data-draw="${d}"`), d);
  assert.doesNotMatch(html, /id="chart-(waits|cov)"|id="(cat|state)-bars"/, 'old hand-drawn charts are gone');
  assert.doesNotMatch(html, /#[0-9A-Fa-f]{6}/, 'no hard-coded colours: chart marks come from data-section.css');
});

// Member pages: snapshots written by scripts/data-snapshots/refresh.mjs.
test('member page snapshots hold what each page asks for, dated as the badge says', async () => {
  const { PAGES, idsFor, snapshotFor, writeSnapshot } = await import('../scripts/data-snapshots/refresh.mjs');
  for (const rel of PAGES) {
    const html = fs.readFileSync(path.join(__dirname, '..', 'public', rel), 'utf8');
    const snap = JSON.parse(html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(Object.keys(snap.data).sort(), idsFor(html), `${rel}: snapshot ids`);
    assert.match(html, new RegExp(`<time data-av-asof datetime="${snap.as_of}">`), `${rel}: badge date`);
    // A refresh from the same payload changes nothing.
    const payload = { generated_at: snap.as_of + 'T00:00:00Z', data: snap.data };
    assert.equal(writeSnapshot(html, snapshotFor(html, payload)), html, `${rel}: refresh is stable`);
  }
  assert.ok(idsFor(fs.readFileSync(path.join(__dirname, '..', 'public/data/wait-times.html'), 'utf8')).includes('passport_return'), 'calculator data kept');
});

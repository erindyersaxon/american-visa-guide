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

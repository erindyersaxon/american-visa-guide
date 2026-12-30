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
  for (const v of ['--av-1', '--av-2', '--av-3', '--av-4', '--av-neutral', '--av-wait', '--av-later', '--av-refused']) assert.match(css, new RegExp(v + ':'));
});

// WCAG 2.2 1.4.11: chart marks need 3:1 against the white card they sit on.
const lum = (hex) => {
  const c = hex.match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('every data-mark colour has 3:1 contrast on white', () => {
  const ds = read('css/data-section.css');
  for (const name of ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-neutral', 'approved-later', 'refused']) {
    let m = ds.match(new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6}|var\\(--[a-z-]+\\))'));
    // A mark may point at another mark here or at a tokens.css colour; resolve it.
    if (m && m[1].startsWith('var(')) m = ds.match(new RegExp(m[1].slice(4, -1) + ':\\s*(#[0-9A-Fa-f]{6})')) || read('css/tokens.css').match(new RegExp(m[1].slice(4, -1) + ':\\s*(#[0-9A-Fa-f]{6})'));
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

// Readers without JavaScript, and search engines, see the snapshot's figures
// in the page itself; av-charts.js then writes the same text over them.
test('snapshot pages show their figures without JavaScript', async () => {
  const { PAGES, fillCells, cellText } = await import('../scripts/data-snapshots/refresh.mjs');
  assert.equal(cellText({ x: [{ v: '2026-07-14' }] }, { source: 'x', field: 'v', row: '0', fmt: 'day' }), '14 Jul 2026');
  assert.equal(cellText({ x: [{ v: 1234 }] }, { source: 'x', field: 'v', row: '0', fmt: 'int' }), '1,234');
  assert.equal(cellText({ x: [{ k: 'a', v: 86 }] }, { source: 'x', field: 'v', where: 'k=a', fmt: 'days' }), '86 days');
  assert.equal(cellText({ x: [{ v: 2 }, { v: 3 }] }, { source: 'x', field: 'v', agg: 'sum', fmt: 'int' }), '5');
  assert.equal(cellText({ x: [{ v: null }] }, { source: 'x', field: 'v', row: '0', unavailable: 'Unavailable' }), 'Unavailable');
  let cells = 0;
  for (const rel of PAGES) {
    const html = fs.readFileSync(path.join(__dirname, '..', 'public', rel), 'utf8');
    const snap = JSON.parse(html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);
    assert.equal(fillCells(html, snap), html, `${rel}: cells already hold the snapshot's figures`);
    for (const m of html.matchAll(/<[a-z]+[^>]*data-draw="cell"[^>]*>([^<]*)</g)) {
      cells++;
      assert.doesNotMatch(m[1], /^(Loading…|–|)$/, `${rel}: a cell still shows a placeholder`);
    }
    assert.doesNotMatch(html, /data-draw="end-margin"[^>]*>Loading…</, `${rel}: the margin sentence still says Loading…`);
  }
  assert.ok(cells >= 10, 'snapshot pages have cells');
});

// One set of colors for every chart, in a fixed order: blue, orange, green,
// amber, with gray for "denied". Color no longer says where a figure is from,
// so each chart says it in words (see the source label test).
test('charts draw with the shared chart colors only', () => {
  assert.doesNotMatch(js, /av-members|av-official|av-warn-mark|C\('(members|official2?|m[1-4])'\)|\b(members|official2?): 'var/, 'av-charts.js: no source colors');
  assert.doesNotMatch(css, /--av-(members|official|warn-mark)|var\(--(members|official|warning)/, 'av-charts.css: no source colors');
  assert.match(js, /colors: \['var\(--av-1\)', 'var\(--av-2\)', 'var\(--av-3\)', 'var\(--av-4\)'\]/);
  for (const [name, html] of pages) {
    assert.doesNotMatch(html, /data-swatch="(members|official2?|m[1-4]|\d)"/, `${name}: legends name the shared colors`);
    assert.doesNotMatch(html, /avd-(dot|line)--(members|official|official2|official-solid)"/, `${name}: keys name the shared colors`);
  }
});

// Color is never the only cue: each second series is dashed or striped too.
test('a second line is dashed and a second stacked part is striped', () => {
  const block = (name) => { const i = js.indexOf(`dash.draw('${name}'`), j = js.indexOf('\n});', i); assert.ok(i > 0 && j > i, name); return js.slice(i, j); };
  for (const name of ['ir-flow', 'denial', 'fy', 'uk-years']) {
    const second = block(name).match(/\{[^{}]*AV\.C\('c2'\)[^{}]*\}/);
    assert.match(second[0], /dash: '6 4'/, name);
  }
  for (const name of ['office', 'london', 'world', 'uk-route']) {
    const second = block(name).match(/\{[^{}]*AV\.C\('c2'\)[^{}]*\}/);
    assert.match(second[0], /stripe: true/, name);
  }
  assert.match(block('ir-flow'), /name: 'Denied', color: AV\.C\('neutral'\), dash: '2 3'/);
  assert.match(block('esc-ecdf'), /name: 'Demand letter', color: AV\.C\('c2'\), dash:/);
  const esc = js.slice(js.indexOf('const ESC = ['), js.indexOf('];', js.indexOf('const ESC = [')));
  for (const [step, c] of [['Writ of mandamus', 'c1'], ['Demand letter', 'c2'], ['Inquiries, expedite or review', 'c3'], ['No escalation mentioned', 'c4']]) {
    assert.match(esc, new RegExp(`name: '${step}', color: AV\\.C\\('${c}'\\)`), step);
  }
  assert.match(esc, /AV\.C\('c4'\), stripe: true/, 'no escalation is striped');
});

// A legend shows the same pattern as the mark it names.
test('legends for striped and dashed marks show the pattern', () => {
  for (const [name, html] of pages) {
    for (const m of html.matchAll(/<div class="av-legend">[\s\S]*?<\/div>/g)) {
      for (const [, cls] of m[0].matchAll(/<i class="([^"]*)" data-swatch="c4"/g)) assert.match(cls, /av-sw--stripe/, `${name}: amber is striped`);
    }
    if (/data-draw="esc-ecdf"/.test(html)) assert.match(html, /av-line--dash" data-swatch="c2"><\/i>Demand letter/, `${name}: demand letter is dashed`);
    for (const d of ['office', 'london', 'world', 'uk-route', 'route-rel']) {
      const i = html.indexOf(`data-draw="${d}"`);
      if (i > 0) assert.match(html.slice(i, html.indexOf('data-draw=', i + 10) + 1 || undefined) + html.slice(html.lastIndexOf('<h3', i), i), /av-sw--stripe" data-swatch="c2"/, `${name}: ${d}`);
    }
  }
});

test('every chart says in words where its figures come from', () => {
  let n = 0;
  for (const [name, html] of pages) {
    for (const m of html.matchAll(/<div class="av-chart[^>]*data-draw="([a-z-]+)"/g)) {
      const card = html.lastIndexOf('class="av-card', m.index), plain = html.lastIndexOf('class="card"', m.index);
      const before = html.slice(Math.max(card, plain), m.index);
      const label = before.match(/<p class="av-from"><span class="av-tag">([^<]+)<\/span><\/p>/);
      assert.ok(label, `${name}: ${m[1]} has a source label`);
      assert.match(label[1], /^(Members|Official: (USCIS|State Department|DHS)|Members and official: (NVC|USCIS|State Department|DHS))$/, `${name}: ${m[1]}`);
      n++;
    }
  }
  assert.ok(n >= 40, `${n} charts checked`);
});

test('a fall is an arrow and a word, not a minus sign', () => {
  assert.match(js, /'▼'/);
  assert.match(js, /'▲'/);
  assert.match(js, /sr-only/);
});

// Official pages: each snapshot must hold the same figures as the tables printed on the page.
test('official page snapshots match the tables on each page', () => {
  const cells = (html, id) => {
    const t = html.slice(html.indexOf(`id="${id}"`), html.indexOf('</table>', html.indexOf(`id="${id}"`)));
    return [...t.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].filter((m) => m[1].includes('<td')).map((m) => {
      const th = m[1].match(/<th[^>]*>([\s\S]*?)<\/th>/)[1].replace(/<span[\s\S]*?<\/span>/g, '').replace(/&ndash;/g, '–').trim();
      return [th, ...[...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => x[1].replace(/<[^>]+>/g, '').trim())];
    });
  };
  // A count can carry its share: "1,901 (29%)" is 1901.
  const n = (v) => Number(String(v).replace(/ \([\d.]+%\)$/, '').replace(/[,%]/g, ''));
  const month = (k) => new Date(k + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const checks = {
    'data/uk-born.html': [['od-uk-table', 'uk_yearly', (a) => a.fiscal_year, ['uk_born_green_cards', 'uk_born_new_citizens', 'all_green_cards', 'all_new_citizens']],
      ['od-class-table', 'uk_categories', (a) => a.category, ['uk_born']],
      ['od-route-table', 'uk_route', (a) => a.fiscal_year, ['uk_born_visa', 'uk_born_adjusted']],
      ['od-relationship-table', 'route_by_relationship', (a) => a.relationship, ['visa', 'adjusted']]],
    'data/family-visas.html': [['od-london-table', 'london_monthly', (a) => month(a.month), ['spouse_visas', 'ir1', 'cr1']],
      ['od-trend-table', 'london_fy', (a) => a.fiscal_year, ['london_all_immigrant_visas', 'uk_born_immediate_relatives_worldwide']],
      ['od-iv-table', 'worldwide', (a) => month(a.month), ['pause_countries', 'other_countries', 'total']]],
    'data/i130-us.html': [['od-ir-table', 'i130_ir', (a) => a.quarter, ['received', 'approved', 'denied']],
      ['od-ir-table', 'denial_rates', (a) => a.quarter, [null, null, null, 'immediate_relative_pct']],
      ['od-fp-table', 'denial_rates', (a) => a.quarter, [null, null, null, 'preference_pct']],
      ['od-queue-table', 'i130_office', (a) => a.quarter, ['pending_service_centers', 'pending_field_offices', 'received_service_centers', 'received_field_offices']]],
  };
  for (const [file, list] of Object.entries(checks)) {
    const html = read(file);
    const snap = JSON.parse(html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]).data;
    for (const [table, id, key, fields] of list) {
      const rows = cells(html, table).filter((r) => r[0] !== 'Total');
      const byKey = new Map(snap[id].map((a) => [key(a), a]));
      assert.equal(rows.length, snap[id].length, `${file} ${table}: one row per ${id} entry`);
      for (const r of rows) {
        const a = byKey.get(r[0]);
        assert.ok(a, `${file} ${table}: ${r[0]} is in the ${id} snapshot`);
        fields.forEach((f, i) => { if (f) assert.equal(n(r[i + 1]), n(a[f]), `${file} ${table} ${r[0]} ${f}`); });
      }
    }
  }
  const median = JSON.parse(read('data/family-visas.html').match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]).data.london_median;
  assert.match(read('data/family-visas.html'), new RegExp(`In a typical month over these 29 months \\(the median\\), London issued ${median} spouse visas`), 'prose median matches the snapshot');
});

// Consular processing and adjustment of status: the DHS files are the source.
test('route charts draw the DHS figures on the UK-born page and the page of every chart', async () => {
  const { STATIC } = await import('../api/_lib/dashboard-static.js');
  const csv = (f) => fs.readFileSync(path.join(__dirname, '..', 'data/official-stats', f), 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
  assert.deepEqual(STATIC.uk_route.map((r) => [r.fiscal_year, r.uk_born_visa, r.uk_born_adjusted, r.all_visa, r.all_adjusted]), csv('ohss_route_uk_born.csv'));
  assert.deepEqual(STATIC.route_by_relationship.map((r) => [r.visa, r.adjusted]), csv('ohss_route_by_relationship.csv').filter((r) => r[0] === '2025').map((r) => r.slice(2)));
  const snap = JSON.parse(read('data/uk-born.html').match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]).data;
  for (const id of ['uk_route', 'route_by_relationship']) assert.deepEqual(snap[id], STATIC[id], id);
  for (const file of ['data/uk-born.html', 'data/dashboard.html']) {
    const html = read(file);
    for (const [draw, source] of [['uk-route', 'uk_route'], ['route-rel', 'route_by_relationship']]) assert.match(html, new RegExp(`data-draw="${draw}" data-source="${source}"`), `${file} ${draw}`);
  }
});

test('the UK-born route chart shows numbers of people, with a key and the all-countries share in words', () => {
  const r = js.slice(js.indexOf("dash.draw('uk-route'"), js.indexOf("dash.draw('route-rel'"));
  assert.match(r, /AV\.stack\(/);
  assert.doesNotMatch(r, /pct: true|AV\.lines/);
  for (const file of ['data/uk-born.html', 'data/dashboard.html']) {
    const html = read(file), i = html.indexOf('data-draw="uk-route"');
    const card = html.slice(html.lastIndexOf('<div class="av-card"', i), html.indexOf('</p>', i));
    assert.match(card, /got their green card from inside the US<\/h3>/, file);
    assert.match(card, /data-swatch="c1"><\/i>Came on an immigrant visa[\s\S]*data-swatch="c2"><\/i>Already in the US/, file);
    assert.match(card, /27% of these UK-born family members came on an immigrant visa, against 40% for family members from all countries/, file);
  }
});

// One named color per step, the same in every escalation chart and legend.
test('escalation charts keep one color per step', () => {
  const i = js.indexOf('// ---------- Escalations ----------'), j = js.indexOf("dash.draw('esc-used'", i);
  const esc = js.slice(i, j);
  for (const name of ['esc-monthly', 'esc-same', 'esc-ecdf']) assert.match(esc, new RegExp(`dash.draw\\('${name}'`), name);
  assert.doesNotMatch(esc, /AV\.C\(\d|#[0-9A-Fa-f]{3,6}\b/, 'no palette index or hex');
  for (const k of ['c1', 'c2', 'c3', 'c4']) assert.match(esc, new RegExp(`AV\\.C\\('${k}'\\)`), k);
  for (const [file, from] of [['data/escalations.html', 'id="mix"'], ['data/dashboard.html', 'id="sec-escalations"']]) {
    const html = read(file);
    const sec = html.slice(html.indexOf(from), html.indexOf(file.includes('dashboard') ? '</section>' : 'id="not-approval"', html.indexOf(from)));
    assert.doesNotMatch(sec, /data-swatch="\d/, `${file}: legends name the scale steps`);
    assert.match(sec, /av-sw--stripe" data-swatch="c4"/, `${file}: striped key for no escalation`);
  }
  const page = read('data/escalations.html');
  assert.doesNotMatch(page, /const MONTHLY|--s-(none|other|dl|wom)/, 'the old inline charts and colours are gone');
  for (const d of ['esc-monthly', 'esc-same', 'esc-ecdf', 'esc-used']) assert.match(page, new RegExp(`data-draw="${d}"`), d);
});

test('escalations spells out USCIS and RFE before using them', () => {
  // The "On this page" box repeats the headings; the rule is about the running text.
  const text = read('data/escalations.html').split('<main')[1].replace(/<script[\s\S]*?<\/script>|<nav class="toc otp[^"]*"[\s\S]*?<\/nav>/g, '').replace(/<[^>]+>/g, ' ');
  for (const [abbr, full] of [['USCIS', 'US Citizenship and Immigration Services (USCIS)'], ['RFE', 'Request for Evidence (RFE)']]) {
    const first = text.search(new RegExp(`\\b${abbr}\\b`));
    assert.ok(first > 0, abbr);
    assert.equal(text.indexOf(full) + full.length - abbr.length - 1, first, `${abbr} is spelled out on first use`);
  }
});

test('escalations snapshot matches the tables on the page', () => {
  const html = read('data/escalations.html');
  const snap = JSON.parse(html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]).data;
  const rows = (id) => {
    const t = html.slice(html.indexOf(`id="${id}"`), html.indexOf('</table>', html.indexOf(`id="${id}"`)));
    return [...t.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].filter((m) => m[1].includes('<td')).map((m) => [...m[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((x) => x[1]));
  };
  const num = (v) => Number(String(v).match(/[\d.]+/)[0]);
  const mix = rows('table-mix');
  assert.equal(mix.length, snap.esc_monthly.length);
  snap.esc_monthly.forEach((m, i) => {
    const v = ['no_escalation', 'inquiries_expedite_review', 'demand_letter', 'writ_of_mandamus'].map((k) => +m[k]);
    assert.equal(num(mix[i][1]), v.reduce((a, b) => a + b), `${m.month} total`);
    v.forEach((x, j) => assert.equal(num(mix[i][j + 2]), x, `${m.month} column ${j + 2}`));
  });
  for (const r of rows('table-same')) {
    r[0] = r[0].replace(' (few cases)', ''); // a label on the page, not part of the step's name
    const med = snap.same_queue_medians.find((m) => m.most_formal_step === r[0]);
    assert.ok(med, r[0]);
    assert.equal(num(r[1]), med.members, `${r[0]} people`);
    assert.equal(num(r[1]), snap.esc_same.filter((d) => d.most_formal_step === r[0]).length, `${r[0]} dots`);
    assert.equal(num(r[2]), med.median_months, `${r[0]} median`);
  }
  const when = rows('table-when').filter((r) => r[0] !== 'Median');
  assert.equal(2 * when.length, snap.esc_wait.length);
  for (const [band, letter, writ] of when) {
    const n = (s) => +snap.esc_wait.find((d) => d.step === s && d.waited === band).approvals;
    assert.deepEqual([+letter, +writ], [n('Demand letter'), n('Writ of mandamus')], band);
  }
  const days = (s) => snap.esc_days.filter((d) => d.step === s).map((d) => +d.days_to_approval);
  const lag = rows('table-lag').filter((r) => /^\d/.test(r[0]));
  for (const r of lag) {
    const [a, b] = r[0].split('–').map(Number), lo = a === 1 ? 0 : a;
    assert.equal(+r[1], days('Demand letter').filter((v) => v >= lo && v <= b).length, `demand letter ${r[0]}`);
    assert.equal(+r[2], days('Writ of mandamus').filter((v) => v >= lo && v <= b).length, `writ ${r[0]}`);
  }
});

test('the live dashboard and dated letters page describe the same regular drop rule', () => {
  const dashboard = read('data/dashboard.html');
  const letters = read('data/interview-letters.html');
  // The same wording on both pages.
  for (const id of ['il-dec7', 'il-dec15', 'il-external-dq']) {
    const note = new RegExp(`id="${id}">([^\n]*?)</(p|li)>`);
    assert.ok(dashboard.match(note), id);
    assert.equal(dashboard.match(note)[1], letters.match(note)?.[1].replace(/ <a class="fn-back".*?<\/a>/, ''), id);
  }
  // The top says the last drop once, in il-front. Only the rule its figures
  // depend on sits under them; every other note is at the bottom of the page.
  const top = letters.slice(letters.indexOf('id="page-title"'), letters.indexOf('id="drops-hd"'));
  assert.equal((top.match(/class="(av|metrics)-note/g) || []).length, 1, 'only the drop rule');
  assert.ok(!top.includes('av-footnotes'), 'no footnotes at the top');
  const notes = letters.slice(letters.indexOf('id="notes-hd"'), letters.indexOf('class="stage-prevnext"'));
  assert.equal((words(top).match(/14 Jul(y)? 2026/g) || []).length, 1, 'the last drop is said once');
  for (const [, id] of top.matchAll(/<sup>[^\n]*?<\/sup>/g).flatMap(([m]) => [...m.matchAll(/href="#([^"]+)"/g)]))
    assert.ok(notes.includes(`<li id="${id}">`) && notes.includes(`href="#${id}-ref"`) && top.includes(`id="${id}-ref"`), id);
  assert.equal((top.match(/aria-label="Note \d"/g) || []).length, (notes.match(/<li id="il-/g) || []).length, 'every footnote has a marker');
  assert.match(letters, /Members DQ&#8217;d after the last drop&#8217;s reach, with no letter logged/);
  for (const html of [dashboard, letters]) {
    assert.match(html, /excludes transfers into London and expedited letters/);
    assert.doesNotMatch(html, /next in line|queue position/i);
  }
  assert.doesNotMatch(js, /next in line|Share the tracker saw/i);
});

test('the letter wait says how many members we cannot account for', () => {
  // Dated as the page's snapshot, which holds the count.
  const { unaccounted } = snapOf('data/wait-times.html').phases.find((r) => r.label === 'DQ to interview letter');
  const missing = (p) => new RegExp(`Another ${unaccounted} members (who were )?DQ’d between 14 January and 14 April 2026 have no letter or later step logged\\. I don’t know if they are still waiting \\(member-reported, as of ${longDay(fullSnap(p).as_of)}\\)\\.`);
  assert.match(words(read('data/wait-times.html')), missing('data/wait-times.html'));
  assert.match(words(read('data/interview-letters.html')), missing('data/interview-letters.html'));
  const html = read('data/dashboard.html'), at = html.indexOf('id="dq-wait-card"'), card = html.slice(at, html.indexOf('</ol>', at));
  assert.match(card, /data-field="median_days"/, 'the footnote gives the figure it explains');
  const cell = card.match(/<span[^>]*data-field="unaccounted"[^>]*>/)[0];
  for (const a of ['data-source="phases"', 'data-where="label=DQ to interview letter"', 'data-unavailable="Unavailable"'])
    assert.ok(cell.includes(a), a);
});

// --- Margins, the track record and the wait at each drop ---
const fullSnap = (p) => JSON.parse(read(p).match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);
const snapOf = (p) => fullSnap(p).data;
const asOfWords = (p) => `Member-reported, as of ${longDay(fullSnap(p).as_of)}`;
// The text between tags: from each '<' on, drop everything up to its '>'.
const words = (html) => html.split('<').map((part, i) => (i ? part.slice(part.indexOf('>') + 1) : part)).join('').replace(/&#8217;/g, '’').replace(/\s+/g, ' ');
const cardOf = (p, id) => read(p).match(new RegExp(`<div class="av-card" id="${id}">([\\s\\S]*?)<!-- /${id} -->`))[1];
const longDay = (s) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const BANNED = /confidence interval|kaplan|censored|bootstrap/i;

test('the margin and track record in words match the wait times snapshot', () => {
  const { step_margins, letter_backtest: [b], phases } = snapOf('data/wait-times.html');
  const text = words(cardOf('data/wait-times.html', 'letter-margin'));
  const m = step_margins.find(r => r.label === 'DQ to interview letter');
  const { median_days: median, n } = phases.find(p => p.label === m.label);
  for (const s of [`Margin: ${m.low} to ${m.high} days.`, `The ${median} days comes from ${n} members in only ${m.groups} drops`,
    `the ${b.batches} regular drops of 5 or more members sent from ${longDay(b.first_batch)} to ${longDay(b.last_batch)}`,
    `In ${b.longer}, the drop’s middle wait was longer`, `In ${b.same}, it was within a day, and in ${b.shorter} it was shorter`, `Only ${b.in_middle_half} of the ${b.members} members`, 'uses today’s records', 'runs low while waits are growing', 'usually all on one day', `typical miss was ${b.typical_miss_days} days`,
    `longer than ${median} days`, 'This is not a forecast', 'covers chance only', asOfWords('data/wait-times.html')])
    assert.ok(text.includes(s), s);
  assert.equal(b.longer + b.same + b.shorter, b.batches);
  assert.equal(step_margins.length, phases.length);
  assert.doesNotMatch(text, BANNED);
});

test('margins are whole days, rounded outwards, and a missing one is null', async () => {
  const { methodRows } = await import('../scripts/data-snapshots/refresh.mjs');
  const phases = [{ key: 'a', label: 'A → B', median: 12, n: 40 }, { key: 'dq_to_il', label: 'DQ → interview letter', median: 80, n: 20 }];
  const rows = methodRows({ phases, methods: { backtest: null, margins: {
    a: { groups: 40, low: 10.5, high: 18.5, approximate: false }, dq_to_il: { groups: 3, low: null, high: null, approximate: true } } } });
  assert.deepEqual(rows.step_margins, [
    { label: 'A to B', median: 12, low: 10, high: 19, groups: 40, group_type: 'member', approximate: false },
    { label: 'DQ to interview letter', median: 80, low: null, high: null, groups: 3, group_type: 'letter batch', approximate: true }]);
  // Under 10 members the median and the margin are both left out.
  const few = methodRows({ phases: [{ ...phases[0], n: 6, suppressed: true }], methods: { backtest: null, margins: { a: { groups: 6, low: 10, high: 18, approximate: true } } } });
  assert.deepEqual([few.step_margins[0].median, few.step_margins[0].low, few.step_margins[0].high], [null, null, null]);
  assert.deepEqual(rows.letter_backtest, []);
});

test('a refresh stops when the two APIs disagree', async () => {
  const { withMethods } = await import('../scripts/data-snapshots/refresh.mjs');
  const dash = { generated_at: '2026-12-19T21:00:00Z', data: { phases: [{ label: 'DQ to interview letter', median_days: 86, n: 57 }] } };
  const api = (o) => ({ phases: [{ key: 'dq_to_il', label: 'DQ → interview letter', median: 86, n: 57 }],
    methods: { as_of: '2026-12-19', margins: { dq_to_il: { groups: 7, low: 69, high: 96, approximate: true } }, backtest: null }, ...o });
  assert.ok(withMethods(dash, api()).data.step_margins);
  assert.throws(() => withMethods(dash, api({ phases: [{ key: 'dq_to_il', label: 'DQ → interview letter', median: 87, n: 57 }] })), /differ/);
  assert.throws(() => withMethods(dash, { ...api(), methods: { ...api().methods, as_of: '2026-12-20' } }), /differ/);
  assert.throws(() => withMethods(dash, { ...api(), methods: { ...api().methods, backtest: undefined } }), /backtest/);
});

test('the dashboard gives the live margin in a sentence, missing or not', () => {
  const html = read('data/dashboard.html');
  assert.match(html, /data-draw="letter-margin" data-source="letter_margin"/);
  assert.match(html, /href="\/data\/wait-times#letter-margin"/);
  assert.match(js, /Too few letters for a margin/);
  assert.doesNotMatch(html, /Past figures ran low/); // a fixed verdict beside a live figure
});

test('the wait at each drop is drawn, tabled and described from the same rows', () => {
  const html = read('data/interview-letters.html'), { il_drops } = snapOf('data/interview-letters.html');
  for (const d of il_drops) assert.equal(d.median_wait == null, d.ils_issued < 5, d.drop_date);
  const big = il_drops.filter(d => d.ils_issued >= 10), last = big[0], first = big.at(-1); // newest first
  const text = words(cardOf('data/interview-letters.html', 'drop-waits'));
  const on = (d) => `${d.median_wait} days for the drop on ${longDay(d.drop_date)}`;
  for (const s of [`from ${on(first)}`, `to ${on(last)}`, 'usually all on one day', 'fewer than 5 members', 'not a forecast', asOfWords('data/interview-letters.html')])
    assert.ok(text.includes(s), s);
  assert.doesNotMatch(text, BANNED);
  assert.match(html, /data-draw="drop-waits" data-source="il_drops"/);
  assert.match(html, />Middle wait<\/th>/); // the history table gives every figure in text
  assert.match(html, /median_wait/);
});

test('nothing is left of the share with a letter by each day', () => {
  for (const s of [js, read('data/interview-letters.html'), read('data/methodology.html'), read('css/av-charts.css')])
    assert.doesNotMatch(s, /letter[-_ ](wait )?curve|curveWords|avd-curve|percentage when its margin/i);
});

test('a refresh stops if a drop has no middle wait field yet', async () => {
  const { snapshotFor } = await import('../scripts/data-snapshots/refresh.mjs');
  const html = '<div data-source="il_drops"></div><script type="application/json" id="av-snapshot">{}</script>';
  const go = (d) => snapshotFor(html, { generated_at: '2026-12-19T00:00:00Z', data: { il_drops: [d] } });
  assert.throws(() => go({ drop_date: '2026-07-14' }), /median_wait/);
  assert.ok(go({ drop_date: '2026-07-14', median_wait: null }));
});

test('a refresh checks the middle half too, and an API error names the address', async () => {
  const { withMethods, getJson } = await import('../scripts/data-snapshots/refresh.mjs');
  const phase = { label: 'DQ to interview letter', median_days: 86, p25_days: 71, p75_days: 96, n: 57 };
  const api = { phases: [{ key: 'dq_to_il', label: 'DQ → interview letter', median: 86, p25: 70, p75: 96, n: 57 }],
    methods: { as_of: '2026-12-19', margins: { dq_to_il: { groups: 7, low: 69, high: 96, approximate: true } }, backtest: null } };
  assert.throws(() => withMethods({ generated_at: '2026-12-19T21:00:00Z', data: { phases: [phase] } }, api), /differ/);
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 502, json: async () => ({ error: 'x' }) });
  try { await assert.rejects(getJson('https://example.test/api'), /example\.test\/api.*502/); } finally { globalThis.fetch = real; }
});

test('a refresh builds every page before it writes one', async () => {
  const { buildAll } = await import('../scripts/data-snapshots/refresh.mjs');
  // Data for the first page only: the rest are missing, so nothing is returned to write.
  const first = fullSnap('data/wait-times.html');
  assert.throws(() => buildAll({ generated_at: first.as_of + 'T00:00:00Z', data: first.data }), /payload has no/);
});

test('in the waits chart a dashed line only ever means too few members', () => {
  const draw = js.slice(js.indexOf("dash.draw('waits'"), js.indexOf("dash.draw('coverage'"));
  assert.match(draw, /const uSeg = seg\(uq, 'var\(--av-2\)', 'u', 7, null\)/);
  assert.match(draw, /USCIS moves petitions/);
  assert.doesNotMatch(read('css/av-charts.css').match(/\.avd-line--2 \{[^}]*\}/)[0], /dashed/);
  for (const f of ['data/tracker-vs-uscis.html', 'data/dashboard.html']) assert.match(read(f), /avd-line--few"><\/i>Fewer than 10 members/, f);
});

test('the top of the dashboard is section links and one row of short figures', () => {
  const html = read('data/dashboard.html');
  const top = html.slice(html.indexOf('<header id="top">'), html.indexOf('</header>', html.indexOf('<header id="top">')));
  const nav = top.match(/<nav class="av-nav"[\s\S]*?<\/nav>/)[0];
  assert.ok(top.indexOf('<nav class="av-nav"') < top.indexOf('class="av-kpis"'), 'section links come first');
  const sections = [...html.matchAll(/<section class="av-sec" id="(sec-[a-z0-9]+)"/g)].map(m => m[1]);
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), sections, 'one link per section, in page order');
  assert.equal((top.match(/class="av-kpis"/g) || []).length, 1);
  const tiles = top.split('<div class="av-card av-kpi"').slice(1);
  assert.equal(tiles.length, 4);
  // The letter wait counts only members with a letter, so it stays off the top;
  // the steps chart sets it against today's wait, with its notes as footnotes.
  assert.ok(!top.includes('label=DQ to interview letter'), 'no letter-wait tile');
  const steps = html.slice(html.indexOf('id="steps-card"'), html.indexOf('id="sec-letters"'));
  assert.ok(steps.includes('then and now</h3>') && steps.includes('id="steps-fn-4"'), 'steps chart compares then and now, with footnotes');
  for (const t of tiles) {
    assert.equal((t.match(/<p\b/g) || []).length, 1, 'one line of context a tile');
    assert.ok(words(t.slice(t.indexOf('>') + 1)).trim().split(' ').length <= 24, words(t));
    const to = t.match(/<h3><a href="#([^"]+)"/)[1];
    assert.ok(html.includes(`id="${to}"`), to);
  }
  // The detail moved to the letters section; none of it was dropped.
  const letters = html.slice(html.indexOf('id="sec-letters"'), html.indexOf('id="sec-interviews"'));
  for (const s of ['id="il-dec7"', 'id="il-dec15"', 'id="il-why"', 'id="il-rescheduled"', 'id="il-external-dq"', 'This does not mean letters are going out.', 'data-draw="letter-margin"', 'data-draw="phase-window"', 'catholic-legal-immigration-network-inc-v-rubio'])
    assert.ok(letters.includes(s), s);
});

test('the DQ quarter table and its sentence match the interview letters snapshot', async () => {
  const { dqQuarterCells, DQ_QUARTER_HEADS } = await import('../scripts/data-snapshots/refresh.mjs');
  const html = read('data/interview-letters.html'), rows = fullSnap('data/interview-letters.html').data.dq_quarters;
  assert.ok(rows.length, 'the snapshot holds the quarters');
  const card = html.match(/id="dq-quarters">[\s\S]*?<!-- \/dq-quarters-card -->/)[0];
  // Written into the page, so it shows without JavaScript.
  const baked = [...card.matchAll(/<tr><th scope="row">([^<]*)<\/th>((?:<td[^>]*>[^<]*<\/td>)*)<\/tr>/g)]
    .map((m) => [m[1], ...[...m[2].matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((c) => c[1])]);
  assert.deepEqual(baked, dqQuarterCells(rows));
  assert.equal(DQ_QUARTER_HEADS.length, baked[0].length);
  const shown = rows.filter((q) => q.complete && q.median_days != null), [first, last] = [shown[0], shown[shown.length - 1]];
  const fy = (q) => `FY${q.fiscal_year} Q${q.fiscal_quarter}`;
  assert.ok(words(card).includes(`from ${first.median_days} days for members DQ’d in ${fy(first)} to ${last.median_days} days for ${fy(last)}.`),
    'the sentence names the first and latest quarters with a middle wait');
  assert.ok(words(card).includes(asOfWords('data/interview-letters.html')), 'dated as the snapshot');
});

// The DQ-to-letter wait is charted by DQ quarter, from medians only. The step
// chart of DQ dates reached made every drop look behind, so it must not return.
test('the DQ-to-letter wait chart is drawn by DQ quarter on the letters page and the dashboard', () => {
  const js = read('js/av-charts.js');
  assert.match(js, /dash\.draw\('dq-wait-bars'/);
  assert.doesNotMatch(js, /dash\.draw\('il-frontier'/);
  assert.doesNotMatch(js.slice(js.indexOf("dash.draw('dq-wait-bars'"), js.indexOf("dash.draw('awaiting'")), /mean|average/i);
  for (const p of ['data/interview-letters.html', 'data/dashboard.html']) {
    const html = read(p);
    assert.ok(html.includes('data-draw="dq-wait-bars" data-source="dq_quarters awaiting_il"'), p);
    assert.ok(!html.includes('il-frontier'), p);
    assert.ok(html.includes('by when they were DQ&#8217;d</h3>'), p);
  }
  // The letters page's snapshot carries both datasets the chart reads.
  const snap = JSON.parse(read('data/interview-letters.html').match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);
  for (const k of ['dq_quarters', 'awaiting_il']) assert.ok(Array.isArray(snap.data[k]) && snap.data[k].length, k);
});

// The line over the letter charts gives the last regular drop, its DQ reach
// and the members' own wait. It never says how many days "behind" London is:
// no member waited from the latest DQ date a drop reached.
test('the letter line gives the last drop and the members\u2019 wait, not days behind', async () => {
  const { ilFrontText } = await import('../scripts/data-snapshots/refresh.mjs');
  const html = read('data/interview-letters.html');
  const snap = JSON.parse(html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const text = ilFrontText(snap.data, snap.as_of);
  assert.match(text, /the last interview letter \(IL\) drop in these charts was on \d+ \w{3} \d{4}, for cases DQ\u2019d up to \d+ \w{3} \d{4}\./);
  assert.match(text, /have waited up to \d+ days with no letter logged\.$/);
  // The 7 December drop is named until the data holds a drop from then on.
  const at = (last_drop) => ilFrontText({ ...snap.data, il_since: [{ last_drop }] }, snap.as_of);
  assert.match(at('2026-07-14'), /London sent another drop on 7 Dec 2026/);
  assert.doesNotMatch(at('2026-12-07'), /another drop/);
  assert.doesNotMatch(text, /behind/);
  // The page carries the same sentence for readers without JavaScript.
  assert.ok(html.includes(`aria-live="polite">${text}</p>`));
  for (const p of ['data/interview-letters.html', 'data/dashboard.html'])
    assert.ok(read(p).includes('data-draw="il-front" data-source="key_stats il_since awaiting_il"'), p);
  assert.doesNotMatch(read('js/av-charts.js').slice(read('js/av-charts.js').indexOf("dash.draw('il-front'"), read('js/av-charts.js').indexOf("dash.draw('dq-wait-bars'")), /days behind/);
});

// The steps chart compares each step then (members' medians from regular drops)
// and now (NVC's own figures, the letter wait so far). Its notes are numbered
// footnotes under the chart, each linked from a marker, with no wall of notes.
test('the steps chart is then and now, with its notes as footnotes', () => {
  for (const [p, id] of [['data/dashboard.html', 'steps-card'], ['data/wait-times.html', 'phase-cards']]) {
    const html = read(p), at = html.indexOf(`id="${id}"`), card = html.slice(at, html.indexOf('</ol>', at));
    assert.ok(card.includes('<h3>How long each step takes after I-130 approval: then and now</h3>'), p);
    assert.ok(!card.includes('class="av-note"'), `${p}: notes are footnotes`);
    const notes = [...card.matchAll(/<li id="steps-fn-(\d)">/g)].map(m => +m[1]);
    assert.deepEqual(notes, [1, 2, 3, 4, 5], p);
    for (const n of notes) assert.ok(card.includes(`<sup><a href="#steps-fn-${n}">${n}</a></sup>`), `${p}: marker ${n}`);
    for (const a of ['data-draw="steps"', 'data-draw="nvc-pace"']) assert.ok(card.includes(a), `${p}: ${a}`);
    // The weekly NVC update rewrites these attributes in place.
    assert.equal((card.match(/data-nvc-asof="[^"]*" data-nvc-creation="[^"]*" data-nvc-review="[^"]*"/g) || []).length, 2, p);
  }
  // The snapshot page carries the estimate for readers without JavaScript.
  assert.match(read('data/wait-times.html'), /data-draw="nvc-pace"[^>]*>(at least|about) \d+ days<\/strong>/);
  const js = read('js/av-charts.js'), steps = js.slice(js.indexOf("dash.draw('steps'"), js.indexOf('// ---------- Interview letters'));
  assert.doesNotMatch(steps, /mean|average/i);
});

// The letter-drops section says when the last regular drop went out once, in
// the line above the charts; its notes are footnotes, and the quarter chart's
// footnote accounts for every member still waiting, bar or no bar.
test('the letter-drops section says the last drop once, with its notes as footnotes', () => {
  const html = read('data/dashboard.html');
  const sec = html.slice(html.indexOf('id="sec-letters"'), html.indexOf('id="sec-interviews"'));
  assert.equal((sec.match(/class="av-note"/g) || []).length, 0, 'no note paragraphs');
  assert.equal((sec.match(/data-field="last_drop"/g) || []).length, 0, 'the last drop is said once, by il-front');
  assert.ok(sec.includes('data-draw="il-front"'));
  assert.ok(!sec.includes('id="awaiting-card"') && !sec.includes('id="letter-wait-card"'));
  for (const [id, n] of [['letters-fn', 3], ['drops-fn', 1]])
    for (let i = 1; i <= n; i++) assert.ok(sec.includes(`id="${id}-${i}"`), `${id}-${i}`);
  for (const id of ['letters-fn-1', 'drops-fn-1']) assert.ok(sec.includes(`href="#${id}"`), `marker for ${id}`);
  assert.ok(sec.includes('data-draw="dq-wait-rest"'));
  assert.match(js, /dash\.draw\('dq-wait-rest'/);
});

// The service-center share collapses in April 2026 because USCIS moved the
// petitions, not because it decided them. The chart marks the move, and the
// dashboard card footnotes it, so nobody reads it as a collapse.
test('the petitions-waiting chart marks and explains the move to field offices', () => {
  const office = js.slice(js.indexOf("dash.draw('office'"), js.indexOf('// ---------- Family visas'));
  assert.match(office, /const MOVE = 'Apr\\u2013Jun 2026'/);
  assert.match(office, /USCIS moves petitions to field offices/);
  const html = read('data/dashboard.html'), at = html.indexOf('id="office-card"'), card = html.slice(at, html.indexOf('</ol>', at));
  assert.ok(card.includes('<sup><a href="#office-fn-1">1</a></sup>') && card.includes('id="office-fn-1"'));
  assert.ok(card.includes('href="/data/i130-us#od-queue-hd"'));
});

// Every member figure says how many cases it rests on, chart rows included.
test('the passport chart shows how many members each row rests on', () => {
  const p = js.slice(js.indexOf("dash.draw('passport'"), js.indexOf("dash.draw('airports'"));
  assert.match(p, /const many = d => `\$\{d\.n\} members`/);
  assert.equal((p.match(/\.text\(many\)/g) || []).length, 2, 'beside the name on a phone, under it otherwise');
  assert.doesNotMatch(p, /avg_days/, 'medians only');
});

// Chart titles say what is shown in words; a formula belongs in a footnote.
test('the denial rate chart has a plain title, with its formula as a footnote', () => {
  for (const [p, id] of [['data/dashboard.html', 'denial-card'], ['data/i130-us.html', 'od-chart-denials']]) {
    const html = read(p), at = html.indexOf(`id="${id}"`), card = html.slice(at, html.indexOf('</ol>', at));
    const h3 = card.match(/<h3[^>]*>([^<]*)<\/h3>/)[1];
    assert.match(h3, /^Share of I-130 decisions that were denials/, p);
    assert.doesNotMatch(h3, /÷|&#247;|\+/, `${p}: no formula in the title`);
    assert.ok(card.includes('<sup><a href="#denial-fn-1">1</a></sup>') && card.includes('id="denial-fn-1">Denial rate: denials divided by approvals plus denials'), p);
  }
});

// The chart says what it means for the reader, and names its dots on the first
// row so no key lookup is needed on wider screens.
test('the who-the-visa-is-for chart says member figures describe spouses', () => {
  for (const p of ['data/dashboard.html', 'data/tracker-vs-uscis.html'])
    assert.ok(read(p).includes('<h3>Member figures mostly describe husbands and wives</h3>'), p);
  const cats = js.slice(js.indexOf("dash.draw('cats'"), js.indexOf('// ---------- UK-born'));
  assert.match(cats, /names: \['of members', 'of all London'\]/);
  assert.match(js, /const named = o\.names && !narrow/);
});

// The dashboard draws live data. If it counted days to the day it was opened,
// its totals would move ahead of the saved pages, by a day each day.
test('the dashboard and the saved pages count days to the same date', async () => {
  const { stampCountDate } = await import('../scripts/data-snapshots/refresh.mjs');
  const dash = read('data/dashboard.html'), stamp = dash.match(/<main\b[^>]*\sdata-count-to="([^"]*)"/)[1];
  for (const p of ['data/wait-times.html', 'data/interview-letters.html'])
    assert.equal(fullSnap(p).as_of, stamp, `${p}: refresh every page together`);
  assert.equal(stampCountDate(dash, stamp), dash, 'the date in words matches');
  assert.match(stampCountDate(dash, '2027-01-04'), /datetime="2027-01-04">4 January 2027</);
  // The footnote on both pages gives the longest wait to that date.
  const first = snapOf('data/wait-times.html').awaiting_il.slice().sort((a, b) => a.dq_month.localeCompare(b.dq_month))[0];
  const days = Math.round((Date.parse(stamp) - Date.parse(first.oldest_dq)) / 864e5);
  for (const p of ['data/dashboard.html', 'data/wait-times.html']) {
    const note = words(read(p).match(/<li id="steps-fn-4">[\s\S]*?<\/li>/)[0]);
    assert.ok(note.includes(`no interview letter logged after ${days} days`) && note.includes(`as of ${longDay(stamp)}`), p);
  }
});

test('a day count uses the saved date unless the data is newer', () => {
  const js = read('js/av-charts.js'), src = js.match(/AV\.countDate = ([\s\S]*?);\nAV\.countTo/)[1];
  const countDate = new Function(`return ${src}`)();
  assert.equal(countDate('2026-12-30', '2027-01-15', ['2026-06-16']), '2026-12-30');
  assert.equal(countDate('2026-12-30', '2027-01-15', ['2027-01-05']), '2027-01-15', 'a later DQ or drop');
  assert.equal(countDate(undefined, '2026-12-30', []), '2026-12-30', 'saved pages have no stamp');
  assert.equal(countDate('2026-12-30', '2026-12-29', []), '2026-12-29', 'an older cached answer');
});

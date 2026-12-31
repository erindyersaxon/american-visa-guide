const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// /about/up-to-date is written at every deploy from dates the site already
// holds. These tests build it fresh, so the copy in the repository can be older.
const ROOT = path.join(__dirname, '..');
const PAGE = 'public/about/up-to-date.html';
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const lib = () => import('../scripts/freshness/build.mjs');
const words = (s) => s.split(/<[^>]*>/).join('').replace(/\s+/g, ' ').trim();
const part = (html, id) => { const i = html.indexOf(`<h2 id="${id}"`); assert.ok(i > 0, id); const j = html.indexOf('<h2 ', i + 4); return html.slice(i, j < 0 ? html.indexOf('<details', i) : j); };
const rows = (html) => [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].slice(1).map((r) => [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => words(c[1])));

// A small site: enough to change any one date.
const page = (title, reviewed) => `<main><h1>${title}</h1><p class="page-dates">Last reviewed <time datetime="${reviewed}">x</time></p></main>`;
function site(extra = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-'));
  const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); };
  for (const f of ['data/facts.json', PAGE, 'public/sitemap.xml']) put(f, read(f));
  for (const f of fs.readdirSync(path.join(ROOT, 'data/official-stats')).filter((n) => n.endsWith('.csv'))) put(`data/official-stats/${f}`, read(`data/official-stats/${f}`));
  for (const n of ['wait-times', 'interview-letters', 'escalations', 'interviews']) put(`public/data/${n}.html`, page(n, '2026-12-20') + '<script type="application/json" id="av-snapshot">{"as_of":"2026-12-21","data":{}}</script>');
  put('public/index.html', page('Welcome', '2026-12-22'));
  put('public/guide/nvc.html', page('Stage 2:<br>NVC &amp; more', '2026-12-08'));
  put('public/tools.html', page('Tools', '2026-12-10'));
  put('public/news/2026-12.html', page('News', '2026-01-01'));
  put('public/404.html', '<main><h1>Lost</h1></main>');
  put('public/search.html', '<main><h1>Search</h1></main>');
  for (const [f, text] of Object.entries(extra)) put(f, text);
  return root;
}

test('it lists every stored fee with its amount, source and check date', async () => {
  const { build } = await lib();
  const { money, longDate } = await import('../scripts/facts/values.mjs');
  const fees = Object.values(JSON.parse(read('data/facts.json'))).filter((f) => !f.sum);
  const html = part(build(ROOT).html, 'fees');
  assert.deepEqual(rows(html).map((r) => r.slice(1)), fees.map((f) => [money(f.amount, f.currency), longDate(f.checked)]));
  for (const f of fees) assert.ok(html.includes(`href="${f.source}"`), f.label);
});

test('official figures give the newest period in each record, and link a page that shows it', async () => {
  const { build } = await lib();
  const got = part(build(ROOT).html, 'figures');
  const last = (f) => read(`data/official-stats/${f}.csv`).trim().split(/\r?\n/).at(-1).split(',');
  const text = JSON.stringify(rows(got));
  const month = (iso) => new Date(`${iso}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  assert.ok(text.includes(month(last('london_issuances')[0])));
  assert.ok(text.includes(month(last('i130_monthly_all')[0])));
  assert.ok(text.includes(`September ${last('ohss_uk_born_by_year')[0]}`));
  for (const [, href] of got.matchAll(/href="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, 'public', `${href}.html`)), href);
  // A record can be newer than its page: then the page needs the new figures too.
  for (const [, href, period] of got.matchAll(/<td><a href="([^"]+)">[^<]*<\/a><\/td><td>([^<]*)<\/td>/g)) {
    const shown = words(read(`public${href}.html`).replace(/<details class="page-history[\s\S]*?<\/details>/, ''));
    const want = href.endsWith('uk-born') ? `fiscal year ${period.split(' ').at(-1)}` : period.split(' to ').at(-1);
    assert.ok(shown.includes(want), `${href} doesn't mention ${want}`);
  }
});

test('pages are grouped by section, with the oldest check and the date 60 days later', async () => {
  const { build } = await lib();
  const root = site();
  const html = build(root).html;
  const got = rows(part(html, 'pages'));
  assert.deepEqual(got.find((r) => r[0].startsWith('Guide')), ['Guide 1 page', '8 December 2026', '6 February 2027']);
  assert.deepEqual(got.find((r) => r[0].startsWith('Tools')), ['Tools 1 page', '10 December 2026', '8 February 2027']);
  assert.ok(!html.includes('1 January 2026'), 'news months are a record of their time');
  const next = [...part(html, 'pages').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => words(m[1]));
  assert.equal(next[0], 'Stage 2: NVC &amp; more, last checked 8 December 2026');
  assert.ok(next.some((n) => n.startsWith('Homepage,')));
  assert.match(words(part(html, 'glance')), /Pages: the oldest check is 8 December 2026/);
});

test('the glance says so when fees were checked on different days', async () => {
  const { build } = await lib();
  const facts = JSON.parse(read('data/facts.json'));
  const n = Object.values(facts).filter((f) => !f.sum).length;
  Object.values(facts)[0].checked = '2026-11-02';
  const html = build(site({ 'data/facts.json': JSON.stringify(facts) })).html;
  assert.ok(words(part(html, 'glance')).includes(`Fees: all ${n} checked since 2 November 2026.`));
});

test('a page or figure with no date stops the build and is named', async () => {
  const { build } = await lib();
  assert.throws(() => build(site({ 'public/guide/new.html': '<main><h1>New</h1></main>' })), /guide\/new\.html.*Last reviewed/);
  assert.throws(() => build(site({ 'public/data/interviews.html': page('x', '2026-12-20') })), /data\/interviews\.html.*snapshot/);
  const facts = JSON.parse(read('data/facts.json')); delete Object.values(facts)[0].checked;
  assert.throws(() => build(site({ 'data/facts.json': JSON.stringify(facts) })), /I-130 online fee.*checked/);
});

test('its own date, and the sitemap, follow the newest date it shows', async () => {
  const { build } = await lib();
  const { html, sitemap } = build(site({ 'public/life/tax.html': page('Tax', '2027-03-04') }));
  assert.match(html, /Last updated <time datetime="2027-03-04">4 March 2027<\/time>/);
  assert.match(sitemap, /about\/up-to-date<\/loc>\s*<lastmod>2027-03-04</);
  assert.equal(build(ROOT).html, build(ROOT).html);
});

test('every deploy writes the page before the search index', () => {
  const cmd = JSON.parse(read('vercel.json')).buildCommand;
  assert.ok(cmd.includes('scripts/freshness/build.mjs') && cmd.indexOf('freshness/build') < cmd.indexOf('build-search'));
});

test('the page is linked from the footer, About and the editorial policy', () => {
  for (const f of ['public/js/nav.js', 'public/about.html', 'public/about/editorial-policy.html']) assert.ok(read(f).includes('href="/about/up-to-date"'), f);
});

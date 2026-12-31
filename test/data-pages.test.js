// The /data section: a landing page plus six topic pages
// (docs/superpowers/specs/2026-11-26-data-section-split-design.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');

test('the data page loads the shared scripts and keeps no inline data script', () => {
  const html = read('data.html');
  assert.match(html, /\/js\/data-status\.js\?v=/);
  assert.match(html, /\/js\/data-pages\.js\?v=/);
  assert.doesNotMatch(html, /<script type="module">/);
  assert.doesNotMatch(html, /function fromApiData/);
});

test('the shared data script carries no usernames in its fallback', () => {
  const js = read('js/data-pages.js');
  assert.doesNotMatch(js, /\b(user_?name|reddit_?name|discord_?name|display_?name)\b/i);
});

test('the shared data script uses the status line and marks fallback figures', () => {
  const js = read('js/data-pages.js');
  assert.match(js, /AVGDataStatus\.statusLine/);
  assert.match(js, /These are the last figures the site could load\./);
  // A window typed into the fallback would expire without anyone noticing.
  assert.doesNotMatch(js, /estimated_next_window: *['"]/);
  // Only the landing page's status line is left; the charts draw from av-charts.js.
  assert.doesNotMatch(js, /function render(Banner|Metrics|Pipeline|DropTable|Awaiting|Outcomes|Passport|Source)\b/, 'no renderers for elements no page has');
  for (const id of ['il-banner', 'drops-tbody', 'backlog-tbody', 'o-approved', 'pp-pickup', 'data-notice']) assert.ok(!js.includes(`'${id}'`), id);
  assert.match(read('data.html'), /id="data-status"/, 'the landing page keeps the element the script fills');
});

const fileFor = (url) => url.slice(1) + '.html';
const MEMBER = ['/data/interview-letters', '/data/wait-times', '/data/interviews'];
const OFFICIAL = ['/data/i130-us', '/data/family-visas', '/data/tracker-vs-uscis'];
// Escalations is a member page built from Discord posts, so it sits in the
// member group but isn't in MEMBER (no tracker snapshot).
const ORDER = ['/data', ...MEMBER, '/data/escalations', ...OFFICIAL];

function checkTopicPage(url, kind) {
  const html = read(fileFor(url));
  assert.match(html, /<html lang="en-US"/, `${url}: lang`);
  assert.match(html, /section-nav\.js\?v=[^"]*" data-section="data"/, `${url}: sidebar`);
  assert.match(html, /<body[^>]*class="[^"]*\bhas-snav\b/, `${url}: has-snav`);
  assert.match(html, /class="avg-crumbs"[\s\S]*?href="\/data"/, `${url}: breadcrumb to /data`);
  const tag = kind !== 'official' ? /class="dsx-tag dsx-tag--members"[^>]*>[\s\S]*?From members/ : /class="dsx-tag dsx-tag--official"[^>]*>[\s\S]*?From official reports/;
  assert.match(html, tag, `${url}: group tag`);
  assert.match(html, kind === 'members' ? /class="dsx-source" data-live/ : /class="dsx-source">[^<]+</, `${url}: source line`);
  // kind 'members-static': member data that doesn't load live, so a plain source line
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${url}: one h1`);
  assert.match(html, /<main data-pagefind-body/, `${url}: searchable`);
  // previous / next follow the sidebar order
  const i = ORDER.indexOf(url);
  assert.match(html, new RegExp(`class="stage-prevnext"[\\s\\S]*?class="prev" href="${ORDER[i - 1]}"`), `${url}: prev`);
  if (ORDER[i + 1]) assert.match(html, new RegExp(`class="next" href="${ORDER[i + 1]}"`), `${url}: next`);
}

for (const url of MEMBER) test(`${url} is a member page`, () => checkTopicPage(url, 'members-static'));
test('/data/escalations is a member page', () => checkTopicPage('/data/escalations', 'members-static'));

test('member pages hold the sections moved from /data', () => {
  const has = (url, ids) => { const h = read(fileFor(url)); for (const id of ids) assert.match(h, new RegExp(`id="${id}"`), `${url} #${id}`); };
  has('/data/interview-letters', ['il-banner', 'drops-hd', 'drops-card', 'drops-tbody', 'backlog-hd', 'awaiting-card', 'bk-note']);
  has('/data/wait-times', ['pipeline-hd', 'phases-hd', 'phase-cards', 'calculator', 'calc-hd', 'passport-result']);
  has('/data/interviews', ['outcomes-hd', 'outcomes-card', 'passport-hd', 'passport-card', 'airports-hd', 'airports-card']);
  assert.match(read('data/wait-times.html'), /\/js\/data-calculator\.js\?v=/);
  // Member pages draw from a dated snapshot, not the live API.
  for (const url of MEMBER) {
    const h = read(fileFor(url));
    assert.match(h, /\/js\/av-charts\.js\?v=/, `${url}: chart script`);
    assert.match(h, /id="av-snapshot"/, `${url}: snapshot`);
    assert.doesNotMatch(h, /\/js\/data-pages\.js|\/js\/data-status\.js|\/js\/phase-cards\.js|data-live/, `${url}: no live scripts`);
  }
});

test('the official pages draw with the shared chart script, and the old one is gone', () => {
  assert.ok(!fs.existsSync(path.join(PUBLIC, 'js/official-data-charts.js')), 'official-data-charts.js retired');
  for (const url of ['/data/i130-us', '/data/family-visas', '/data/uk-born']) {
    const h = read(fileFor(url));
    assert.match(h, /\/js\/av-charts\.js\?v=/, `${url}: av-charts.js`);
    assert.match(h, /id="av-snapshot"/, `${url}: snapshot`);
    assert.doesNotMatch(h, /official-data-charts|class="od-(chart|figure|legend)"|--viz-s[12]/, `${url}: no old chart markup`);
  }
});

test('the London table matches the collected State Department file', () => {
  const csv = fs.readFileSync(path.join(__dirname, '..', 'data/official-stats/london_issuances.csv'), 'utf8').trim().split('\n').slice(1);
  const html = read('data/family-visas.html');
  const table = html.slice(html.indexOf('id="od-london-table"'));
  const rows = [...table.matchAll(/<tr><th[^>]*>([A-Z][a-z]+ \d{4})<\/th><td[^>]*>([\d,]+)<\/td>/g)].slice(0, csv.length);
  assert.equal(rows.length, csv.length, 'one row per month');
  csv.forEach((line, i) => {
    const [month, , , spouse] = line.split(',');
    const label = new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    assert.equal(rows[i][1], label, `row ${i} month`);
    assert.equal(Number(rows[i][2].replace(/,/g, '')), Number(spouse), `${label} spouse visas`);
  });
});

for (const url of ['/data/i130-us', '/data/family-visas']) test(`${url} is an official page`, () => checkTopicPage(url, 'official'));

test('official pages hold the sections moved from /data', () => {
  const has = (url, ids) => { const h = read(fileFor(url)); for (const id of ids) assert.match(h, new RegExp(`id="${id}"`), `${url} #${id}`); };
  has('/data/i130-us', ['official-data', 'official-hd', 'od-chart-approvals', 'od-chart-denials', 'od-ir-table', 'od-ir-cap', 'od-fp-table', 'od-fp-cap', 'od-chart-queue', 'od-queue-table', 'od-queue-cap']);
  has('/data/family-visas', ['od-london-table', 'od-london-cap', 'od-chart-london', 'od-chart-visas', 'od-iv-table', 'od-iv-cap']);
  has('/data/uk-born', ['od-chart-uk', 'od-chart-class', 'od-uk-table', 'od-class-table', 'od-state-table', 'od-route-table', 'od-relationship-table']);
});

test('the category table gives counts and shares from the DHS file, and the chart names what it compares', () => {
  const html = read('data/uk-born.html');
  const csv = fs.readFileSync(path.join(__dirname, '..', 'data/official-stats/ohss_uk_born_by_class.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.match(/^(.*),(\d+),(\d+)$/).slice(1));
  const names = { 'Immediate relatives of U.S. citizens': 'Spouses, parents and children of US citizens (immediate relatives)', 'Family-sponsored preferences': 'Other family of citizens and green card holders (F1 to F4)',
    'Employment-based preferences': 'Through a job (employment-based)', Diversity: 'Diversity visa lottery', 'Refugees and asylees': 'Refugees and asylees', Other: 'Other routes' };
  const total = { uk: 9020, all: 1364090 };
  const pct = (a, t) => { const p = 100 * a / t; return p >= 10 ? String(Math.round(p)) : String(+p.toFixed(1)); };
  const snap = JSON.parse(html.match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]).data.uk_categories;
  const t = html.slice(html.indexOf('id="od-class-table"'), html.indexOf('</table>', html.indexOf('id="od-class-table"')));
  for (const [k, uk, all] of csv) {
    const cells = [`${(+uk).toLocaleString('en-US')} (${pct(uk, total.uk)}%)`, `${(+all).toLocaleString('en-US')} (${pct(all, total.all)}%)`];
    assert.ok(t.includes(`<th scope="row">${names[k]}</th><td class="num" data-label="UK-born">${cells[0]}</td><td class="num" data-label="All countries">${cells[1]}</td>`), `${k}: ${cells}`);
    const s = snap.find(r => r.category === names[k]);
    assert.deepEqual([s.share_uk_born_pct, s.share_everyone_pct], [pct(uk, total.uk), pct(all, total.all)], k);
  }
  assert.match(t, /<th scope="row">Total<\/th><td[^>]*>9,020<\/td><td[^>]*>1,364,090<\/td>/);
  for (const page of ['data/uk-born.html', 'data/dashboard.html']) assert.doesNotMatch(read(page), /<\/i>Everyone<|UK-born against everyone|Share of everyone/, page);
});

test('the consular and AOS tables match the DHS files, share included', () => {
  const html = read('data/uk-born.html');
  const csv = (f) => fs.readFileSync(path.join(__dirname, '..', 'data/official-stats', f), 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
  const body = (id) => { const t = html.slice(html.indexOf(`id="${id}"`)); return [...t.slice(0, t.indexOf('</tbody>')).matchAll(/<tr><th scope="row">([^<]+)<\/th>(.*?)<\/tr>/g)].map(m => [m[1], ...[...m[2].matchAll(/>([\d,]+(?: \(\d+%\))?%?)<\/td>/g)].map(c => c[1].replace(/,/g, ''))]); };
  const share = (a, b) => Math.round(100 * a / (+a + +b)) + '%';
  // Each share sits beside the count it describes, so a row reads without the chart.
  const both = (a, b) => { const p = Math.round(100 * a / (+a + +b)); return [`${a} (${p}%)`, `${b} (${100 - p}%)`]; };
  assert.deepEqual(body('od-route-table'), csv('ohss_route_uk_born.csv').map(([y, a, b, c, d]) => [y, ...both(a, b), share(c, d)]));
  const names = { spouses: 'Spouses of US citizens', children: 'Children of US citizens', parents: 'Parents of US citizens', family_preference: 'Family preference (F1 to F4)' };
  assert.deepEqual(body('od-relationship-table'), csv('ohss_route_by_relationship.csv').filter(r => r[0] === '2025').map(([, k, a, b]) => [names[k], ...both(a, b)]));
  assert.doesNotMatch(html, /Visa share/, 'say whose share, and of what');
  assert.match(html, /does not show how many pending I-130s/);
});

test('/data/tracker-vs-uscis is an official page', () => checkTopicPage('/data/tracker-vs-uscis', 'official'));

test('comparison page shows members only as quarterly counts and medians', () => {
  const html = read('data/tracker-vs-uscis.html');
  const snap = JSON.parse(html.match(/<script type="application\/json" id="av-snapshot">([\s\S]*?)<\/script>/)[1]);
  assert.doesNotMatch(html, /const PTS = /, 'no per-member waits on the page');
  const q = snap.data.tracker_quarters;
  for (const r of q) assert.deepEqual(Object.keys(r).sort(), ['median_months', 'members', 'p25_months', 'p75_months', 'quarter_start']);
  for (const r of q) for (const k of ['p25_months', 'p75_months']) assert.equal(r[k] === null, r.members < 10, `${r.quarter_start} ${k}`);
  assert.equal(q.reduce((n, r) => n + r.members, 0), 193);
});

test('comparison page keeps the agreed heading and quarter table', () => {
  const html = read('data/tracker-vs-uscis.html');
  assert.match(html, /London member approvals and nationwide USCIS completions/);
  assert.match(html, /id="table-quarters"/);
  assert.match(html, /cdnjs\.cloudflare\.com\/ajax\/libs\/d3\/7\.8\.5\/d3\.min\.js/);
  assert.doesNotMatch(html, /#2a78d6|#eb6834/i, 'artifact palette replaced by section colours');
});

test('no page gives a state or airport count below 5', () => {
  const snapOf = rel => JSON.parse(read(rel).match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]).data;
  for (const r of snapOf('data/tracker-vs-uscis.html').state_shares) assert.ok(r.members === null || r.members >= 5, r.state);
  for (const r of snapOf('data/interviews.html').entry_airports) assert.ok(r.other || r.members >= 5, r.airport);
  // The green card and SSN rows hold day counts only: no states, no dates.
  const rows = read('life/community.html').match(/const TL_DATA = \[([\s\S]*?)\];/)[1];
  assert.doesNotMatch(rows, /state|entry|\d{4}-\d{2}/);
});

// Old links like /data#calculator are forwarded by js/data-anchors.js.
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const SHELL = new Set(['nav-placeholder', 'main-content', 'page-title', 'footer-placeholder', 'data-notice', 'av-snapshot', 'page-history']);
const anchorsJs = read('js/data-anchors.js');
const MOVED = Object.fromEntries([...anchorsJs.matchAll(/'([a-z0-9-]+)': '(\/data\/[a-z0-9-]+)(#[a-z0-9-]+)?'/g)].map((m) => [m[1], m[2]]));
// Where each old id lands: the same id, or the heading that replaced a retired card.
const TARGET = Object.fromEntries([...anchorsJs.matchAll(/'([a-z0-9-]+)': '(\/data\/[a-z0-9-]+)(?:#([a-z0-9-]+))?'/g)].map((m) => [m[1], m[3] || m[1]]));

test('the anchor map is loaded in the head of the landing page only', () => {
  const hub = read('data.html');
  assert.ok(hub.indexOf('/js/data-anchors.js') > 0 && hub.indexOf('/js/data-anchors.js') < hub.indexOf('</head>'));
  for (const url of [...MEMBER, ...OFFICIAL]) assert.ok(!read(fileFor(url)).includes('data-anchors.js'), url);
});

test('every moved anchor exists on its new page, and not on the landing page', () => {
  assert.ok(Object.keys(MOVED).length >= 50, 'map parsed');
  const hubIds = ids(read('data.html'));
  for (const [id, url] of Object.entries(MOVED)) {
    assert.ok(ids(read(fileFor(url))).has(TARGET[id]), `${url} is missing #${TARGET[id]} (for old #${id})`);
    assert.ok(!hubIds.has(id), `#${id} is still on the landing page, so the redirect would hide it`);
  }
});

test('no id appears on two data pages', () => {
  const seen = new Map();
  for (const url of ORDER) {
    for (const id of ids(read(fileFor(url)))) {
      if (SHELL.has(id)) continue;
      assert.ok(!seen.has(id), `#${id} is on both ${seen.get(id)} and ${url}`);
      seen.set(id, url);
    }
  }
});

test('no link on the site points at a moved anchor on /data', () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ['pagefind', '_design-preview'].includes(e.name) ? [] : walk(p);
    return /\.(html|js)$/.test(e.name) && e.name !== 'data-anchors.js' ? [p] : [];
  });
  for (const file of walk(PUBLIC)) {
    for (const m of fs.readFileSync(file, 'utf8').matchAll(/\/data#([a-z0-9-]+)/g)) {
      assert.ok(!MOVED[m[1]], `${path.relative(PUBLIC, file)} links /data#${m[1]}; use ${MOVED[m[1]]}#${m[1]}`);
    }
  }
});

test('the landing page matches the approved copy', () => {
  const html = read('data.html');
  assert.match(html, /<html lang="en-US"/);
  assert.match(html, /<h1[^>]*>London family visa data<\/h1>/);
  assert.match(html, /From members' own timelines, and from official reports by USCIS, the State Department and the Department of Homeland Security \(DHS\)\./);
  assert.match(html, /This section is updated as members share dates\./);
  assert.match(html, /What members report/);
  assert.match(html, /What the official figures say/);
  assert.match(html, /<p class="dsx-status" id="data-status" role="status">/);
  assert.match(html, /section-nav\.js\?v=[^"]*" data-section="data"/);
  assert.match(html, /<main data-pagefind-body/);
  for (const url of [...MEMBER, ...OFFICIAL]) assert.match(html, new RegExp(`href="${url}"`), url);
  assert.doesNotMatch(html, /design preview|dm-preview-flag/i);
});

test('every data page is in the sitemap', () => {
  const sitemap = read('sitemap.xml');
  for (const url of ORDER) assert.ok(sitemap.includes(`<loc>https://www.americanvisaguide.com${url}</loc>`), url);
});

test('final review: chart colour tokens are defined for every page, not only #official-data', () => {
  const css = read('css/data-section.css');
  assert.match(css, /:root \{[^}]*--official: #7A4A12;[^}]*--official-secondary: var\(--color-border-strong\);/);
  assert.doesNotMatch(css, /--viz-s[12]/, 'the old blue and orange chart colours are gone');
});

test('final review: each official chart container has a text summary', () => {
  for (const [file, id] of [['data/i130-us.html', 'od-chart-approvals'], ['data/i130-us.html', 'od-chart-denials'], ['data/i130-us.html', 'od-chart-queue'],
    ['data/family-visas.html', 'od-chart-london'], ['data/family-visas.html', 'od-chart-trend'], ['data/family-visas.html', 'od-chart-visas'],
    ['data/uk-born.html', 'od-chart-uk'], ['data/uk-born.html', 'od-chart-class']]) {
    // The card's chart is the first data-draw after its id; it carries the page's own summary.
    const h = read(file), i = h.indexOf(`id="${id}"`);
    assert.ok(i > 0, `${file} #${id}`);
    const chart = h.slice(i).match(/<div class="av-chart[^>]*>/)[0];
    assert.match(chart, /data-aria="[^"]{30,}"/, `${file} #${id} has a text summary`);
  }
});

test('final review: the topic pages\' skip link shows when focused', () => {
  // T6: the topic pages use the site's shared skip link, which nav.css slides into view on focus.
  const dir = path.join(PUBLIC, 'data');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.html'))) {
    assert.match(read(`data/${f}`), /<a href="#main-content" class="skip-link">/, f);
  }
  assert.match(read('css/nav.css'), /\.skip-link:focus\s*\{[^}]*transform:\s*translateY\(0\)/);
});

test('final review: member pages count days ago the same way as the status line', () => {
  // data-status.js does the counting; the page script leaves it alone.
  assert.match(read('js/data-status.js'), /function daysSince\(/);
  assert.doesNotMatch(read('js/data-pages.js'), /Date\.now\(\) - |getTime\(\) - /);
});

// Design critique, 26 Nov 2026: one name for interview letters, one heading style.
test('critique: the letters page badge uses the landing status line\'s words', () => {
  const js = read('js/data-status.js');
  for (const lead of ['No new interview letters yet.', 'Letters could go out any day.', 'Letters may go out soon.', 'No letters expected yet.']) {
    assert.match(js, new RegExp(`lead: '${lead.replace('.', '\\.')}'`), lead);
  }
  assert.doesNotMatch(js + read('js/data-pages.js'), /IL Drop (Delayed|Range)/);
});

test('critique: interview letters are named the same way across the section', () => {
  const hub = read('data.html');
  assert.match(hub, />See every interview letter drop</);
  assert.match(hub, /Documentarily Qualified \(DQ\), meaning NVC had accepted all its documents[\s\S]*The drop before it, on 14 July 2026, reached DQ dates up to 14 April 2026\./, 'no-JS status text has the cut-off');
  const letters = read('data/interview-letters.html');
  assert.match(letters, /No letter logged from London&#8217;s regular queue for/);
  assert.match(letters, /Documentarily Qualified \(DQ\)/);
  assert.ok(letters.indexOf('Documentarily Qualified (DQ)') < letters.indexOf('data-draw="drops"'), 'DQ spelled out before the drops chart');
});

test('critique: section headings use sentence case and the menu\'s words', () => {
  const heads = (f) => [...read(f).matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1].trim());
  assert.deepEqual(heads('data/interview-letters.html'), ['Interview letter history', 'Interview letters and missing updates', 'Notes']);
  assert.deepEqual(heads('data/wait-times.html'), ['Where each stage stands', 'Wait times by phase', 'Timeline calculator']);
  assert.deepEqual(heads('data/interviews.html'), ['Interview outcomes', 'Passport return times', 'Where members entered the US', 'Green card and SSN after you arrive']);
  assert.match(read('data/wait-times.html'), />DQ to interview</);
  assert.match(read('data/wait-times.html'), />Interview to passport</);
});

test('critique: topic page headings use the landing page\'s heading style', () => {
  const css = read('css/data-section.css');
  const rule = css.match(/\.dsx-h1\s*\{([^}]*)\}/)[1];
  assert.match(rule, /font-family: var\(--font-body\)/);
  assert.match(rule, /clamp\(32px,\s*7vw,\s*52px\)/);
  assert.doesNotMatch(rule, /Georgia/);
});

test('a median from fewer than 10 cases carries a "few cases" label, as the methodology says', () => {
  const text = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  let found = 0;
  for (const [page, col] of [['data/interviews.html', 'Members'], ['data/escalations.html', 'Approvals']]) {
    for (const [table] of read(page).matchAll(/<table[\s\S]*?<\/table>/g)) {
      const heads = [...table.matchAll(/<th\b(?! scope="row")[^>]*>([\s\S]*?)<\/th>/g)].map((m) => text(m[1]));
      const n = heads.indexOf(col);
      if (n < 0 || !heads.some((h) => /^(Median|Typical wait)/.test(h))) continue;
      for (const [, row] of table.split('<tbody>')[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
        const cells = [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((m) => text(m[1]));
        assert.equal(/\(few cases\)/.test(cells[0]), Number(cells[n]) < 10, `${page}: ${cells[0]}, ${cells[n]} cases`);
        const mid = heads.indexOf('Middle half');
        if (mid > 0) assert.equal(cells[mid] === 'Not shown', Number(cells[n]) < 10, `${page}: ${cells[0]}, middle half`);
        found++;
      }
    }
  }
  assert.ok(found >= 10, `checked ${found} rows`);
  const rule = text(read('data/methodology.html').match(/<li><strong>Small samples\.<\/strong>[\s\S]*?<\/li>/)[0]);
  assert.match(rule, /I sometimes show a median from fewer than 10 cases/);
  assert.match(rule, /number of cases/);
  assert.match(rule, /few cases/);
});

test('the members and USCIS comparison explains the split from official figures, and marks what is our guess', () => {
  const rows = (f) => fs.readFileSync(path.join(__dirname, '..', 'data/official-stats', f), 'utf8').trim().split(/\r?\n/).map(l => l.split(','));
  const html = read('data/tracker-vs-uscis.html');
  const s = html.slice(html.indexOf('<section id="waits">'), html.indexOf('</section>', html.indexOf('<section id="waits">')));
  const F = n => n.toLocaleString('en-US');
  const ir = rows('ir_quarterly.csv'), col = k => ir[0].indexOf(k);
  const q = k => ir.find(r => r[0] === k), decided = r => +r[col('ir_approved')] + +r[col('ir_denied')];
  for (const k of ['FY26Q2', 'FY26Q3', 'FY26Q4']) {
    const r = q(k);
    for (const v of [F(decided(r)), F(+r[col('ir_pending')]), (+r[col('ir_median_months')]).toFixed(1) + ' months']) assert.ok(s.includes(`>${v}</td>`), `${k}: ${v}`);
  }
  assert.ok(s.includes(`${Math.round(100 - 100 * decided(q('FY26Q4')) / decided(q('FY26Q2')))}% fewer`));
  // Immediate relatives only: family preference petitions are not in the USCIS median.
  const d = rows('ohss_route_by_relationship.csv').filter(r => r[0] === '2025' && r[1] !== 'family_preference');
  const visa = d.reduce((n, r) => n + +r[2], 0), adj = d.reduce((n, r) => n + +r[3], 0);
  const p = Math.round(100 * adj / (visa + adj));
  assert.ok(s.includes(`${p}% were already in the US`) && s.includes(`${100 - p}% came on an immigrant visa`), `${p}%`);
  assert.match(s, /K-1/, 'why the green card shares are not the petition shares');
  assert.match(s, /can&rsquo;t confirm/);
  assert.match(s, /uscis\.gov\/green-card\/green-card-processes-and-procedures\/concurrent-filing-of-form-i-485/);
  assert.match(s, /href="\/data\/how-long"/);
});

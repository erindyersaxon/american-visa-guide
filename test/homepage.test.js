const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('public/index.html');
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

test('the headline is the agreed one, with no eyebrow above it', () => {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.equal(text(h1), 'UK to US family visas, in nine stages.');
  assert.doesNotMatch(html, /US EMBASSY LONDON · FAMILY IMMIGRANT VISAS/i);
  assert.doesNotMatch(h1, /<em|<i\b/);
});

// Option B (Erin, 23 December 2026): the reader's own situation comes first.
// Since 29 December 2026 (Erin) one list holds both the situation and its stage.
test('one list covers all nine stages, each starting with the reader\'s situation', () => {
  assert.equal((html.match(/Where are you in the process\?/g) || []).length, 1);
  const list = html.match(/<ol class="sits"[^>]*>([\s\S]*?)<\/ol>/)[1];
  const items = [...list.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><span class="sit__stage">Stage (\d): ([^<]+)<\/span>/g)];
  assert.equal(items.length, list.match(/<li>/g).length);
  assert.deepEqual(items.map((m) => [m[3], m[2], m[1]]), [
    ['1', 'Just starting', '/guide/i130'],
    ['2', 'I-130 approved, NVC emailed me', '/guide/nvc'],
    ['3', 'Documents accepted (DQ), waiting for a letter', '/guide/waiting'],
    ['4', 'My interview letter arrived', '/guide/interview-letter'],
    ['5', 'Booking my medical', '/guide/medical'],
    ['6', 'I have an interview date', '/guide/interview'],
    ['7', 'My interview is done', '/guide/after-interview'],
    ['8', 'Visa in my passport', '/guide/before-you-leave'],
    ['9', 'Flying soon, or just landed', '/guide/us-entry'],
  ]);
  // Both 221(g) situations stay one tap away.
  assert.match(list, /href="\/guide\/interview\/reinterview">Called back after a 221\(g\)\?/);
  assert.match(list, /href="\/guide\/after-interview\/221g">Handed a 221\(g\)\?/);
  assert.match(html, /href="\/guide\/other-embassies"/);
});

test('the stages come before the phase durations, which link to the forecast', () => {
  const at = (id) => html.indexOf(`id="${id}"`);
  assert.ok(at('stages-title') < at('data-title'));
  assert.ok(at('data-title') < at('news-hd'));
  assert.match(html, /id="data-title"[\s\S]*?href="\/data\/how-long"/);
  assert.match(html, />Add your dates<\/a>/);
});

test('the phase band matches the forecast page', () => {
  const hl = read('public/data/how-long.html');
  const section = hl.slice(hl.indexOf('id="phases"'), hl.indexOf('id="scenarios"'));
  const want = section.match(/<tr>[\s\S]*?<\/tr>/g).slice(1, 4).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1])).slice(0, 2).reverse());
  const band = html.slice(html.indexOf('class="phase-table"'), html.indexOf('</table>', html.indexOf('class="phase-table"')));
  const got = band.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td(?! class="phase-bar-cell")[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1])));
  assert.deepEqual(got, want);
  // Each kind of date matches the same kind on the forecast page.
  const date = (label) => hl.match(new RegExp(`Last ${label} <time datetime="([^"]+)">`))[1];
  // News items carry their own dates.
  const own = html.replace(/<!-- news list:[\s\S]*?<!-- \/news list -->/, '');
  const dates = [...own.matchAll(/(reviewed|updated) <time datetime="([^"]+)">/gi)];
  assert.equal(dates.length, own.match(/<time datetime=/g).length);
  // The page's own "Last updated" can be newer, because a layout change moves it.
  const [pageUpdated] = own.match(/(?<=Last updated <time datetime=")[^"]+/);
  assert.ok(pageUpdated >= date('updated'), 'the homepage is at least as new as the forecast');
  for (const [, label, iso] of dates.filter((m) => m[2] !== pageUpdated)) assert.equal(iso, date(label.toLowerCase()), label);
  assert.match(own, new RegExp(`class="phase-note">[^<]*<time datetime="${date('updated')}">`));
});

test('the search box sits under the banner and searches the whole site', () => {
  const banner = html.indexOf('class="tg-banner"');
  const search = html.indexOf('class="home-search"');
  assert.ok(banner > -1 && search > banner, 'search after the banner');
  const form = html.match(/<form class="home-search"[^>]*>([\s\S]*?)<\/form>/);
  assert.ok(form, 'search form');
  assert.match(form[0], /action="\/search"/);
  assert.match(form[1], /<label[^>]*for="home-q"/);
  assert.match(form[1], /<input id="home-q" name="q" type="search"/);
  const quick = [...html.matchAll(/<ul class="home-quick"[^>]*>([\s\S]*?)<\/ul>/g)].map((m) => m[1]).join('');
  for (const [, href] of quick.matchAll(/href="([^"]+)"/g)) {
    const [url, id] = href.split('#');
    const file = path.join(ROOT, 'public', url.slice(1) + '.html');
    assert.ok(fs.existsSync(file), `${href} exists`);
    if (id) assert.ok(fs.readFileSync(file, 'utf8').includes(`id="${id}"`), `${href} has its section`);
  }
});

test('the full banner opens the homepage only, and the route has a mark for each stage', () => {
  assert.match(html, /<html[^>]*class="has-masthead"/);
  const banner = html.match(/<header class="tg-banner">([\s\S]*?)<\/header>/)[1];
  assert.match(banner, /role="img" aria-label="Erin’s American Visa Guide"/);
  const nav = fs.readFileSync(path.join(ROOT, 'public/js/nav.js'), 'utf8');
  for (const markup of [banner, nav]) {
    const route = markup.match(/class="route-line[^>]*>(.*?)<\/span>/)[1];
    assert.equal(route.match(/<b>/g).length, 9);
  }
  const others = fs.readdirSync(path.join(ROOT, 'public'), { recursive: true })
    .filter((f) => f.endsWith('.html') && f !== 'index.html');
  for (const f of others) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'public', f), 'utf8'), /has-masthead/, f);
});

// The stage list is the smooth path. These four are for when it isn't.
test('the problems list follows the stages and covers delays, cancellations and refusals', () => {
  const at = (id) => html.indexOf(`id="${id}"`);
  assert.ok(at('stages-title') < at('problem-title') && at('problem-title') < at('data-title'));
  const list = html.slice(at('problem-title')).match(/<ul class="home-quick"[^>]*>([\s\S]*?)<\/ul>/)[1];
  assert.deepEqual([...list.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), [
    '/guide/delayed-i130',
    '/guide/interview-letter#canceled-or-moved',
    '/guide/after-interview/221g',
    '/public-charge/refused',
  ]);
});

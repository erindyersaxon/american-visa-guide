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

test('one list covers all nine stages', () => {
  assert.equal((html.match(/Where are you in the process\?/g) || []).length, 1);
  const titles = [...html.match(/<ol class="home-stages">([\s\S]*?)<\/ol>/)[1].matchAll(/<a href="([^"]+)"><span class="sr-only">[^<]*<\/span>([^<]+)</g)]
    .map((m) => [m[1], m[2]]);
  assert.deepEqual(titles.map((t) => t[1]), ['USCIS / I-130', 'National Visa Center (NVC)',
    'Waiting for the interview letter', 'Interview letter (IL) received', 'Medical exam', 'Embassy interview',
    'After the interview', 'Before you leave the UK', 'US entry']);
});

// Option B (Erin, 23 December 2026): the reader's own situation comes first.
test('nine situations come first, each naming its stage', () => {
  const list = html.match(/<ul class="sits"[^>]*>([\s\S]*?)<\/ul>/)[1];
  const items = [...list.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><span class="sit__stage">Stage (\d): ([^<]+)<\/span><\/li>/g)];
  assert.deepEqual(items.map((m) => [m[2], m[1]]), [
    ['Just starting', '/guide'],
    ['I-130 approved, NVC emailed me', '/guide/nvc'],
    ['DQ’d, waiting for a letter', '/guide/waiting'],
    ['My interview letter arrived', '/guide/interview-letter'],
    ['I have an interview date', '/guide/interview#action-list-title'],
    ['I have been called back after a 221(g)', '/guide/interview/reinterview'],
    ['I was handed a 221(g)', '/guide/after-interview/221g'],
    ['Visa in my passport', '/guide/before-you-leave'],
    ['Just landed', '/life'],
  ]);
  for (const [, , , n, name] of items)
    assert.ok(html.includes(`<span class="sr-only">Stage ${n}: </span>${name}</a>`), `Stage ${n} is named as in the stage list`);
  assert.ok(html.indexOf('class="sits"') < html.indexOf('class="home-stages"'));
});

test('phase durations come before the community week, and link to the forecast', () => {
  const at = (id) => html.indexOf(`id="${id}"`);
  assert.ok(at('stages-title') < at('data-title'));
  assert.ok(at('data-title') < at('week-hd'));
  assert.match(html, /id="data-title"[\s\S]*?href="\/data\/how-long"/);
  assert.match(html, /This week in the community/);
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
  for (const [, label, iso] of dates) assert.equal(iso, date(label.toLowerCase()), label);
});

test('community dates are written the US way', () => {
  assert.doesNotMatch(html, /en-GB/);
  assert.match(html, /toLocaleDateString\('en-US'/);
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
  for (const [, href] of html.match(/<ul class="home-quick"[^>]*>([\s\S]*?)<\/ul>/)[1].matchAll(/href="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', href.slice(1) + '.html')), `${href} exists`);
  }
});

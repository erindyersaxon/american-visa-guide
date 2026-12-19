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

test('one route list covers all nine stages', () => {
  assert.equal((html.match(/class="route-stop"/g) || []).length, 9);
  assert.equal((html.match(/Where are you in the process\?/g) || []).length, 1);
  assert.doesNotMatch(html, /home-routes__group/);
  const titles = [...html.matchAll(/class="route-stop__title" href="([^"]+)">(?:<span class="sr-only">[^<]*<\/span>)?([^<]+)</g)]
    .map((m) => [m[1], m[2]]);
  assert.deepEqual(titles.map((t) => t[1]), ['USCIS / I-130', 'National Visa Center (NVC)',
    'Waiting for the interview letter', 'Interview letter (IL) received', 'Medical exam', 'Embassy interview',
    'After the interview', 'Before you leave the UK', 'US entry']);
});

test('stage lines carry the agreed wording', () => {
  const t = text(html);
  // The figure and its as-of date change with each data update; the wording does not.
  assert.match(t, new RegExp('NVC review queue \\(from submitting your documents in the CEAC system to becoming '
    + 'Documentarily Qualified \\(DQ\\)\\): \\d+ days \\(as of \\d{1,2} [A-Z][a-z]+ \\d{4}\\)'));
  assert.ok(t.includes('Case moves formally to the US Embassy London. Interviews are roughly 2 months after receiving the letter.'));
  assert.ok(t.includes('Possible outcomes:'));
  for (const href of ['/public-charge/refused', '/public-charge', '/guide/after-interview/221g'])
    assert.match(html, new RegExp(`class="route-out"[\\s\\S]*href="${href}"`), href);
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
  const dates = [...html.matchAll(/(reviewed|updated) <time datetime="([^"]+)">/gi)];
  assert.equal(dates.length, html.match(/<time datetime=/g).length);
  for (const [, label, iso] of dates) assert.equal(iso, date(label.toLowerCase()), label);
});

test('community dates are written the US way', () => {
  assert.doesNotMatch(html, /en-GB/);
  assert.match(html, /toLocaleDateString\('en-US'/);
});

test('the search band sits under the banner and searches the whole site', () => {
  const banner = html.indexOf('class="tg-banner"');
  const band = html.indexOf('class="home-band"');
  assert.ok(banner > -1 && band > banner, 'band after the banner');
  const form = html.match(/<form class="home-search"[^>]*>([\s\S]*?)<\/form>/);
  assert.ok(form, 'search form');
  assert.match(form[0], /action="\/search"/);
  assert.match(form[1], /<label[^>]*for="home-q"/);
  assert.match(form[1], /<input id="home-q" name="q" type="search"/);
  for (const [, href] of html.matchAll(/class="home-chip" href="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', href.slice(1) + '.html')), `${href} exists`);
  }
});

// The monthly check of the State Department's embassy list: docs/embassy-finder.md
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../public/js/embassy-data.js');

const last = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/embassy-list.json'), 'utf8'));
const load = () => import('../scripts/finder/compare-list.mjs');
const cols = ['Afghanistan - See Pakistan -\nIslamabad (ISL)\nAngola - Luanda (LUA)'];

test('line breaks and accents make no difference', async () => {
  const { entries } = await load();
  assert.deepEqual(entries(['Côte d’Ivoire -\nAbidjan (ABJ)']), entries(['Cote d\'Ivoire - Abidjan (ABJ)']));
});

test('page headings are not part of a country', async () => {
  const { entries } = await load();
  assert.deepEqual(entries(['Select the post below.\nEmbassy or Consulate - A Angola - Luanda (LUA)']), entries(['Angola - Luanda (LUA)']));
});

test('finds a moved, an added and a removed country', async () => {
  const { entries, compare } = await load();
  const was = { entries: entries(cols), pages: ['ISL-Islamabad.html'] };
  const now = { entries: entries(['Afghanistan - See India - New Delhi (NWD)\nBelize - Belmopan (BLZ)']), pages: ['BLZ-Belmopan.html'] };
  const d = compare(was, now);
  assert.equal(d.added.length, 2);
  assert.equal(d.removed.length, 2);
  assert.deepEqual([d.pagesAdded, d.pagesRemoved], [['BLZ-Belmopan.html'], ['ISL-Islamabad.html']]);
  assert.deepEqual(compare(was, was), { added: [], removed: [], pagesAdded: [], pagesRemoved: [] });
});

test('notices when a country gains or loses a second embassy', async () => {
  const { entries, compare } = await load();
  const list = (iran) => ({ entries: entries([`Armenia - Yerevan (YRV)\nIran - See Turkey - Ankara (ANK)${iran}\nUnited Arab Emirates - Abu Dhabi (ABD)`]), pages: [] });
  const both = list(', Armenia -\nYerevan (YRV)');
  for (const next of [list(''), list(', United Arab Emirates - Abu Dhabi (ABD)'), list(', Armenia - Yerevan (YRV), United Arab Emirates - Abu Dhabi (ABD)')]) {
    const d = compare(both, next);
    assert.equal(d.added.length, 1);
    assert.equal(d.removed.length, 1);
    assert.match(d.added[0], /^iran /);
  }
});

test('counts an entry that is on the list twice', async () => {
  const { compare } = await load();
  assert.deepEqual(compare({ entries: ['a AAA', 'a AAA'], pages: [] }, { entries: ['a AAA'], pages: [] }).removed, ['a AAA']);
});

test('keeps the end of each instruction address, once', async () => {
  const { pages } = await load();
  const url = 'https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/LND-London.html';
  assert.deepEqual(pages([url, url, 'https://travel.state.gov/']), ['LND-London.html']);
});

test('refuses a broken page', async () => {
  const { assertWhole } = await load();
  assertWhole(last, last);
  assert.throws(() => assertWhole(last, { entries: last.entries.slice(0, 100), pages: last.pages }));
  assert.throws(() => assertWhole(last, { entries: last.entries, pages: [] }));
});

test('accepts only a real date, today or earlier', async () => {
  const { isPastDate } = await load();
  const now = new Date('2027-03-05T12:00:00Z');
  for (const ok of ['2027-03-05', '2026-12-26']) assert.equal(isPastDate(ok, now), true, ok);
  for (const bad of ['2062-01-26', '2027-02-31', '26 January 2027', '', undefined]) assert.equal(isPastDate(bad, now), false, String(bad));
});

test('the site data uses the same pages as the last list compared', () => {
  assert.equal(last.pages.length, 114);
  assert.deepEqual(Object.values(D.posts).map((p) => p.page).sort(), [...last.pages].sort());
});

// Right in the site data, but not matched by name. Look at these by eye each month.
const UNMATCHED = [
  'Central African Republic YDE', // split across two columns in the PDF
  'Christmas Island SYD', // the list says "Christmas Islands"
  'Nauru SUV', // the list says "Naoero"
  'Palestinian territories JRS', // not on the list: from the Jerusalem embassy's site
  'Russia THT', // split across two columns, with Rwanda
  'Rwanda KGL',
];

// A country fixed in the list but forgotten in the site data, or the reverse.
test('the site data gives each place the embassies on the last list compared', async () => {
  const { plain } = await load();
  const codes = (row) => row.match(/\b[A-Z]{3}\b/g);
  const names = (row, place) => plain(place).split(' ').every((word) => row.split(' ').includes(word));
  const missing = [];
  for (const [place, list] of Object.entries(D.places)) {
    for (const c of list) if (!last.entries.some((row) => names(row, place) && codes(row).includes(c))) missing.push(`${place} ${c}`);
  }
  assert.deepEqual(missing.sort(), UNMATCHED);
  // A row with several embassies: one place has them all.
  for (const row of last.entries.filter((r) => codes(r).length > 1)) {
    assert.ok(Object.entries(D.places).some(([place, list]) => row.startsWith(plain(place)) && codes(row).every((c) => list.includes(c))), row);
  }
});

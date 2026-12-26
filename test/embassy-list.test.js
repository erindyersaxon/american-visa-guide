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

test('the site data uses the same pages as the last list compared', () => {
  assert.equal(last.pages.length, 114);
  assert.deepEqual(Object.values(D.posts).map((p) => p.page).sort(), [...last.pages].sort());
});

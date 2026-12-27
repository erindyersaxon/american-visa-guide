const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// The glossary and the master checklist are written into their pages, so the
// pages don't move when a script arrives.
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');

test('the glossary and master checklist pages hold the current lists', async () => {
  const { LISTS } = await import('../scripts/fill-lists.mjs');
  for (const [page, js, fill] of LISTS) {
    const html = read(page);
    assert.ok(fill(html, read(js)) === html, `${page}: the list differs from ${js}, run npm run build:lists`);
  }
});

test('every term and document is in its page once', () => {
  const { TERMS } = require('../public/js/glossary.js');
  const { AVG_DOCS } = require('../public/js/checklist-data.js');
  assert.equal(read('glossary.html').split('<li class="glossary__row"').length - 1, TERMS.length);
  const master = read('tools/master-checklist.html');
  assert.equal(master.split('<tr><td><strong>').length - 1, AVG_DOCS.docs.length);
  assert.doesNotMatch(master, /checklist-data\.js\?/, 'the page has its rows, so it does not load the data');
});

test('a changed term reaches the page', async () => {
  const { fillGlossary } = await import('../scripts/fill-lists.mjs');
  const js = read('js/glossary.js').replace('Petition for Alien Relative', 'New wording');
  assert.ok(fillGlossary(read('glossary.html'), js).includes('New wording'));
});

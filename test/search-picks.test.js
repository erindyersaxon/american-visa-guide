// The hand-picked answers on /search, and one name per tool.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUB = path.join(__dirname, '..', 'public');
const { PICKS, pickFor } = require('../public/js/search-picks.js');

test('every best match opens a real page, at a real anchor', () => {
  for (const { url } of PICKS) {
    const [page, id] = url.split('#');
    const file = path.join(PUB, page + '.html');
    assert.ok(fs.existsSync(file), url);
    if (id) assert.ok(fs.readFileSync(file, 'utf8').includes(`id="${id}"`), url);
  }
});

test('no search has two best matches, and each is written as it is matched', () => {
  const all = PICKS.flatMap((p) => p.q);
  assert.equal(new Set(all).size, all.length);
  for (const p of PICKS) for (const q of p.q) assert.equal(pickFor(q), p, q);
});

test('a best match needs the whole search, in any case', () => {
  assert.equal(pickFor(' ACRO ').title, 'Police certificates: which ones you need');
  assert.equal(pickFor('How long does it take?').url, '/data/how-long');
  for (const q of ['', 'across', 'medical expedite', 'constructor']) assert.equal(pickFor(q), null, q);
});

test('the common search buttons all have a best match', () => {
  const html = fs.readFileSync(path.join(PUB, 'search.html'), 'utf8');
  const list = html.slice(html.indexOf('id="search-common"'), html.indexOf('<noscript>'));
  const labels = [...list.matchAll(/<button type="button">([^<]+)</g)].map((m) => m[1]);
  assert.ok(labels.length > 0);
  for (const l of labels) assert.ok(pickFor(l), l);
});

test('each tool has one name', () => {
  const files = fs.readdirSync(PUB, { recursive: true }).filter((f) => /\.(html|js)$/.test(f) && !/^pagefind/.test(f)
    && f !== path.join('about', 'corrections.html'));
  for (const f of files) {
    // Page history keeps the names a page used at the time.
    const text = fs.readFileSync(path.join(PUB, f), 'utf8').replace(/<details class="page-history[\s\S]*?<\/details>/g, '');
    assert.doesNotMatch(text, /household (decision tree|tool\b)|binder layout|>\s*data tracker\s*</i, f);
  }
});

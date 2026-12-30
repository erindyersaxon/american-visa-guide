const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// The news list is written into /news and the homepage from the items in
// public/js/news.js, so the pages don't move when the script arrives.

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const items = () => JSON.parse(read('public/js/news.js').match(/const ITEMS = ([\s\S]*?);\n\s*\/\/ END NEWS ITEMS/)[1]);

test('/news and the homepage hold the current news items', async () => {
  const { fillNews } = await import('../scripts/news/fill.mjs');
  for (const page of ['public/news.html', 'public/index.html']) {
    const html = read(page);
    assert.ok(fillNews(html, read('public/js/news.js')) === html, `${page}: the list differs from news.js, run npm run build:news`);
  }
});

test('every item is on /news once, and the newest two are on the homepage', () => {
  const news = read('public/news.html');
  for (const { id } of items()) {
    assert.equal(news.split(`id="${id}"`).length, 2, `${id} is in the list`);
    assert.ok(news.includes(`href="#${id}"`), `${id} is in the date list`);
  }
  const home = [...read('public/index.html').matchAll(/href="\/news#([^"]+)"/g)].map((m) => m[1]);
  const newest = items().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2).map((i) => i.id);
  assert.equal(home.length, 2);
  for (const id of newest) assert.ok(home.includes(id), `${id} is on the homepage`);
});

test('text in an item is escaped, so it cannot become markup', async () => {
  const { fillNews } = await import('../scripts/news/fill.mjs');
  const bad = [{ id: 'x', date: '2026-01-02', type: 'press', source: 'A & B', title: '<img src=x> "quoted"', url: 'https://example.com/?a=1&b=2', note: 'See [here](/guide) <b>now</b>' }];
  const js = read('public/js/news.js').replace(/(const ITEMS = )[\s\S]*?(;\n\s*\/\/ END NEWS ITEMS)/, (_, a, b) => a + JSON.stringify(bad) + b);
  const out = fillNews(read('public/news.html'), js);
  assert.ok(!out.includes('<img src=x>') && !out.includes('<b>now</b>'));
  assert.ok(out.includes('&lt;img src=x&gt; "quoted"') && out.includes('A &amp; B') && out.includes('?a=1&amp;b=2'));
  assert.ok(out.includes('<a href="/guide">here</a>'));
});

test('the list is styled by a stylesheet, not by the script', () => {
  assert.doesNotMatch(read('public/js/news.js'), /createElement\('style'\)|el\('style'/);
  for (const page of ['public/news.html', 'public/index.html']) assert.match(read(page), /\/css\/news\.css\?v=/);
});

test('approving a story and deploying both refresh the pages', () => {
  assert.match(read('scripts/news/review.mjs'), /writePages\(\)/);
  assert.match(read('vercel.json'), /"buildCommand": "node scripts\/news\/fill\.mjs && /);
});

test('search does not index the list twice', () => {
  assert.match(read('scripts/build-search.mjs'), /'\[data-news\]'/);
});

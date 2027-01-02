const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// public/news.xml is the Atom feed people follow. Feed readers remember each
// entry by its id and date, so both must hold still when a story is reworded.

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const NEWS = read('public/js/news.js');
const BLOCK = /(const ITEMS = )([\s\S]*?)(;\n\s*\/\/ END NEWS ITEMS)/;
const items = JSON.parse(NEWS.match(BLOCK)[2]);
const withItems = (list) => NEWS.replace(BLOCK, (_, a, __, c) => a + JSON.stringify(list) + c);
const entries = (xml) => xml.split('<entry>').slice(1);
const tag = (xml, name) => xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1];
const story = { id: 'x', date: '2026-01-02', added: '2026-01-05T10:00:00Z', type: 'community', source: 'Reddit', title: 'A & B <b>', url: 'https://example.com/?a=1&b=2', note: 'See [the guide](/guide) <script>' };
const STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

test('the feed file matches news.js', async () => {
  const { buildFeed } = await import('../scripts/news/fill.mjs');
  assert.ok(buildFeed(NEWS) === read('public/news.xml'), 'news.xml differs from news.js, run npm run build:news');
});

test('every item says when it was added to the site', () => {
  for (const i of items) {
    assert.match(i.added || '', STAMP, `${i.id} needs "added", the UTC time it went on the site, like "2026-12-28T15:00:00Z"`);
    if (i.updated) assert.ok(STAMP.test(i.updated) && i.updated > i.added, `${i.id}: "updated" is a UTC time after "added"`);
  }
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'ids are unique');
});

test('an entry is dated by when it was added, not by its source', async () => {
  const { buildFeed } = await import('../scripts/news/fill.mjs');
  const newer = { ...story, id: 'y', date: '2026-01-04', added: '2026-01-04T10:00:00Z' };
  const [first, second] = entries(buildFeed(withItems([newer, story])));
  assert.equal(tag(first, 'published'), '2026-01-05T10:00:00Z');
  assert.ok(first.includes('2 January 2026'), 'the source date is in the text');
  assert.equal(tag(second, 'published'), '2026-01-04T10:00:00Z');
});

test('rewording a story leaves its id and dates alone; "updated" moves one date', async () => {
  const { buildFeed } = await import('../scripts/news/fill.mjs');
  const one = (s) => entries(buildFeed(withItems([s])))[0];
  const before = one(story);
  const after = one({ ...story, title: 'New headline', note: 'New note' });
  for (const t of ['id', 'published', 'updated']) assert.equal(tag(after, t), tag(before, t));
  const corrected = one({ ...story, updated: '2026-01-09T10:00:00Z' });
  assert.equal(tag(corrected, 'id'), tag(before, 'id'));
  assert.equal(tag(corrected, 'published'), tag(before, 'published'));
  assert.equal(tag(corrected, 'updated'), '2026-01-09T10:00:00Z');
});

test('text is escaped, links are absolute, and community reports are labeled', async () => {
  const { buildFeed } = await import('../scripts/news/fill.mjs');
  const e = entries(buildFeed(withItems([story])))[0];
  assert.equal(tag(e, 'title'), 'A &amp; B &lt;b&gt;');
  const html = tag(e, 'content').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  assert.ok(html.includes('<a href="https://www.americanvisaguide.com/guide">the guide</a>'));
  assert.ok(html.includes('&lt;script&gt;') && !html.includes('<script>'));
  assert.ok(html.includes('not confirmed by the embassy'));
  assert.ok(html.includes('<a href="https://example.com/?a=1&amp;b=2">'));
});

test('the feed holds the 30 newest entries, with no page-relative links', () => {
  const xml = read('public/news.xml');
  assert.equal(entries(xml).length, Math.min(30, items.length));
  assert.doesNotMatch(xml, /href=(&quot;|")[/#]/);
  const dates = entries(xml).map((e) => tag(e, 'published'));
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test('pages point feed readers at the feed, and /news links to it', () => {
  for (const page of ['public/news.html', 'public/index.html']) {
    assert.match(read(page), /<link rel="alternate" type="application\/atom\+xml"[^>]*href="\/news\.xml"/);
  }
  assert.match(read('public/news.html'), /<a href="\/news\.xml"/);
});

test('every way a story goes on the site stamps the time', () => {
  assert.equal(read('scripts/news/review.mjs').match(/added: stamp\(\)/g)?.length, 4); // approve, add, and apply's stories and roundup
});

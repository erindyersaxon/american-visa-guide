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

const pageOf = (i) => (i.date < '2026-08' ? 'earlier' : i.date.slice(0, 7));
const newestFirst = () => items().sort((a, b) => b.date.localeCompare(a.date));
const idsIn = (html) => [...html.matchAll(/<li class="news-item"[^>]* id="([^"]+)"/g)].map((m) => m[1]);

test('/news has the newest ten, the homepage the newest two', () => {
  const news = read('public/news.html');
  const ten = newestFirst().slice(0, 10).map((i) => i.id);
  assert.deepEqual(idsIn(news), ten);
  for (const id of ten) assert.ok(news.includes(`href="#${id}"`), `${id} is in the date list`);
  const home = [...read('public/index.html').matchAll(/href="\/news\/[\w-]+#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(home, ten.slice(0, 2));
});

test('/news shows the note, and links to the full story when there is more', () => {
  const news = read('public/news.html');
  assert.doesNotMatch(news, /class="news-(points|sources)"/);
  for (const i of newestFirst().slice(0, 10)) {
    const li = news.slice(news.indexOf(` id="${i.id}"`)).split('</li>')[0];
    assert.equal(li.includes('class="news-note"'), !!i.note, `${i.id}: note`);
    const more = !!(i.points?.length || i.sources?.length);
    assert.equal(li.includes(`href="/news/${pageOf(i)}#${i.id}" aria-label="Read the full story: `), more, `${i.id}: full story`);
  }
});

test('every item is on its month page, and no month page is stale', async () => {
  const { monthPages } = await import('../scripts/news/fill.mjs');
  const pages = [...monthPages(read('public/news.html'), read('public/js/news.js'))];
  for (const { name, html } of pages) {
    assert.ok(read(`public/${name}`) === html, `${name} differs, run npm run build:news`);
    assert.ok(read('public/news.html').includes(`href="/${name.replace('.html', '')}"`), `/news links to ${name}`);
  }
  const files = fs.readdirSync(path.join(ROOT, 'public/news')).map((f) => `news/${f}`);
  assert.deepEqual(files.sort(), Array.from(pages, (p) => p.name).sort());
  const placed = [...pages].flatMap(({ name, html }) => idsIn(html).map((id) => `${name}#${id}`));
  assert.deepEqual(placed.sort(), items().map((i) => `news/${pageOf(i)}.html#${i.id}`).sort());
});

test('a story in a new month gets its own page and sitemap entry', async () => {
  const { monthPages, fillSitemap } = await import('../scripts/news/fill.mjs');
  const js = read('public/js/news.js').replace(/(const ITEMS = )([\s\S]*?)(;\n\s*\/\/ END NEWS ITEMS)/, (_, a, list, b) =>
    a + JSON.stringify([{ id: 'x', date: '2027-01-04', added: '2027-01-05T15:00:00Z', type: 'press', source: 'A', title: 'B', url: 'https://example.com/' }, ...JSON.parse(list)]) + b);
  const months = monthPages(read('public/news.html'), js);
  const [first] = months;
  assert.equal(first.name, 'news/2027-01.html');
  assert.equal(first.updated, '2027-01-05');
  assert.match(first.html, /<h1 class="pg-title">Embassy and visa news, January 2027<\/h1>/);
  assert.match(first.html, /rel="canonical" href="https:\/\/www\.americanvisaguide\.com\/news\/2027-01"/);
  assert.doesNotMatch(first.html, /moved here/);
  const once = fillSitemap(read('public/sitemap.xml'), months);
  assert.equal(once.match(/\/news\/2027-01</g).length, 1);
  assert.equal(fillSitemap(once, months), once);
});

// /news keeps only the newest stories, so other pages link to the month page.
test('links to a story use its permanent address', () => {
  const where = new Map(items().map((i) => [i.id, pageOf(i)]));
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : /\.html$|pause-glossary\.js$/.test(p) ? [p] : [];
  });
  const pub = path.join(ROOT, 'public');
  for (const f of walk(pub)) {
    const rel = path.relative(pub, f);
    const html = fs.readFileSync(f, 'utf8');
    for (const [, id] of html.matchAll(/["']\/news#([\w-]+)/g)) assert.ok(!where.has(id), `${rel}: link to /news/${where.get(id)}#${id}`);
    for (const [, page, id] of html.matchAll(/["']\/news\/([\w-]+)#([\w-]+)/g)) assert.equal(page, where.get(id), `${rel}: ${id}`);
  }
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

test('a story written by this site is labeled as its own, not as official or a community report', () => {
  const [meta] = read('public/news/2026-12.html').match(/<li class="news-item"[^>]*id="guide-2026-roundup">[\s\S]*?<\/li>/) || [''];
  assert.match(meta, /class="news-tag news-tag--guide"[^>]*>The Guide<\/span>/);
  assert.match(meta, /<a href="\/data\/2026-review">/);
  assert.match(read('public/css/news.css'), /\.news-tag--guide \{/);
  for (const f of ['public/news.html', 'public/news/2026-12.html']) assert.match(read(f), /<strong>The Guide<\/strong> items/, f);
  assert.match(read('scripts/news/review.mjs'), /TYPES = \[[^\]]*'guide'/);
});

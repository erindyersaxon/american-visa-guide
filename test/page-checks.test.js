// The weekly page checks. See "Page checks" in docs/friday-email.md.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

const pagesLib = () => import('../scripts/friday/pages.mjs');
const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const reviewed = (d) => `Last reviewed <time datetime="${d}">x</time>`;
function folder(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [f, s] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); }
  return root;
}
const page = (href, date) => ({ href, date, title: href, file: `public${href}.html` });

test('news pages are not counted or picked', async (t) => {
  const { reviewedPages } = await import('../scripts/freshness/build.mjs');
  const html = (d) => `<h1>Tax &amp; more</h1>${reviewed(d)}`;
  const root = folder(t, { 'public/news.html': html('2026-01-01'), 'public/news/2026-12.html': html('2026-01-01'), 'public/b.html': html('2026-12-10'), 'public/a/index.html': html('2026-12-09') });
  assert.deepEqual(reviewedPages(root).map((p) => [p.href, p.file, p.date]), [['/a', 'public/a/index.html', '2026-12-09'], ['/b', 'public/b.html', '2026-12-10']]);
});

test('the oldest pages come first, without the two with their own review', async () => {
  const { pickPages } = await pagesLib();
  const pages = [page('/c', '2026-12-10'), page('/b', '2026-12-11'), page('/a', '2026-12-10'), page('/guide/how-long', '2026-11-01'), page('/about/up-to-date', '2026-11-01')];
  assert.deepEqual(pickPages({ pages, tried: {}, saved: [], today: '2027-01-08' }).map((p) => p.href), ['/a', '/c', '/b']);
});

test('15 a week, or 20 when 15 would leave a page late', async () => {
  const { weeklyCount, pickPages } = await pagesLib();
  const due = (n, when) => Array(n).fill(plus(when, -60));
  const today = '2027-01-08';
  assert.equal(weeklyCount(due(30, '2027-01-15'), today), 15);
  assert.equal(weeklyCount(due(37, '2027-01-15'), today), 20);
  const pages = due(37, '2027-01-15').map((d, i) => page(`/p${i}`, d));
  assert.equal(pickPages({ pages, tried: {}, saved: [], today }).length, 20);
});

test('a page waiting for a blocked source sits out 28 days, or until every source is saved', async () => {
  const { pickPages, saveName } = await pagesLib();
  const waiting = ['https://travel.state.gov/x/one.html', 'https://www.ssa.gov/two'];
  const pick = (today, saved = []) => pickPages({ pages: [page('/a', '2026-12-10')], tried: { '/a': { tried: '2027-01-08', waiting } }, saved, today }).length;
  assert.equal(pick('2027-01-15'), 0);
  assert.equal(pick('2027-02-05'), 1);
  assert.equal(pick('2027-01-15', [saveName(waiting[0])]), 0, 'one of two saved');
  assert.equal(pick('2027-01-15', waiting.map(saveName)), 1);
});

test('a page Erin has not answered about is picked again', async () => {
  const { pickPages } = await pagesLib();
  for (const today of ['2027-01-08', '2027-01-15', '2027-03-26']) assert.equal(pickPages({ pages: [page('/a', '2026-12-10')], tried: {}, saved: [], today }).length, 1);
});

test('two sources never share a saved name', async () => {
  const { saveName } = await pagesLib();
  const base = 'https://travel.state.gov/content/travel/en/us-visas/immigrate/';
  const names = [`${base}i-864-affidavit-faqs.html`, `${base}the-immigrant-visa-process/step-1-submit-a-petition/i-864-affidavit-faqs.html`, 'https://www.ssa.gov/', 'https://x.gov/a?b=1', 'https://x.gov/a?b=2'].map(saveName);
  assert.equal(new Set(names).size, 5);
  for (const n of names) assert.match(n, /^[a-z0-9-]{3,70}\.pdf$/);
});

test('saved copies count for 60 days', async (t) => {
  const { savedCopies } = await pagesLib();
  const root = folder(t, { 'new.pdf': 'x', 'old.pdf': 'x', 'notes.txt': 'x' });
  const age = (f, d) => fs.utimesSync(path.join(root, f), new Date(`${d}T17:00:00Z`), new Date(`${d}T17:00:00Z`));
  age('new.pdf', '2026-11-16'); age('old.pdf', '2026-11-15');
  assert.deepEqual(savedCopies(root, '2027-01-15'), ['new.pdf']);
  assert.deepEqual(savedCopies(path.join(root, 'missing'), '2027-01-15'), []);
  assert.deepEqual(savedCopies(undefined, '2027-01-15'), []);
});

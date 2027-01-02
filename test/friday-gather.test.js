// The facts the Friday email starts from. See docs/friday-email.md.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

const load = () => import('../scripts/friday/gather.mjs');
const pull = (o) => ({ number: 1, draft: true, state: 'open', merged_at: null, html_url: 'u', body: 'why',
  head: { ref: 'data/weekly-refresh', sha: 'abc', repo: { full_name: 'o/r' } }, base: { ref: 'main', repo: { full_name: 'o/r' } },
  user: { login: 'github-actions[bot]' }, ...o });

// A small copy of the files the script reads
function site(t, { queue = [], dated = [] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'friday-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); };
  put('data/news-queue.json', JSON.stringify({ items: queue }));
  put('data/dated-checks.json', JSON.stringify(dated));
  put('data/official-stats/nvc_timeframes.csv', fs.readFileSync('data/official-stats/nvc_timeframes.csv'));
  put('public/js/news.js', fs.readFileSync('public/js/news.js'));
  for (const [f, d] of [['a', '2026-11-10'], ['b', '2026-11-20'], ['c', '2027-01-10']])
    put(`public/${f}.html`, `<h1>${f}</h1>Last reviewed <time datetime="${d}">x</time>`);
  put('public/news.html', 'Last reviewed <time datetime="2026-01-01">x</time>');
  put('data/page-checks.json', '{}');
  return root;
}

test('the last Friday of a month', async () => {
  const { isLastFriday } = await load();
  assert.deepEqual(['2027-01-22', '2027-01-29', '2027-02-26', '2027-04-30', '2027-04-23'].map(isLastFriday), [false, true, true, true, false]);
  assert.equal(isLastFriday('2027-01-28'), false, 'a Thursday');
});

test('a held refresh is found, with the exact commit it was read at', async (t) => {
  const { gather } = await load();
  const g = gather({ root: site(t), today: '2027-01-15', pulls: [pull({ number: 9 })] });
  assert.equal(g.held.number, 9);
  assert.equal(g.held.head, 'abc');
});

test('forks and other branches are not figures pull requests', async (t) => {
  const { gather } = await load();
  const fork = pull(); fork.head = { ...fork.head, repo: { full_name: 'x/r' } };
  const other = pull(); other.head = { ...other.head, ref: 'something' };
  assert.equal(gather({ root: site(t), today: '2027-01-15', pulls: [fork, other] }).held, null);
});

test('a refresh a person merged is not listed as published without them', async (t) => {
  const { gather } = await load();
  const merged = (number, login) => pull({ number, state: 'closed', draft: false, merged_at: '2027-01-13T13:00:00Z', merged_by: { login } });
  const g = gather({ root: site(t), today: '2027-01-15', pulls: [merged(1, 'github-actions[bot]'), merged(2, 'someone')] });
  assert.deepEqual(g.published.map((p) => p.number), [1]);
});

test('an open refresh that is not a draft is still waiting, and says so', async (t) => {
  const { gather } = await load();
  const held = (o) => gather({ root: site(t), today: '2027-01-15', pulls: [pull({ number: 9, ...o })] }).held;
  assert.deepEqual([held({}).draft, held({ draft: false }).draft], [true, false]);
  assert.equal(held({ draft: false }).number, 9);
  assert.equal(held({ draft: false, state: 'closed' }), null);
});

test('only refreshes merged in the last 7 days are listed as published', async (t) => {
  const { gather } = await load();
  const merged = (number, merged_at) => pull({ number, state: 'closed', draft: false, merged_at });
  const g = gather({ root: site(t), today: '2027-01-15', pulls: [merged(1, '2027-01-13T13:00:00Z'), merged(2, '2027-01-06T13:00:00Z'), merged(3, null)] });
  assert.deepEqual(g.published.map((p) => p.number), [1]);
});

test('if GitHub cannot be read, the rest still works and it says so', async (t) => {
  const { gather } = await load();
  const g = gather({ root: site(t, { queue: [{ id: 'p', status: 'pending' }, { id: 'r', status: 'rejected' }] }), today: '2027-01-15', pulls: null });
  assert.equal(g.held, null);
  assert.deepEqual(g.pending.map((i) => i.id), ['p']);
  assert.match(g.couldNotCheck[0].what, /figures/i);
});

test('dated checks show from 14 days before, and stay until they are removed', async (t) => {
  const { gather } = await load();
  const dated = ['2027-01-01', '2027-01-29', '2027-01-30'].map((due) => ({ due, title: due, pages: [], check: 'x', source: 'https://x' }));
  assert.deepEqual(gather({ root: site(t, { dated }), today: '2027-01-15', pulls: [] }).dated.map((d) => d.due), ['2027-01-01', '2027-01-29']);
});

test('the NVC dates are not asked for again in the week they were recorded', async (t) => {
  const { gather } = await load();
  const root = site(t);
  const ask = (asOf, today) => {
    fs.writeFileSync(path.join(root, 'data/official-stats/nvc_timeframes.csv'), `stage,as_of,date,days\nCase creation,${asOf},2026-12-20,15\n`);
    return gather({ root, today, pulls: [] }).nvc;
  };
  assert.deepEqual(ask('2027-01-04', '2027-01-08'), { asOf: '2027-01-04', ask: false }, 'sent on Monday');
  assert.equal(ask('2027-01-04', '2027-01-10').ask, false, 'the Friday job ran late, on Sunday');
  assert.equal(ask('2026-12-28', '2027-01-08').ask, true, 'nothing new since last week');
  assert.equal(ask('2027-01-04', '2027-01-15').ask, true, 'the next Friday');
});

test('page ages use the 60-day limit', async (t) => {
  const { gather } = await load();
  const { check, ...ages } = gather({ root: site(t), today: '2027-01-15', pulls: [] }).pages;
  assert.deepEqual(ages, { over60: 1, within14: 1, oldest: '2026-11-10' }, 'the news page is left out');
  assert.deepEqual(check.map((p) => p.href), ['/a', '/b', '/c']);
});

test('the roundup starts where the last published one ended, and never more than 30 days back', async (t) => {
  const { gather } = await load();
  const { loadNews } = await import('../scripts/news/fill.mjs');
  const last = loadNews(fs.readFileSync('public/js/news.js', 'utf8')).items.filter((i) => i.period).map((i) => i.period.to).sort().at(-1);
  const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const from = (today) => gather({ root: site(t), today, pulls: [] }).roundupFrom;
  assert.equal(from(plus(last, 7)), last);
  assert.equal(from(plus(last, 45)), plus(last, 15));
});

test('the dated checks in the repository are complete', () => {
  for (const d of JSON.parse(fs.readFileSync('data/dated-checks.json', 'utf8'))) {
    assert.match(d.due, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(d.title && d.check, d.due);
    assert.match(d.source, /^https:\/\//);
    for (const p of d.pages) assert.ok(fs.existsSync(`public${p}.html`), p);
  }
});

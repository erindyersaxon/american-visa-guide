// "npm run news:review -- apply": one approved set of decisions goes on the
// site, and nothing else in the queue changes. See docs/friday-email.md.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process');

const SITE_FILES = ['js/news.js', 'news.html', 'index.html', 'news.xml', 'sitemap.xml', 'news'];
const queued = (id, status = 'pending') => ({ id, status, sourceName: 'USCIS News', type: 'official', date: '2026-12-30',
  title: `Queue title ${id}`, url: `https://www.uscis.gov/${id}`, summary: 's', matched: ['m'], score: 1, foundAt: '2026-12-30T12:00:00Z' });
const day = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

function copy(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'news-apply-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const at = (f) => path.join(root, f);
  for (const d of ['news', 'facts']) fs.cpSync(`scripts/${d}`, at(`scripts/${d}`), { recursive: true });
  for (const f of SITE_FILES) fs.cpSync(`public/${f}`, at(`public/${f}`), { recursive: true });
  fs.mkdirSync(at('data'));
  const queue = { lastRun: 'x', items: [queued('a'), queued('b'), queued('c'), queued('done', 'approved')] };
  fs.writeFileSync(at('data/news-queue.json'), JSON.stringify(queue, null, 2) + '\n');
  const read = (f) => fs.readFileSync(at(f), 'utf8');
  return {
    root,
    read,
    write: (f, text) => fs.writeFileSync(at(f), text),
    run(decisions) {
      fs.writeFileSync(at('decisions.json'), JSON.stringify(decisions));
      return spawnSync('node', [at('scripts/news/review.mjs'), 'apply', at('decisions.json')], { encoding: 'utf8' });
    },
    item: (id) => JSON.parse(read('data/news-queue.json')).items.find((i) => i.id === id),
    news: async () => (await import('../scripts/news/fill.mjs')).loadNews(read('public/js/news.js')).items,
    version: (f) => read(`public/${f}`).match(/news\.js\?v=([0-9a-z]+)/)[1],
    all: () => ['data/news-queue.json', ...fs.readdirSync(at('public'), { recursive: true }).map((f) => `public/${f}`)
      .filter((f) => fs.statSync(at(f)).isFile())].map((f) => [f, read(f)]),
  };
}

async function roundup(over = {}) {
  const { loadNews } = await import('../scripts/news/fill.mjs');
  const last = loadNews(fs.readFileSync('public/js/news.js', 'utf8')).items.filter((i) => i.period).map((i) => i.period.to).sort().at(-1);
  return {
    period: { from: last, to: day(last, 7) }, title: 'London this week: a test', sourceName: 'Reddit: r/K1VisaInfo',
    note: 'A quiet week. These are member reports, not an embassy announcement.',
    points: [{ label: 'Interview letters', text: 'Nobody reported a new letter.' }],
    sources: [{ label: 'A thread', url: 'https://www.reddit.com/r/K1VisaInfo/comments/1/' }],
    ...over,
  };
}
const approveA = { id: 'a', title: 'Approved wording', note: 'Nothing changes for you.' };

test('only the decided items change, and the queue does not keep the new wording', async (t) => {
  const c = copy(t);
  const before = c.item('c');
  const out = c.run({ approve: [approveA], reject: ['b'] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(c.item('a').status, 'approved');
  assert.equal(c.item('b').status, 'rejected');
  assert.deepEqual(c.item('c'), before);
  assert.ok(!c.read('data/news-queue.json').includes('Approved wording'));
  const a = (await c.news()).find((i) => i.id === 'a');
  assert.equal(a.title, 'Approved wording');
  assert.equal(a.note, 'Nothing changes for you.');
  assert.match(a.added, /^\d{4}-\d{2}-\d{2}T[\d:]+Z$/);
  assert.equal(a.url, 'https://www.uscis.gov/a');
  for (const f of ['news.html', 'news.xml', 'news/2026-12.html']) assert.match(c.read(`public/${f}`), /Approved wording/, f);
});

test('a roundup that was never in the queue is published and remembered', async (t) => {
  const c = copy(t);
  const r = await roundup();
  const { roundupId } = await import('../scripts/news/roundup-id.mjs');
  const id = roundupId(r.period.from, r.period.to);
  const out = c.run({ roundup: r });
  assert.equal(out.status, 0, out.stderr);
  const item = (await c.news()).find((i) => i.id === id);
  assert.deepEqual(JSON.parse(JSON.stringify(item.points)), r.points);
  assert.equal(item.type, 'community');
  assert.equal(item.date, r.period.to);
  assert.equal(c.item(id).status, 'approved');
  assert.equal(c.item(id).points, undefined);
  assert.notEqual(c.run({ roundup: r }).status, 0, 'the same week cannot go on twice');
});

test('an item only this morning\'s run found can be decided, from the copy kept with the email', async (t) => {
  const c = copy(t);
  const items = [queued('new1'), queued('new2'), queued('new3'), queued('done')];
  const out = c.run({ approve: [{ ...approveA, id: 'new1' }], reject: ['new2'], items });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(c.item('new1').status, 'approved');
  assert.equal(c.item('new2').status, 'rejected');
  assert.equal(c.item('new3'), undefined, 'an undecided item is not added');
  assert.equal((await c.news()).find((i) => i.id === 'new1').title, 'Approved wording');
  const again = c.run({ approve: [{ ...approveA, id: 'done' }], items });
  assert.match(again.stderr, /done is not pending/, 'the copy cannot reopen a decided item');
});

test('a queue with changes that are not committed is refused', (t) => {
  const c = copy(t);
  const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: c.root });
  git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'start');
  const queue = JSON.parse(c.read('data/news-queue.json'));
  queue.items.push(queued('undecided'));
  c.write('data/news-queue.json', JSON.stringify(queue));
  const original = c.all();
  const out = c.run({ approve: [approveA] });
  assert.notEqual(out.status, 0);
  assert.match(out.stderr, /git restore data\/news-queue\.json/);
  assert.deepEqual(c.all(), original);
});

test('the news page records what was added, and when', async (t) => {
  const c = copy(t);
  const history = (html) => html.match(/<summary>Page history<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>/)[1];
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const r = await roundup();
  const { longDate } = await import('../scripts/facts/values.mjs');
  c.run({ approve: [approveA, { ...approveA, id: 'b' }], roundup: r });
  const html = c.read('public/news.html');
  assert.ok(history(html).endsWith(`${longDate(today)}, update: added 2 news items and the London roundup for ${longDate(r.period.from)} to ${longDate(r.period.to)}.`), history(html));
  assert.ok(html.includes(`Last updated <time datetime="${today}">`));
  assert.match(c.read('public/sitemap.xml'), new RegExp(`/news</loc>\\s*<lastmod>${today}<`));
  c.run({ reject: ['c'] });
  assert.equal(c.read('public/news.html'), html, 'a rejection changes no page');
});

test('news.js gets a new version each time, the same on every page', (t) => {
  const c = copy(t);
  const first = c.version('news.html');
  c.run({ approve: [approveA] });
  const second = c.version('news.html');
  c.run({ approve: [{ ...approveA, id: 'b' }] });
  const third = c.version('news.html');
  assert.equal(new Set([first, second, third]).size, 3);
  assert.equal(c.version('index.html'), third);
  assert.equal(c.version('news/2026-12.html'), third);
});

test('a version dated ahead of today still gets a newer one', (t) => {
  const c = copy(t);
  for (const f of ['news.html', 'index.html']) c.write(`public/${f}`, c.read(`public/${f}`).replace(/news\.js\?v=[0-9a-z]+/g, 'news.js?v=20991231'));
  const out = c.run({ approve: [approveA] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(c.version('news.html'), '20991231b');
});

test('if anything is wrong, no file changes', async (t) => {
  const c = copy(t);
  const original = c.all();
  const link = { label: 'x', url: 'https://www.reddit.com/r/x/comments/1/' };
  const bad = {
    'nothing decided': {},
    'not in the queue': { approve: [{ ...approveA, id: 'nope' }] },
    'a kept copy with no link': { approve: [{ ...approveA, id: 'x1' }], items: [{ ...queued('x1'), url: '' }] },
    'already decided': { approve: [{ ...approveA, id: 'done' }] },
    'no title': { approve: [{ ...approveA, title: '' }] },
    'no note': { approve: [{ id: 'a', title: 't' }] },
    'approved and rejected': { approve: [approveA], reject: ['a'] },
    'a good item beside a bad one': { approve: [approveA], reject: ['nope'] },
    'unfinished points': { roundup: await roundup({ points: [{ label: 'x', text: 'DRAFT: 3 thread(s)' }] }) },
    'a Reddit username': { roundup: await roundup({ note: 'Seen by u/someone. These are member reports.' }) },
    'a username in a source': { roundup: await roundup({ sources: [{ ...link, label: 'u/someone got a letter' }] }) },
    'seven sources': { roundup: await roundup({ sources: Array(7).fill(link) }) },
    'a source that is not Reddit': { roundup: await roundup({ sources: [{ label: 'x', url: 'https://example.com/r/x' }] }) },
    'not labeled as member reports': { roundup: await roundup({ note: 'A quiet week.' }) },
    'a week already covered': { roundup: await roundup({ period: { from: '2026-12-20', to: '2026-12-31' } }) },
  };
  for (const [why, decisions] of Object.entries(bad)) {
    const out = c.run(decisions);
    assert.notEqual(out.status, 0, why);
    assert.match(out.stderr, /^Nothing was changed\.\n- [^\n]+\n$/, `${why}: one reason, and the right kind of stop`);
    assert.deepEqual(c.all(), original, why);
  }
});

test('the shared id matches a roundup already published', async () => {
  const { roundupId } = await import('../scripts/news/roundup-id.mjs');
  assert.equal(roundupId('2026-12-28', '2027-01-01'), '3120ab3334');
});

test('personal details are spotted, and ordinary text is not', async () => {
  const { personalDetail } = await import('../scripts/news/personal.mjs');
  for (const s of ['u/someone said', '/u/someone', 'reddit.com/user/someone', '@someone got a letter', 'write to a@b.com'])
    assert.ok(personalDetail(s), s);
  for (const s of ['r/K1VisaInfo', 'https://www.reddit.com/r/x/comments/1/', 'email NVCResearch@state.gov', 'EU/UK rules', ''])
    assert.equal(personalDetail(s), null, s);
});

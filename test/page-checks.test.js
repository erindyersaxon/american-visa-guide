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

const sourcesLib = () => import('../scripts/friday/sources.mjs');
const LONG = 'The fee for this form is $675 if you file on paper. '.repeat(10);

test('a page becomes text with its links beside the words', async () => {
  const { pageText, linksOf } = await sourcesLib();
  const html = `<nav><a href="https://x.gov/menu">Menu</a></nav><main><h1>Fees</h1><p>The fee is <a href="https://www.uscis.gov/g-1055?a=1&amp;b=2#top">$675</a>.</p>
    <p>See <a href="/guide">the guide</a> &amp; ask.</p><script>var x = 1;</script><style>p{}</style>
    <details class="page-history" id="page-history"><summary>Page history</summary><p>Old <a href="https://old.gov/x">x</a></p></details></main>`;
  assert.equal(pageText(html), 'Fees\nThe fee is $675 [https://www.uscis.gov/g-1055?a=1&b=2].\nSee the guide & ask.');
  assert.deepEqual(linksOf(html), ['https://www.uscis.gov/g-1055?a=1&b=2']);
});

test('a block page does not count as read, and a page that has gone is named', async () => {
  const { judge } = await sourcesLib();
  const url = 'https://a.gov/rule';
  const j = (o) => judge({ url, finalUrl: url, status: 200, text: LONG, ...o }).state;
  assert.equal(j({}), 'read');
  assert.equal(j({ status: 403 }), 'blocked');
  assert.equal(j({ status: 429 }), 'blocked');
  assert.equal(j({ status: 500 }), 'blocked');
  assert.equal(j({ text: `Just a moment... ${LONG}` }), 'blocked');
  assert.equal(j({ finalUrl: 'https://unblock.federalregister.gov/' }), 'blocked');
  assert.equal(j({ text: `You need to enable cookies ${LONG}` }), 'blocked');
  assert.equal(j({ text: 'Loading' }), 'blocked', 'a page drawn by a script has no words to read');
  assert.equal(j({ status: 404 }), 'gone');
  assert.equal(j({ status: 410 }), 'gone');
  assert.equal(j({ finalUrl: 'https://a.gov/' }), 'gone');
});

test('each source is fetched once, and a saved copy stands in for a blocked one', async (t) => {
  const { collect } = await sourcesLib();
  const { saveName } = await pagesLib();
  const main = (...urls) => `<main><p>${urls.map((u) => `<a href="${u}">x</a>`).join(' ')}</p></main>`;
  const root = folder(t, {
    'public/a.html': main('https://a.gov/r#one', 'https://b.gov/blocked', 'https://a.gov/doc.pdf'),
    'public/b.html': main('https://a.gov/r#two', 'https://c.gov/blocked', 'https://www.courtlistener.com/docket/1/x/'),
  });
  const out = folder(t), asked = [];
  const get = async (url) => {
    asked.push(url);
    if (url.includes('blocked')) return { status: 403, finalUrl: url, type: 'text/html', body: Buffer.from('no') };
    return { status: 200, finalUrl: url, type: url.endsWith('.pdf') ? 'application/pdf' : 'text/html', body: Buffer.from(`<body>${LONG}</body>`) };
  };
  const m = await collect({ root, out, pages: ['a', 'b'].map((n) => ({ href: `/${n}`, title: n, date: '2026-12-10', file: `public/${n}.html` })), saved: [saveName('https://b.gov/blocked')], savedDir: '/copies', get, wait: 0,
    waiting: { '/old': { tried: '2027-01-08', waiting: ['https://b.gov/blocked', 'https://d.gov/x'] } } });
  assert.deepEqual(m.waiting['/old'].waiting, ['https://d.gov/x'], 'a saved copy is not asked for again');
  assert.equal(asked.filter((u) => u === 'https://a.gov/r').length, 1);
  assert.ok(!asked.some((u) => u.includes('courtlistener')));
  const state = Object.fromEntries(Object.entries(m.sources).map(([u, s]) => [u, s.state]));
  assert.deepEqual(state, { 'https://a.gov/r': 'read', 'https://b.gov/blocked': 'saved', 'https://a.gov/doc.pdf': 'pdf', 'https://c.gov/blocked': 'blocked', 'https://www.courtlistener.com/docket/1/x/': 'connector' });
  assert.equal(m.sources['https://b.gov/blocked'].file, path.join('/copies', saveName('https://b.gov/blocked')));
  assert.equal(m.sources['https://c.gov/blocked'].saveAs, saveName('https://c.gov/blocked'));
  assert.match(fs.readFileSync(path.join(out, m.sources['https://a.gov/r'].file), 'utf8'), /\$675/);
  assert.match(m.pages[0].sha, /^[0-9a-f]{64}$/);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')), m);
});

test('a recorded NVC reading stands in for the page Erin has to open', async (t) => {
  const { collect } = await sourcesLib();
  const url = 'https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html';
  const root = folder(t, { 'public/a.html': `<main><a href="${url}">x</a></main>`, 'data/official-stats/nvc_timeframes.csv': 'stage,as_of,date,days\nDocument review,2026-12-28,2026-10-10,79\n' });
  const run = async (today) => (await collect({ root, out: folder(t), pages: [{ href: '/a', file: 'public/a.html' }], today, wait: 0, get: async () => ({ status: 403, finalUrl: url, type: '', body: Buffer.from('') }) })).sources[url].state;
  assert.equal(await run('2027-01-15'), 'read');
  assert.equal(await run('2027-03-15'), 'blocked', 'more than 60 days later');
});

test('sentences with an amount, time limit, form edition or legal citation must be answered', async () => {
  const { mustAnswer } = await sourcesLib();
  const html = `<main><p>It costs $325. Be polite. Reply within 90 days.</p><p>Use the 08/24/26 edition.</p><p>See 8 CFR 213a and INA 212.</p><table><tr><td>52 days</td></tr></table><p>Members waited <span data-stat="x">40 days</span>.</p></main>`;
  assert.deepEqual(mustAnswer(html, '/data/x').map((s) => s.marks), [['$325'], ['90 days'], ['08/24/26'], ['8 CFR', 'INA 212']]);
  assert.equal(mustAnswer(html, '/guide/x').length, 6, 'tables and figures count outside the data pages');
});

const resultsLib = () => import('../scripts/friday/results.mjs');
const FEE = 'https://a.gov/fee', GONE = 'https://a.gov/gone', PDF = 'https://a.gov/form.pdf', SHUT = 'https://b.gov/shut', SHUT2 = 'https://b.gov/shut2';
const texts = { '/a': 'The fee is $675 [https://a.gov/fee]. Reply within 90 days.', '/guide/nvc': 'Upload each document as a PDF.' };
const manifest = () => ({
  pages: [{ href: '/a', title: 'Page A', date: '2026-12-10', sha: 's1', answer: [{ text: 'The fee is $675 [https://a.gov/fee].', marks: ['$675'] }, { text: 'Reply within 90 days.', marks: ['90 days'] }], links: [FEE, GONE, PDF, SHUT] }],
  sources: { [FEE]: { state: 'read', text: 'The paper filing fee is now $675 for each form. You have 90 days to reply to us.' }, [GONE]: { state: 'gone', why: 'HTTP 404' }, [PDF]: { state: 'pdf' }, [SHUT]: { state: 'blocked', why: 'HTTP 403', saveAs: 'shut.pdf' }, [SHUT2]: { state: 'blocked', why: 'HTTP 403', saveAs: 'shut2.pdf' } },
  waiting: {},
});
const read = { page: (href) => texts[href], source: (url, m) => m.sources[url].text, site: (href) => (texts[href] ? { text: texts[href], date: '2026-12-20' } : null) };
const good = () => ({ href: '/a', sha: 's1', claims: [
  { page: 'The fee is $675', source: FEE, says: 'paper filing fee is now $675', agrees: true },
  { page: 'Reply within 90 days', source: FEE, says: 'You have 90 days to reply', agrees: true }], changes: [], notClaims: [], fees: [] });
const problems = async (r, m = manifest()) => (await resultsLib()).checkResult(r, m, read, '2027-01-15').join('\n');

test('a sound result has no problems', async () => {
  assert.equal(await problems(good()), '');
  const curly = good(); curly.claims[1].says = 'You  have 90 days to reply'; assert.equal(await problems(curly), '', 'spaces are evened out');
});

test('a quote must be in the page, and in the source', async () => {
  const a = good(); a.claims[0].page = 'The fee is $999 today'; assert.match(await problems(a), /not on the page.*\$999/);
  const b = good(); b.claims[0].says = 'the fee is $675 online only'; assert.match(await problems(b), /not in the source.*online only/);
  const c = good(); c.claims[0].says = '$675'; assert.match(await problems(c), /too short/);
  const d = good(); d.claims[0].source = 'https://else.gov/x'; assert.match(await problems(d), /not a source that was collected/);
  const e = good(); e.sha = 'old'; assert.match(await problems(e), /different copy/);
});

test('a source the script cannot search needs the place the words are at', async () => {
  const r = good(); r.claims[1] = { page: 'Reply within 90 days', source: PDF, says: 'You have 90 days to reply', agrees: true };
  assert.match(await problems(r), /where/);
  r.claims[1].where = 'page 3'; assert.equal(await problems(r), '');
});

test('every amount and time limit is answered, by a quote that holds it', async () => {
  const r = good(); r.claims.pop(); assert.match(await problems(r), /90 days.*not answered/);
  r.notClaims = [{ page: 'Reply within 90 days', why: 'an example, not a rule' }]; assert.equal(await problems(r), '');
  r.notClaims = [{ page: 'Reply within 90 days', why: '' }]; assert.match(await problems(r), /reason/);
  const none = { ...good(), claims: [] }; assert.match(await problems({ ...none, sha: 's1' }, { ...manifest(), pages: [{ ...manifest().pages[0], answer: [] }] }), /nothing was compared/);
});

test('a page of this site can back a claim only while its own review is fresh, and never itself', async () => {
  const m = manifest(); m.pages[0].answer = [];
  const r = { ...good(), claims: [{ page: 'Reply within 90 days', source: '/guide/nvc', says: 'Upload each document as a PDF', agrees: true }] };
  assert.equal(await problems(r, m), '');
  r.claims[0].source = '/a'; assert.match(await problems(r, m), /itself/);
  const { checkResult } = await resultsLib();
  r.claims[0].source = '/guide/nvc'; assert.match(checkResult(r, m, read, '2027-04-15').join(), /60 days/);
});

test('a claim that does not agree needs a change, with its kind, its source and words on the page', async () => {
  const r = good(); r.claims[0].agrees = false; assert.match(await problems(r), /no change/);
  const change = { old: 'The fee is $675', new: 'The fee is $700', source: FEE, says: 'paper filing fee is now $675', kind: 'correction', why: 'wrong' };
  r.changes = [change]; assert.equal(await problems(r), '');
  r.changes = [{ ...change, kind: 'fix' }]; assert.match(await problems(r), /kind/);
  r.changes = [{ ...change, old: 'The cost is $675' }]; assert.match(await problems(r), /not on the page/);
  r.changes = [{ ...change, source: SHUT }]; assert.match(await problems(r), /not read/);
});

test('a page cannot match on a source that was not read', async () => {
  const { summarize } = await resultsLib();
  const r = good(); r.claims[1] = { page: 'Reply within 90 days', source: SHUT };
  assert.equal(await problems(r), '', 'it says so, and that is allowed');
  const s = summarize([r], manifest());
  assert.deepEqual(s.matches, []);
  assert.deepEqual(s.couldNotCheck, [{ href: '/a', waiting: [SHUT], why: ['b.gov: HTTP 403'] }]);
  const g = good(); g.claims[1] = { page: 'Reply within 90 days', source: GONE };
  assert.deepEqual(summarize([g], manifest()).couldNotCheck, [{ href: '/a', waiting: [], why: ['a.gov: HTTP 404'] }]);
});

test('at most 5 sources to save, the ones that free the most pages first', async () => {
  const { toSave } = await resultsLib();
  const need = { '/big': ['1', '2', '3', '4', '5', '6'], '/one': ['7'], '/two': ['7', '8'], '/three': ['9', '10', '11'] };
  const waiting = Object.entries(need).map(([href, urls]) => ({ href, waiting: urls.map((u) => `https://x.gov/${u}`) }));
  assert.deepEqual(toSave(waiting).map((s) => s.url.split('/').at(-1)), ['7', '8', '9', '10', '11']);
  assert.equal(toSave([waiting[0]]).length, 5);
  assert.deepEqual(toSave(waiting)[0].pages, ['/one', '/two']);
});

test('the decisions read like the design', async () => {
  const { summarize } = await resultsLib();
  const m = manifest(); m.pages.push({ ...m.pages[0], href: '/b', title: 'Page B' }, { ...m.pages[0], href: '/c', title: 'Page C' });
  const b = { ...good(), href: '/b' }; b.claims[0].agrees = false;
  b.changes = [{ old: 'The fee is $675', new: 'The fee is $700', source: FEE, says: 'x', kind: 'correction', why: 'USCIS raised it' }, { old: 'Reply within 90 days', new: 'Reply within 87 days', source: FEE, says: 'x', kind: 'update', why: 'new rule' }];
  const c = { ...good(), href: '/c' }; c.claims[1] = { page: 'Reply within 90 days', source: SHUT };
  const [one, two, three, ...rest] = summarize([good(), b, c], m).decisions;
  assert.equal(one.title, 'Page checks: 3 checked. 1 matches its sources.');
  assert.match(one.text, /Page A: https:\/\/www\.americanvisaguide\.com\/a/);
  assert.equal(two.title, 'Page checks: 2 changes on 1 page.');
  assert.match(two.text, /a\. Page B.*\(correction\)[\s\S]*Now: The fee is \$675\nNew: The fee is \$700\nWhy: USCIS raised it\nSource: https:\/\/a\.gov\/fee[\s\S]*b\. Page B.*\(update\)/);
  assert.equal(three.title, 'Save 1 source, if you have time.');
  assert.match(three.text, /https:\/\/b\.gov\/shut\n.*shut\.pdf/);
  assert.equal(rest.length, 0);
});

test('spelled-out time limits and percentages count too', async () => {
  const { mustAnswer } = await sourcesLib();
  assert.deepEqual(mustAnswer('<main><p>You have thirty days. Earn 125% of the line. One of two forms.</p></main>', '/x').map((s) => s.marks), [['thirty days'], ['125%']]);
});

// What Erin approved, applied to a small site
const reviewedLib = () => import('../scripts/friday/reviewed.mjs');
const sha = (s) => require('node:crypto').createHash('sha256').update(s).digest('hex');
const sitePage = (words) => `<main><h1>A</h1><p class="page-dates">Last reviewed <time datetime="2026-12-10">10 December 2026</time> · Last updated <time datetime="2026-12-23">23 December 2026</time></p><p>${words}</p>
<details class="page-history" id="page-history">
  <summary>Page history</summary>
  <p class="x">23 December 2026, wording: old.</p>
</details></main>`;
const url = (p) => `<url><loc>https://www.americanvisaguide.com${p}</loc><lastmod>2026-12-23</lastmod></url>`;
const FACTS = JSON.stringify({ 'fee.acro': { amount: 70, checked: '2026-12-30' }, 'fee.x': { amount: 5, checked: '2026-12-30' } }, null, 2) + '\n';
function approvedSite(t, checks = {}) {
  const before = { 'public/a.html': sitePage('The fee is $675.'), 'public/b.html': sitePage('Other.') };
  const root = folder(t, { ...before, 'public/sitemap.xml': url('/a') + url('/b'), 'data/facts.json': FACTS, 'data/page-checks.json': JSON.stringify(checks) });
  const get = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  return { root, get, base: (f) => before[f], put: (f, s) => fs.writeFileSync(path.join(root, f), s), sha: (f) => sha(before[f]), all: () => ['public/a.html', 'public/b.html', 'public/sitemap.xml', 'data/facts.json', 'data/page-checks.json'].map(get).join('') };
}

test('a matching page moves both dates, its history and the sitemap, and nothing else', async (t) => {
  const { reviewed: apply } = await reviewedLib();
  const s = approvedSite(t, { '/a': { tried: '2027-01-08', waiting: ['https://x.gov/1'] } }), b = s.get('public/b.html');
  apply({ root: s.root, today: '2027-01-15', base: s.base, approved: { matches: [{ href: '/a', sha: s.sha('public/a.html') }], changed: [], waiting: [], fees: ['fee.acro'] } });
  const a = s.get('public/a.html');
  assert.match(a, /Last reviewed <time datetime="2027-01-15">15 January 2027<\/time> · Last updated <time datetime="2027-01-15">15 January 2027</);
  assert.match(a, /<p class="x">15 January 2027, source review: Claude compared this page with its sources, and I approved the result\. No facts changed\.<\/p>\s*<p class="x">23 December/);
  assert.match(a, /The fee is \$675\./);
  assert.equal(s.get('public/b.html'), b);
  assert.match(s.get('public/sitemap.xml'), /com\/a<\/loc><lastmod>2027-01-15.*com\/b<\/loc><lastmod>2026-12-23/);
  assert.equal(s.get('data/page-checks.json').trim(), '{}');
  assert.equal(s.get('data/facts.json'), FACTS.replace('2026-12-30', '2027-01-15'), 'only the checked fee, and not its amount');
});

test('a page that changed since the check is refused and named, and no file is touched', async (t) => {
  const { reviewed: apply } = await reviewedLib();
  const s = approvedSite(t), was = s.all();
  assert.throws(() => apply({ root: s.root, today: '2027-01-15', base: s.base, approved: { matches: [{ href: '/b', sha: s.sha('public/b.html') }, { href: '/a', sha: 'old' }], changed: [], waiting: [], fees: [] } }), /\/a.*changed since it was checked/);
  assert.equal(s.all(), was);
});

test('a changed page needs its new wording in place first', async (t) => {
  const { reviewed: apply } = await reviewedLib();
  const s = approvedSite(t);
  const go = (full) => apply({ root: s.root, today: '2027-01-15', base: s.base, approved: { matches: [], waiting: [], fees: [], changed: [{ href: '/a', sha: s.sha('public/a.html'), full, entry: 'correction: the fee is now $700 (was $675).', changes: [{ old: 'The fee is $675', new: 'The fee is $700' }] }] } });
  assert.throws(() => go(true), /\/a.*new wording/);
  s.put('public/a.html', s.get('public/a.html').replace('$675', '$700'));
  go(false);
  assert.match(s.get('public/a.html'), /Last reviewed <time datetime="2026-12-10">/, 'not every source was read, so the review date stays');
  assert.match(s.get('public/a.html'), /Last updated <time datetime="2027-01-15">[\s\S]*15 January 2027, correction: the fee is now \$700 \(was \$675\)\./);
});

test('a page that could not be checked keeps its date, and waits', async (t) => {
  const { reviewed: apply } = await reviewedLib();
  const s = approvedSite(t), a = s.get('public/a.html');
  apply({ root: s.root, today: '2027-01-15', base: s.base, approved: { matches: [], changed: [], waiting: [{ href: '/a', waiting: ['https://x.gov/1'] }], fees: [] } });
  assert.equal(s.get('public/a.html'), a);
  assert.deepEqual(JSON.parse(s.get('data/page-checks.json')), { '/a': { tried: '2027-01-15', waiting: ['https://x.gov/1'] } });
});

test('every page that gets checked has a page history to write in', async () => {
  const { reviewedPages } = await import('../scripts/freshness/build.mjs');
  for (const p of reviewedPages('.')) assert.match(fs.readFileSync(p.file, 'utf8'), /<details class="page-history/, p.href);
});

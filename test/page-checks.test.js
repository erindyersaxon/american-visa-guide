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
  const m = await collect({ root, out, pages: ['a', 'b'].map((n) => ({ href: `/${n}`, title: n, date: '2026-12-10', file: `public/${n}.html` })), saved: [saveName('https://b.gov/blocked')], savedDir: '/copies', get, wait: 0, pdfText: () => null,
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
  pages: [{ href: '/a', title: 'Page A', date: '2026-12-10', sha: 's1', answer: [{ text: 'The fee is $675 [https://a.gov/fee].', marks: ['$675'] }, { text: 'Reply within 90 days.', marks: ['90 days'] }], links: [FEE, PDF] }],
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
  const r = { ...good(), claims: [{ page: 'Reply within 90 days', source: '/guide/nvc', says: 'Upload each document as a PDF', agrees: true, note: 'not about the days' }] };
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
  const { recordChange } = await import('../scripts/facts/fill.mjs');
  for (const p of reviewedPages('.')) assert.match(recordChange(fs.readFileSync(p.file, 'utf8'), 'a test entry.', '2031-05-06', p.href), /6 May 2031, a test entry\./, p.href);
});

test('a deadline with no year must be answered, and an as-of date need not be', async () => {
  const { mustAnswer } = await sourcesLib();
  assert.deepEqual(mustAnswer('<main><p>File by 15 October. Checked 3 May 2026.</p></main>', '/x').map((s) => s.marks), [['15 October']]);
  assert.deepEqual(mustAnswer('<main><p>Sources: INA 320 · 8 CFR 320.1. The fee is $5.</p></main>', '/x').map((s) => s.marks), [['$5']], 'a list of sources is not a claim');
});

test('a quote that agrees must hold the same figures as the page', async () => {
  const { figuresMissing } = await resultsLib();
  const none = (page, says) => assert.deepEqual(figuresMissing(page, says), [], `${page} / ${says}`);
  assert.deepEqual(figuresMissing('more than $125,000 at any time', 'more than $150,000 at any time'), ['$125,000']);
  assert.deepEqual(figuresMissing('until 15 November to file', 'October 15 for calendar-year taxpayers'), ['15 November']);
  assert.deepEqual(figuresMissing('within 90 days', 'within 30 days of signing'), ['90 days']);
  assert.deepEqual(figuresMissing('earn 125%', 'at least 100 percent'), ['125%']);
  none('until 15 October to file', 'October 15 for calendar-year taxpayers');
  none('a 30-day limit', 'within thirty (30) calendar days'); none('wait five years', '5 years of residence');
  none('pay $1,440', 'the fee is $1,440.00'); none('earn 125%', 'at least 125 percent'); none('See 8 CFR 213a.2', 'the sponsor must');
  const r = good(); r.claims[0].page = 'The fee is $675'; r.claims[0].says = 'You have 90 days to reply';
  assert.match(await problems(r), /\$675.*not in the quote/);
  r.claims[0].note = 'The source gives $600 and $75.'; assert.equal(await problems(r), '');
  const two = good(); two.claims.push({ page: 'The fee is $675', source: FEE, says: 'for each form. You have', agrees: true });
  assert.equal(await problems(two), '', 'two quotes can share one sentence of the page');
  const m = manifest(); m.sources[FEE].text = 'The paper filing\n[page 2]\nfee is now $675 for each form. You have 90 days to reply to us.';
  assert.equal(await problems(good(), m), '', 'a quote can run over the end of a PDF page');
});

test('a link that was not read is cited, or skipped with a reason', async () => {
  const m = manifest(); m.pages[0].links = [FEE, SHUT];
  assert.match(await problems(good(), m), /b\.gov\/shut.*was not read/);
  assert.equal(await problems({ ...good(), skipped: [{ source: SHUT, why: 'it only says where to apply' }] }, m), '');
  assert.match(await problems({ ...good(), skipped: [{ source: SHUT, why: ' ' }] }, m), /was not read/);
});

test('a claim with no source found stops the date', async () => {
  const { summarize } = await resultsLib();
  const r = good(); r.claims[1] = { page: 'Reply within 90 days', source: null };
  assert.equal(await problems(r), '');
  const s = summarize([r], manifest());
  assert.deepEqual(s.matches, []);
  assert.deepEqual(s.couldNotCheck, [{ href: '/a', waiting: [], why: ['No source found for "Reply within 90 days"'] }]);
});

test('a PDF becomes text when the computer can read it', async (t) => {
  const { collect } = await sourcesLib(), { saveName } = await pagesLib();
  const root = folder(t, { 'public/a.html': '<main><a href="https://a.gov/f.pdf">x</a><a href="https://b.gov/x">x</a></main>' });
  const get = async (u) => (u.endsWith('.pdf') ? { status: 200, finalUrl: u, type: 'application/pdf', body: Buffer.from('%PDF') } : { status: 403, finalUrl: u, type: '', body: Buffer.from('') });
  const run = (pdfText) => collect({ root, out: folder(t), pages: [{ href: '/a', title: 'a', date: 'x', file: 'public/a.html' }], saved: [saveName('https://b.gov/x')], savedDir: '/copies', get, wait: 0, pdfText }).then((m) => Object.values(m.sources).map((s) => s.state));
  assert.deepEqual(await run(() => LONG), ['read', 'read']);
  assert.deepEqual(await run(() => null), ['pdf', 'saved']);
});

test('a page with no source to wait for sits out 28 days too', async () => {
  const { pickPages } = await pagesLib();
  const pick = (today) => pickPages({ pages: [page('/a', '2026-12-10')], tried: { '/a': { tried: '2027-01-08', waiting: [] } }, saved: [], today }).length;
  assert.deepEqual([pick('2027-01-15'), pick('2027-02-05')], [0, 1]);
});

test('a source that refuses is recorded, with or without a folder of saved copies', async (t) => {
  const { addSource } = await sourcesLib();
  const out = folder(t, { 'manifest.json': '{"pages":[],"sources":{}}' }), u = 'https://travel.state.gov/x.html';
  await addSource(u, { root: '.', out, savedDir: undefined, get: async () => ({ status: 403, finalUrl: u, type: '', body: Buffer.from('') }) });
  const saved = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')).sources[u];
  assert.equal(saved.state, 'blocked');
  assert.ok(saved.saveAs);
});

test('figures are compared with their units, currency and month', async () => {
  const { figuresMissing } = await resultsLib();
  const missing = (page, says) => assert.equal(figuresMissing(page, says).length, 1, `${page} / ${says}`);
  const none = (page, says) => assert.deepEqual(figuresMissing(page, says), [], `${page} / ${says}`);
  missing('within 30 days', 'within 30 months of entry'); missing('pay £70', 'the fee is $70'); missing('pay $125', 'at least 125 percent');
  missing('over $1.5 million', 'over $1.5 billion'); missing('by 15 May', 'within 15 days you may reply'); missing('by 3 December', 'item 3: the decision is final');
  missing('within 30 business days', 'within 30 days'); missing('within 24 hours', 'within 24 days'); missing('the 08/24/26 edition', 'the 08/24/25 edition');
  none('over $1.5 million', 'over $1.5 million in all'); none('by 15 May', 'on or before May 15 each year'); none('the 08/24/26 edition', 'edition date 08/24/2026');
  none('4–6 weeks', 'takes 4-6 weeks'); none('pay $675', 'a fee of 675 dollars'); none('pay $20,573', '$20,573 for 2026');
  none('within 30 calendar days', 'within thirty days');
});

test('hours, month-first dates and long edition dates must be answered', async () => {
  const { mustAnswer } = await sourcesLib();
  assert.deepEqual(mustAnswer('<main><p>Reply within 24 hours. File by October 15. Checked October 3, 2026. Use the 08/24/2026 edition. Wait eighteen months.</p></main>', '/x').map((s) => s.marks), [['24 hours'], ['October 15'], ['08/24/2026'], ['eighteen months']]);
});

test('one figure cannot answer for another that ends the same way', async () => {
  const m = manifest(), text = 'It takes from 5 days to 15 days.';
  m.pages[0].answer = [{ text, marks: ['5 days', '15 days'] }];
  const local = { ...read, page: () => text };
  const { checkResult } = await resultsLib();
  const r = { href: '/a', sha: 's1', claims: [], notClaims: [{ page: '15 days', why: 'an example' }] };
  assert.match(checkResult(r, m, local, '2027-01-15').join(), /"5 days" is not answered/);
  r.notClaims[0].page = text;
  assert.deepEqual(checkResult(r, m, local, '2027-01-15'), []);
});

test('Erin sees how much was compared, and what the script could not check', async () => {
  const { summarize } = await resultsLib();
  const r = good(); r.claims[0].note = 'Two fees add up.'; r.claims[1] = { ...r.claims[1], source: PDF, where: 'page 3' };
  r.skipped = [{ source: SHUT, why: 'it only says where to apply' }];
  const s = summarize([r], manifest()), text = s.decisions[0].text;
  assert.match(text, /Page A: \S+\/a\n  2 claims compared/);
  assert.match(text, /The fee is \$675.*Two fees add up\./);
  assert.match(text, /b\.gov\/shut.*it only says where to apply/);
  assert.match(text, /1 quote.*script could not search/);
  assert.deepEqual(s.matches, [{ href: '/a', sha: 's1', claims: 2 }]);
  const c = good(); c.claims[0].note = 'Two fees add up.'; c.claims[1].agrees = false;
  c.changes = [{ old: 'Reply within 90 days', new: 'Reply within 87 days', source: FEE, says: 'x', kind: 'update', why: 'new rule' }];
  assert.match(summarize([c], manifest()).decisions[0].text, /Two fees add up\./, 'on a page with a change too');
});

test('a page with no claims is not said to match its sources', async (t) => {
  const { summarize } = await resultsLib();
  const r = { ...good(), claims: [], notClaims: [{ page: 'Reply within 90 days', why: 'an example' }] };
  const s = summarize([r], manifest());
  assert.equal(s.decisions[0].title, 'Page checks: 1 checked. 1 has nothing to compare.');
  assert.match(s.decisions[0].text, /Reply within 90 days.*an example/);
  assert.match(summarize([r, { ...good(), href: '/b' }], { ...manifest(), pages: [...manifest().pages, { ...manifest().pages[0], href: '/b' }] }).decisions[0].title, /2 checked\. 1 matches its sources\. 1 has nothing to compare\./);
  const { reviewed: apply } = await reviewedLib(), site = approvedSite(t);
  apply({ root: site.root, today: '2027-01-15', base: site.base, approved: { matches: [{ href: '/a', sha: site.sha('public/a.html'), claims: 0 }] } });
  assert.match(site.get('public/a.html'), /source review: Claude read this page and found no claims to compare with a source, and I approved the result\./);
});

test('wording from a real page goes into the email as it is', async () => {
  const { summarize } = await resultsLib(), { buildEmail } = await import('../scripts/friday/email.mjs');
  const r = good(); r.claims[0].agrees = false;
  r.changes = [{ old: 'Track My Visa [https://trackmyvisa.com/] says $675', new: 'Track My Visa [https://www.trackmyvisa.com] says $700', source: FEE, says: 'x', kind: 'update', why: 'Track My Visa changed it' }];
  const { decisions } = summarize([r], manifest());
  const { body } = buildEmail({ date: '2027-01-15', decisions, comingUp: [], published: [], status: { pages: 'x', uscis: 'x', zenodo: 'x' }, couldNotCheck: [] });
  assert.match(body, /Now: \[Track My Visa\]\(https:\/\/trackmyvisa\.com\) says \$675/);
});

test('an email address in the words for Erin is refused here, before the email', async () => {
  const r = good(); r.claims[0].note = 'Ask bookings@clinic.co.uk.';
  assert.match(await problems(r), /bookings@clinic\.co\.uk.*shorter/);
});

test('a new link counts only when the page has it', async (t) => {
  const { reviewed: apply } = await reviewedLib(), s = approvedSite(t);
  const link = (u) => sitePage(`Use the <a href="${u}">form page</a>.`), before = link('https://old.gov/gone');
  s.put('public/a.html', before);
  const go = () => apply({ root: s.root, today: '2027-01-15', base: () => before, approved: { changed: [{ href: '/a', sha: sha(before), full: true, entry: 'correction: a link.', changes: [{ old: 'form page [https://old.gov/gone]', new: 'form page [https://new.gov/x]' }] }] } });
  assert.throws(go, /new wording/);
  s.put('public/a.html', link('https://new.gov/x'));
  go();
  assert.match(s.get('public/a.html'), /correction: a link\./);
});

test('a page listed twice, or changed with no changes, is refused', async (t) => {
  const { reviewed: apply } = await reviewedLib(), { summarize } = await resultsLib();
  const s = approvedSite(t), was = s.all(), a = { href: '/a', sha: s.sha('public/a.html') }, entry = 'correction: x.';
  const no = (approved, why) => { assert.throws(() => apply({ root: s.root, today: '2027-01-15', base: s.base, approved }), why); assert.equal(s.all(), was); };
  no({ matches: [a, a] }, /\/a.*twice/);
  no({ matches: [a], waiting: [{ href: '/a', waiting: [] }] }, /\/a.*twice/);
  no({ changed: [{ ...a, full: true, entry, changes: [] }] }, /\/a.*no changes/);
  no({ changed: [{ ...a, full: true, entry }] }, /\/a.*no changes/);
  assert.throws(() => summarize([good(), good()], manifest()), /\/a.*two results/);
});

test('code in a page never counts as its words, however it is written', async () => {
  const { pageText } = await sourcesLib();
  assert.equal(pageText('<main><p>One<script>bad()</script >two</p><scr<!-- x -->ipt><p>5 < 6</p><!-- <p>gone</p> --><p>Last</p><!-- never closed <p>hidden</p></main>'), 'One two\nipt>\n5 < 6\nLast');
});

test('leaving a part out never joins the words on either side of it', async () => {
  const { mustAnswer } = await sourcesLib();
  assert.deepEqual(mustAnswer('<main>Pay $1<span data-stat="x">9</span>5 now.</main>', '/data/x').map((s) => s.marks), [['$1']]);
});

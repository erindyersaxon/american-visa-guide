// The weekly external link check: what it reads, how politely it asks, and how
// its summary sorts the results. No test here uses the network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CONFIG = read('scripts/links/lychee.toml');
const WORKFLOW = read('.github/workflows/link-check.yml');
const load = () => import('../scripts/links/summary.mjs');

const EXCLUDES = [...CONFIG.match(/^exclude = \[([\s\S]*?)^\]/m)[1].matchAll(/^\s*'([^']+)'/gm)].map((m) => new RegExp(m[1]));
const skipped = (url) => EXCLUDES.some((r) => r.test(url));

const row = (url, status, line = 1) => ({ url, status, span: { line, column: 1 } });
const report = (maps) => ({ successful: 1, errors: 1, timeouts: 0, cached: 0, success_map: {}, error_map: {}, timeout_map: {}, redirect_map: {}, ...maps });

test('the workflow runs weekly and by hand only, and can only read', () => {
  const on = WORKFLOW.match(/^on:\n([\s\S]*?)^\S/m)[1];
  assert.deepEqual([...on.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]), ['schedule', 'workflow_dispatch']);
  assert.match(WORKFLOW, /^permissions:\n {2}contents: read\n\n/m);
  assert.doesNotMatch(WORKFLOW, /: write/);
});

test('the lychee action is pinned to a full commit', () => {
  assert.match(WORKFLOW, /uses: lycheeverse\/lychee-action@[0-9a-f]{40} # v/);
});

test('every file the workflow names exists', () => {
  const files = WORKFLOW.match(/args: >-\n([\s\S]*?)\n {10}format:/)[1].match(/(?:public|scripts)\/[^\s']+/g);
  assert.ok(files.length >= 6);
  for (const f of files) assert.ok(fs.existsSync(path.join(ROOT, f.split('/*')[0])), `${f} is missing`);
});

test('the site itself, fonts and analytics are skipped; sources are not', () => {
  for (const url of ['https://www.americanvisaguide.com/guide', 'https://americanvisaguide.com/', 'https://fonts.gstatic.com/x', 'https://www.clarity.ms/tag/']) {
    assert.ok(skipped(url), `${url} should be skipped`);
  }
  for (const url of ['https://www.uscis.gov/i-130', 'https://my.uscis.gov/', 'https://github.com/erindyersaxon/american-visa-guide', 'https://trackmyvisa.com/', 'https://ko-fi.com/x']) {
    assert.ok(!skipped(url), `${url} should be checked`);
  }
});

test('the user agent is generic and holds no contact details', () => {
  const agent = CONFIG.match(/^user_agent = "([^"]+)"/m)[1];
  assert.match(agent, /link checker/);
  assert.doesNotMatch(agent, /@|https?:|american|chrome|safari|firefox/i);
});

test('escaped quotes in JS files do not end up in an address', () => {
  const run = (f) => execFileSync(path.join(ROOT, 'scripts/links/unescape.sh'), [path.join(ROOT, f)], { encoding: 'utf8' });
  const js = 'public/js/checklist-data.js';
  assert.match(read(js), /href=\\"https:/, 'the file still writes links this way');
  assert.doesNotMatch(run(js), /https?:[^\s"'<>]*\\/);
  assert.equal(run(js).split('\n').length, read(js).split('\n').length, 'line numbers hold');
  assert.equal(run('public/index.html'), read('public/index.html'));
});

test('404, 410 and a missing site name are likely dead; the rest need a look', async () => {
  const { sortLinks } = await load();
  const failed = { text: 'Connection failed', details: 'Connection failed' };
  const { dead, manual } = await sortLinks(report({
    error_map: {
      'public/a.html': [
        row('https://x.gov/gone', { text: '404 Not Found', code: 404 }, 7),
        row('https://x.gov/removed', { text: '410 Gone', code: 410 }),
        row('https://nosuch.example/', failed),
        row('https://refuses.example/', failed),
        row('https://x.gov/blocked', { text: '403 Forbidden', code: 403 }),
        row('https://x.gov/busy', { text: '429 Too Many Requests', code: 429 }),
        row('https://x.gov/broken', { text: '503 Service Unavailable', code: 503 }),
      ],
      'public/b.html': [row('https://x.gov/gone', { text: '404 Not Found', code: 404 }, 9)],
    },
    timeout_map: { 'public/a.html': [row('https://slow.gov/', { text: 'Timeout', details: 'Request timed out' })] },
  }), async (host) => host !== 'nosuch.example');
  assert.deepEqual(dead.map((l) => l.url), ['https://nosuch.example/', 'https://x.gov/gone', 'https://x.gov/removed']);
  assert.deepEqual(dead[1].pages, ['public/a.html:7', 'public/b.html:9']);
  assert.deepEqual(manual.map((l) => l.url), ['https://refuses.example/', 'https://slow.gov/', 'https://x.gov/blocked', 'https://x.gov/broken', 'https://x.gov/busy']);
});

test('a repeated link keeps its real reason and appears once', async () => {
  const { sortLinks } = await load();
  const { dead, manual } = await sortLinks(report({
    error_map: {
      'a.html': [row('https://x.gov/a', { text: 'Error (cached)', details: 'Error (cached)' }), row('https://x.gov/b', { text: 'Error (cached)', code: 404 })],
      'b.html': [row('https://x.gov/a', { text: 'Rejected status code: 403 Forbidden', code: 403 }), row('https://x.gov/b', { text: 'Rejected status code: 404 Not Found', code: 404 })],
    },
  }), async () => false);
  assert.deepEqual(manual, [{ url: 'https://x.gov/a', reason: '403 Forbidden', pages: ['a.html:1', 'b.html:1'] }]);
  assert.deepEqual(dead, [{ url: 'https://x.gov/b', reason: '404 Not Found', pages: ['a.html:1', 'b.html:1'] }]);
});

test('a 403 from a site that served its other pages is listed first', async () => {
  const { sortLinks } = await load();
  const forbidden = { text: '403 Forbidden', code: 403 };
  const { suspect, manual } = await sortLinks(report({
    success_map: { 'a.html': [1, 2, 3, 4, 5].map((n) => row(`https://open.gov/${n}`, { text: '200 OK', code: 200 })) },
    error_map: { 'a.html': [row('https://open.gov/gone', forbidden), row('https://shut.gov/a', forbidden)] },
  }));
  assert.deepEqual(suspect.map((l) => l.url), ['https://open.gov/gone']);
  assert.deepEqual(manual.map((l) => l.url), ['https://shut.gov/a']);
});

test('a redirect to a homepage or an error page needs a look; others do not', async () => {
  const { suspectRedirect } = await load();
  assert.ok(suspectRedirect('https://x.gov/forms/a', 'https://www.x.gov/'));
  assert.ok(suspectRedirect('https://x.gov/forms/a', 'https://x.gov/page-not-found'));
  assert.equal(suspectRedirect('https://x.gov/', 'https://www.x.gov/'), null);
  assert.equal(suspectRedirect('https://x.gov/a', 'https://x.gov/new/a'), null);
  assert.equal(suspectRedirect('https://x.gov/a', 'https://x.gov/terrors-of-tax'), null);
});

test('a redirect to a block page counts as a refusal, not a suspect', async () => {
  const { sortLinks } = await load();
  const to = (origin, url) => ({ origin, redirects: [{ url, code: 302 }] });
  const { suspect, manual } = await sortLinks(report({
    redirect_map: { 'a.html': [
      to('https://www.ecfr.gov/current/title-8/section-103.2', 'https://unblock.federalregister.gov/'),
      to('https://x.gov/forms/a', 'https://x.gov/'),
    ] },
  }));
  assert.deepEqual(manual.map((l) => l.url), ['https://www.ecfr.gov/current/title-8/section-103.2']);
  assert.deepEqual(suspect.map((l) => l.url), ['https://x.gov/forms/a']);
});

test('a check that did not work is reported as a fault, not as a clean result', async () => {
  const { faultIn, sortLinks, toMarkdown } = await load();
  assert.equal(faultIn(report(), 0), null);
  assert.equal(faultIn(report(), 2), null);
  assert.ok(faultIn(report(), 1));
  assert.ok(faultIn(report(), NaN));
  assert.ok(faultIn(null, 0));
  assert.ok(faultIn({ successful: 0, errors: 0, timeouts: 0 }, 0));
  assert.match(toMarkdown(report(), await sortLinks(report())), /\*\*0 likely dead\*\*/);
});

test('the summary asks for the embassy finder check after 30 days', async () => {
  const { finderReminder } = await load();
  const checked = { list: '2026-12-26', ban: '2027-01-10', notices: '2027-01-10' };
  assert.equal(finderReminder(checked, new Date('2027-01-25T23:00:00Z')), '');
  const text = finderReminder(checked, new Date('2027-01-26T01:00:00Z'));
  assert.match(text, /docs\/embassy-finder\.md/);
  assert.match(text, /26 December 2026/);
  // The finder hides itself for each of these, so the reminder has to speak up.
  for (const bad of [{ list: '' }, { ...checked, ban: 'soon' }, { list: checked.list }]) {
    assert.match(finderReminder(bad, new Date('2027-01-10')), /docs\/embassy-finder\.md/);
  }
});

// How the Wednesday refresh opens, holds and publishes its pull request.
// See docs/weekly-refresh.md. The scripts run for real in a temporary git
// repository, with a stand-in for GitHub's gh command.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const SCRIPTS = path.join(ROOT, 'scripts/data-snapshots');
const PAGES = ['wait-times', 'interview-letters', 'interviews', 'dashboard'].map((n) => `public/data/${n}.html`);
const ALL = [...PAGES, 'public/sitemap.xml'];

// A repository with the job's five files, a bare origin, and a gh that logs
// its arguments and runs the given shell lines.
function workspace(t, gh) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avg-weekly-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const repo = path.join(dir, 'repo'), origin = path.join(dir, 'origin.git'), bin = path.join(dir, 'bin');
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const write = (f, text) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), text); };
  const commit = (message) => { git('add', '-A'); git('commit', '-qm', message); return git('rev-parse', 'HEAD'); };
  fs.mkdirSync(repo); fs.mkdirSync(bin);
  execFileSync('git', ['init', '-q', '--bare', origin]);
  git('init', '-q', '-b', 'main');
  for (const f of ALL) write(f, 'old');
  commit('start');
  git('remote', 'add', 'origin', origin);
  git('push', '-q', 'origin', 'main');
  const ghLog = path.join(dir, 'gh.log');
  fs.writeFileSync(ghLog, '');
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/bash\necho "$*" >> "${ghLog}"\nfor a; do [ "$last" = --jq ] && filter=$a; last=$a; done\nanswer() { if [ -n "$filter" ]; then jq -r "$filter"; else cat; fi; }\n${gh}\n`, { mode: 0o755 });
  const run = (command, args, env = {}) => spawnSync(command, args, { cwd: repo, encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, HOME: dir, ...env } });
  return { dir, repo, git, write, commit, run, log: () => fs.readFileSync(ghLog, 'utf8') };
}

test('the last approved pages are saved without cutting off the local history', (t) => {
  const w = workspace(t, 'answer < "$LIST"');
  for (const f of ALL) w.write(f, 'approved');
  const sha = w.commit('approved figures');
  for (const f of ALL) w.write(f, 'newer');
  const newer = w.commit('newer figures');
  w.git('push', '-q', 'origin', 'main');
  const list = path.join(w.dir, 'list.json'), out = path.join(w.dir, 'approved');
  const pr = (mergedAt, login, oid, isCrossRepository = false) => ({ mergedAt, mergedBy: { login }, mergeCommit: { oid }, isCrossRepository });
  fs.writeFileSync(list, JSON.stringify([
    pr('2027-01-20', 'o', newer, true), // from someone's fork
    pr('2027-01-13', 'app/github-actions', newer), // merged by the job
    pr('2027-01-06', 'o', sha),
  ]));
  const r = w.run('bash', [path.join(SCRIPTS, 'last-approved.sh'), out], { LIST: list, GITHUB_REPOSITORY: 'o/r', GITHUB_REPOSITORY_OWNER: 'o' });
  assert.equal(r.status, 0, r.stderr);
  for (const f of PAGES.slice(0, 3)) assert.equal(fs.readFileSync(path.join(out, f), 'utf8'), 'approved');
  assert.equal(w.git('rev-parse', '--is-shallow-repository'), 'false');
});

test('with nothing approved yet, no pages are saved', (t) => {
  const w = workspace(t, 'true');
  const out = path.join(w.dir, 'approved');
  const r = w.run('bash', [path.join(SCRIPTS, 'last-approved.sh'), out], { GITHUB_REPOSITORY: 'o/r', GITHUB_REPOSITORY_OWNER: 'o' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(fs.readdirSync(out), []);
});

// Runs the step that opens the pull request. open is the number of one that is
// already open; others counts commits on it that the job did not make.
function openPr(t, { env = {}, open, others = 0, fork = false } = {}) {
  const w = workspace(t, `case "$1 $2" in
  "pr list") echo '${JSON.stringify([...(fork ? [{ number: 5, isCrossRepository: true }] : []), ...(open ? [{ number: open, isCrossRepository: false }] : [])])}' | answer ;;
  "pr view") echo "${others}" ;;
  "pr create") echo "https://github.com/o/r/pull/9" ;;
esac`);
  for (const f of ALL) w.write(f, 'new');
  const body = path.join(w.dir, 'body.md'), output = path.join(w.dir, 'output');
  fs.writeFileSync(body, 'The figures.\n');
  fs.writeFileSync(output, '');
  const r = w.run('bash', [path.join(SCRIPTS, 'open-pull-request.sh'), body], {
    TITLE: 'Figures', DRAFT: 'false', TESTS: 'success', PAGES: 'success', RUN: 'https://example.com/run', GITHUB_REPOSITORY: 'o/r', GITHUB_OUTPUT: output, ...env,
  });
  const pushed = spawnSync('git', ['rev-parse', '--verify', '-q', 'data/weekly-refresh'], { cwd: path.join(w.dir, 'origin.git'), encoding: 'utf8' }).stdout.trim();
  const outputs = Object.fromEntries(fs.readFileSync(output, 'utf8').split('\n').filter(Boolean).map((l) => l.split('=')));
  return { ...r, pushed, outputs, body: fs.readFileSync(body, 'utf8'), log: w.log() };
}

test('a clean week reports its number, its commit and that it is not a draft', (t) => {
  const r = openPr(t);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.pushed, /^[0-9a-f]{40}$/);
  assert.deepEqual(r.outputs, { number: '9', head: r.pushed, draft: 'false' });
});

test('an open pull request is updated and keeps its number', (t) => {
  const r = openPr(t, { open: 7 });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.outputs, { number: '7', head: r.pushed, draft: 'false' });
  assert.doesNotMatch(r.log, /pr create/);
});

test('a failed check is reported as a draft', (t) => {
  const r = openPr(t, { env: { PAGES: 'failure' } });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.outputs.draft, 'true');
  assert.match(r.log, /pr create .*--title Read first: Figures .*--draft/);
});

test('a pull request with someone else’s commits is left alone, and nothing is reported', (t) => {
  const r = openPr(t, { open: 7, others: 1, env: { PUBLISH: 'on' } });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.outputs, {});
  assert.equal(r.pushed, '');
  assert.match(r.log, /pr comment 7/);
  assert.doesNotMatch(r.body, /publishes it by itself/, 'the comment carries this text');
});

test('a pull request from a fork with the same branch name is ignored', (t) => {
  const r = openPr(t, { fork: true, others: 1 });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.outputs.number, '9');
  assert.doesNotMatch(r.log, /pr comment/);
});

test('the pull request says what happens next', (t) => {
  const last = (env) => openPr(t, { env }).body;
  const waits = /\nNothing is live until you merge\.\n/;
  const itself = /\nThis is a clean week, so the job publishes it by itself\. You don't need to do anything\.\n/;
  const off = /\nPublishing is switched off, so nothing is live until you merge\.\n/;
  assert.match(last({ DRAFT: 'true', PUBLISH: 'on' }), waits);
  assert.match(last({ TESTS: 'failure', PUBLISH: 'on' }), waits);
  assert.match(last({ PUBLISH: 'on' }), itself);
  for (const PUBLISH of ['', 'off', 'ON']) assert.match(last({ PUBLISH }), off);
});

const publish = () => import('../scripts/data-snapshots/publish.mjs');
const clean = { draft: false, files: ['public/data/wait-times.html', 'public/sitemap.xml'], dirty: [], emails: ['data-bot@users.noreply.github.com'], mainChanges: [] };
const page = (asOf, n) => `<script type="application/json" id="av-snapshot">{"as_of":"${asOf}","data":{"n":${n}}}</script>`;
const dash = (d) => `<main data-count-to="${d}">`;

test('a clean week has nothing in its way', async () => {
  const { blockers } = await publish();
  assert.deepEqual(blockers(clean), []);
  assert.deepEqual(blockers({ ...clean, mainChanges: ['data/news-queue.json'] }), []);
});

test('each of these stops a merge', async () => {
  const { blockers } = await publish();
  const stops = (change, why) => { const b = blockers({ ...clean, ...change }); assert.equal(b.length, 1); assert.match(b[0], why); };
  stops({ draft: true }, /needs reading/);
  stops({ files: [...clean.files, 'public/about.html'] }, /public\/about\.html/);
  stops({ files: [] }, /no files/);
  stops({ dirty: ['package-lock.json'] }, /package-lock\.json/);
  stops({ emails: [...clean.emails, 'someone@example.com'] }, /commits the weekly job did not make/);
  stops({ mainChanges: ['public/index.html'] }, /site changed while the checks ran/);
});

test('a page is live only when its figures match, not just its date', async () => {
  const { isLive } = await publish();
  assert.equal(isLive(page('2027-01-13', 2), page('2027-01-13', 2)), true);
  assert.equal(isLive(page('2027-01-13', 2), page('2027-01-13', 1)), false);
  assert.equal(isLive(dash('2027-01-13'), dash('2027-01-13')), true);
  assert.equal(isLive(dash('2027-01-13'), dash('2027-01-06')), false);
  assert.equal(isLive(page('2027-01-13', 2), '<title>Homepage</title>'), false);
});

test('it waits for a slow deploy, survives a network error, and names pages that never change', async () => {
  const { waitUntilLive } = await publish();
  let calls = 0;
  const base = { pages: ['public/data/wait-times.html'], read: () => page('2027-01-13', 2), sleep: async () => {} };
  const slow = async () => { calls += 1; if (calls === 1) throw new Error('offline'); return page(calls < 3 ? '2027-01-06' : '2027-01-13', 2); };
  assert.deepEqual(await waitUntilLive({ ...base, fetchText: slow }), []);
  assert.equal(calls, 3);
  assert.deepEqual(await waitUntilLive({ ...base, tries: 2, fetchText: async () => page('2027-01-06', 2) }), base.pages);
});

// Runs the whole publishing step. live is what the website answers with.
async function publishRun(t, { env = {}, merge = 'exit 0', moveMain, live } = {}) {
  const w = workspace(t, `case "$1 $2" in
  "pr view") echo '{"files":[{"path":"public/data/wait-times.html"}],"commits":[{"authors":[{"email":"data-bot@users.noreply.github.com"}]}]}' ;;
  "pr merge") ${merge} ;;
esac`);
  const base = w.git('rev-parse', 'HEAD');
  if (moveMain) { w.write(moveMain, 'moved'); w.commit('main moves'); w.git('push', '-q', 'origin', 'main'); }
  w.git('switch', '-qc', 'data/weekly-refresh', base);
  for (const f of PAGES) w.write(f, f.includes('dashboard') ? dash('2027-01-13') : page('2027-01-13', 2));
  const head = w.commit('figures');
  const asked = [];
  const site = http.createServer((q, res) => { asked.push(q.url); res.end(live?.(q.url) ?? 'Homepage'); });
  await new Promise((ok) => site.listen(0, '127.0.0.1', ok));
  t.after(() => site.close());
  const summary = path.join(w.dir, 'summary');
  fs.writeFileSync(summary, '');
  const child = spawn(process.execPath, [path.join(SCRIPTS, 'publish.mjs')], { cwd: w.repo, env: {
    PATH: `${path.join(w.dir, 'bin')}:${process.env.PATH}`, HOME: w.dir, NUMBER: '9', HEAD_SHA: head, BASE_SHA: base, DRAFT: 'false',
    GITHUB_STEP_SUMMARY: summary, PUBLISH_RETRY_MS: '1', PUBLISH_SITE: `http://127.0.0.1:${site.address().port}`, ...env,
  } });
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  const status = await new Promise((ok) => child.on('close', ok));
  return { status, stderr, head, asked, summary: fs.readFileSync(summary, 'utf8'), log: w.log() };
}
const published = (url) => (url.includes('dashboard') ? dash('2027-01-13') : page('2027-01-13', 2));

test('with the switch off, nothing is merged', async (t) => {
  for (const PUBLISH of [undefined, 'off', 'ON']) {
    const r = await publishRun(t, { env: PUBLISH ? { PUBLISH } : {} });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.summary, /Would have merged pull request 9\. Publishing is switched off\./);
    assert.doesNotMatch(r.log, /pr (merge|comment)/);
  }
});

test('a held week is never merged, even with the switch on', async (t) => {
  const r = await publishRun(t, { env: { PUBLISH: 'on', DRAFT: 'true' } });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.log, /pr (merge|comment)/);
});

test('if the site changed while the checks ran, it says so and does not merge', async (t) => {
  const r = await publishRun(t, { env: { PUBLISH: 'on' }, moveMain: 'public/index.html' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.log, /pr comment 9/);
  assert.match(r.summary, /site changed while the checks ran/);
  assert.doesNotMatch(r.log, /pr merge/);
});

test('with the switch on, it merges only the commit that was checked', async (t) => {
  const r = await publishRun(t, { env: { PUBLISH: 'on' }, merge: 'exit 1' });
  assert.notEqual(r.status, 0);
  assert.equal(r.log.split('\n').filter((l) => l === `pr merge 9 --squash --match-head-commit ${r.head}`).length, 5);
  assert.deepEqual(r.asked, [], 'the live site is not checked');
});

test('a clean week is merged once and checked on the live site', async (t) => {
  const r = await publishRun(t, { env: { PUBLISH: 'on' }, moveMain: 'data/news-queue.json', live: published });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.log.match(/pr merge/g).length, 1);
  assert.match(r.summary, /Published, and checked on the live site\./);
  for (const f of PAGES) assert.ok(r.asked.some((u) => u.startsWith(`${f.replace('public', '').replace('.html', '')}?cb=`)), f);
});

test('if the live pages never change, the job fails and names them', async (t) => {
  const r = await publishRun(t, { env: { PUBLISH: 'on' }, live: (u) => (u.includes('interviews') ? page('2027-01-06', 1) : published(u)) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Merged, but these pages do not show the new figures after 15 minutes: \/data\/interviews\n/);
});

test('if the site changes between two tries to merge, it stops', async (t) => {
  // The first try is refused because something else was merged just before it.
  const merge = `if [ ! -e moved ]; then touch moved; git worktree add -q ../other origin/main && cd ../other && echo x > public/index.html && git add -A && git -c user.name=e -c user.email=e@example.com commit -qm other && git push -q origin HEAD:main; exit 1; fi`;
  const r = await publishRun(t, { env: { PUBLISH: 'on' }, merge, live: published });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.log.match(/pr merge/g).length, 1);
  assert.match(r.log, /pr comment 9/);
  assert.match(r.summary, /site changed while the checks ran.*public\/index\.html/);
  assert.doesNotMatch(r.summary, /Published, and/);
});

test('if the site changes at the moment of the merge, the job fails and says so', async (t) => {
  const merge = `git worktree add -q ../other origin/main && cd ../other && echo x > public/index.html && git add -A && git -c user.name=e -c user.email=e@example.com commit -qm other && git push -q origin HEAD:main; exit 0`;
  const r = await publishRun(t, { env: { PUBLISH: 'on' }, merge, live: published });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Merged, but the site changed at the same moment, so the checks did not cover it: public\/index\.html/);
});

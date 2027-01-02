// How the Wednesday refresh opens, holds and publishes its pull request.
// See docs/weekly-refresh.md. The scripts run for real in a temporary git
// repository, with a stand-in for GitHub's gh command.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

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
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/bash\necho "$*" >> "${ghLog}"\n${gh}\n`, { mode: 0o755 });
  const run = (command, args, env = {}) => spawnSync(command, args, { cwd: repo, encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, HOME: dir, ...env } });
  return { dir, repo, git, write, commit, run, log: () => fs.readFileSync(ghLog, 'utf8') };
}

test('the last approved pages are saved without cutting off the local history', (t) => {
  const w = workspace(t, 'cat "$SHA_FILE"');
  for (const f of ALL) w.write(f, 'approved');
  const sha = w.commit('approved figures');
  for (const f of ALL) w.write(f, 'newer');
  w.commit('newer figures');
  w.git('push', '-q', 'origin', 'main');
  const shaFile = path.join(w.dir, 'sha'), out = path.join(w.dir, 'approved');
  fs.writeFileSync(shaFile, sha);
  const r = w.run('bash', [path.join(SCRIPTS, 'last-approved.sh'), out], { SHA_FILE: shaFile, GITHUB_REPOSITORY: 'o/r', GITHUB_REPOSITORY_OWNER: 'o' });
  assert.equal(r.status, 0, r.stderr);
  for (const f of PAGES.slice(0, 3)) assert.equal(fs.readFileSync(path.join(out, f), 'utf8'), 'approved');
  assert.match(w.log(), /mergedBy\.login == "o"/);
  assert.equal(w.git('rev-parse', '--is-shallow-repository'), 'false');
});

test('with nothing approved yet, no pages are saved', (t) => {
  const w = workspace(t, 'true');
  const out = path.join(w.dir, 'approved');
  const r = w.run('bash', [path.join(SCRIPTS, 'last-approved.sh'), out], { GITHUB_REPOSITORY: 'o/r', GITHUB_REPOSITORY_OWNER: 'o' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(fs.readdirSync(out), []);
});

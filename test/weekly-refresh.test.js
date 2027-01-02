// The Wednesday refresh of the members' figures. See docs/weekly-refresh.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const weekly = () => import('../scripts/data-snapshots/weekly.mjs');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const snap = (f) => JSON.parse(read(f).match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);
const WAITS = 'public/data/wait-times.html', LETTERS = 'public/data/interview-letters.html';
const INTERVIEWS = 'public/data/interviews.html', DASHBOARD = 'public/data/dashboard.html';
const plain = (s) => s.split(/<[^>]*>/).join('').replace(/&#8217;|&rsquo;/g, '’');

// The figures the pages hold now, as one payload on a later day.
function payload(change = () => {}, days = 7) {
  const from = snap(WAITS).as_of;
  const day = new Date(Date.parse(from) + days * 864e5).toISOString().slice(0, 10);
  const data = structuredClone({ ...snap(INTERVIEWS).data, ...snap(LETTERS).data, ...snap(WAITS).data });
  data.il_since[0].days_since += days;
  change(data);
  return { generated_at: `${day}T12:00:00Z`, data };
}
const phase = (d, label) => d.phases.find((p) => p.label === label);
const history = (html) => [...html.slice(html.indexOf('id="page-history"')).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1]));

test('every marked number matches the figures its page holds', async () => {
  const { memberValues, fillMembers, PAGES } = await weekly();
  const data = { ...snap(LETTERS).data, ...snap(WAITS).data };
  for (const f of PAGES) {
    const own = f === DASHBOARD ? snap(WAITS) : snap(f);
    const r = fillMembers(read(f), memberValues({ ...data, ...own.data }, own.as_of), f);
    assert.deepEqual(r.changes, [], f);
    assert.deepEqual(r.missing, [], f);
    assert.ok(r.marks > 0, `${f} has marks`);
  }
});

test('an unknown or unreadable mark is an error', async () => {
  const { fillMembers } = await weekly();
  assert.throws(() => fillMembers('<span data-member="nope">1</span>', new Map(), 'x'), /nope/);
  assert.throws(() => fillMembers('<span data-member="a"><b>1</b></span>', new Map([['a', '1']]), 'x'), /cannot be read/);
});

test('a week with no new figures moves only dates and ages', async () => {
  const { update } = await weekly();
  const p = payload(), r = update({ read, payload: p });
  assert.equal(r.draft, false);
  assert.match(r.title, /dates only/);
  const html = r.files.get(WAITS), day = p.generated_at.slice(0, 10);
  assert.ok(html.includes(`<time data-av-asof datetime="${day}">`));
  assert.ok(r.files.get(DASHBOARD).includes(`data-count-to="${day}"`));
  assert.match(history(html)[0], /, dates only: /);
  assert.match(r.files.get('public/sitemap.xml'), new RegExp(`/data/wait-times</loc>\\s*<lastmod>${day}<`));
  assert.equal(html.match(/Last reviewed <time datetime="([^"]*)"/)[1], read(WAITS).match(/Last reviewed <time datetime="([^"]*)"/)[1], 'a refresh is not a review');
  // The next quiet week replaces that entry.
  const next = update({ read: (f) => r.files.get(f) ?? read(f), payload: payload(() => {}, 14) });
  assert.equal(history(next.files.get(WAITS)).length, history(html).length);
  assert.notEqual(history(next.files.get(WAITS))[0], history(html)[0]);
});

test('running it again on the same figures changes nothing', async () => {
  const { update } = await weekly();
  const p = payload(), r = update({ read, payload: p });
  const again = update({ read: (f) => r.files.get(f) ?? read(f), payload: p });
  assert.equal(again.files.size, 0);
});

test('a changed median is filled, recorded and listed to read', async () => {
  const { update } = await weekly();
  let was;
  const r = update({ read, payload: payload((d) => { const p = phase(d, 'DQ to interview letter'); was = p.median_days; p.median_days += 3; }) });
  assert.equal(r.draft, false);
  assert.ok(plain(r.files.get(WAITS)).includes(`Plan for longer than ${was + 3} days.`));
  assert.match(history(r.files.get(WAITS))[0], new RegExp(`data update: .*DQ to interview letter, ${was + 3} days \\(was ${was}\\)`));
  assert.match(r.title, /1 median changed/);
  // The dashboard draws live figures, so its entry makes no claim about them.
  const dash = history(r.files.get(DASHBOARD))[0];
  assert.match(dash, /charts here use live figures/);
  assert.doesNotMatch(dash, /no medians|No other figures/);
  assert.match(r.body, new RegExp(`\\| DQ to interview letter \\| ${was} days \\| ${was + 3} days \\|`));
  assert.match(r.body, /Read these yourself[\s\S]*Plan for longer than/);
  assert.doesNotMatch(r.body, /until you merge/, 'the next step knows whether the job publishes this');
});

test('changed member counts are said without claiming a median moved', async () => {
  const { update } = await weekly();
  const r = update({ read, payload: payload((d) => { phase(d, 'Fees paid to documents submitted').n += 1; }) });
  assert.match(history(r.files.get(WAITS))[0], /data update: .*Some member counts changed, but no medians/);
  assert.match(history(r.files.get(INTERVIEWS))[0], /dates only/);
});

test('changes that need judgment make a draft', async () => {
  const { update } = await weekly();
  const draft = (change, why) => {
    const r = update({ read, payload: payload(change) });
    assert.equal(r.draft, true, String(why));
    assert.match(r.body, /^## Read this first/);
    assert.match(r.body, why);
    return r;
  };
  const r = draft((d) => { d.il_since[0].last_drop = '2027-01-04'; }, /new IL drop/);
  assert.match(plain(r.body), /London sent a drop on 7 December 2026/, 'sentences about the last drop are listed');
  draft((d) => { d.awaiting_il = d.awaiting_il.slice(1); }, /earliest DQ month/);
  draft((d) => { d.awaiting_il = []; }, /no figure/);
  draft((d) => { phase(d, 'DQ to interview letter').median_days += 11; }, /more than 10 days/);
  draft((d) => { phase(d, 'Fees paid to documents submitted').median_days = null; }, /disappeared/);
  draft((d) => { d.key_stats.find((k) => k.metric === 'total_members').value -= 1; }, /member count fell/);
});

const LETTER = 'DQ to interview letter';
const approved = (change = () => {}) => { const d = payload().data; change(d); return d; };

test('small moves that add up to more than 10 days since Erin last approved make a draft', async () => {
  const { update } = await weekly();
  const now = payload((d) => { phase(d, LETTER).median_days += 3; });
  const r = update({ read, payload: now, baseline: approved((d) => { phase(d, LETTER).median_days -= 8; }) });
  assert.equal(r.draft, true);
  assert.match(r.body, /DQ to interview letter has moved by more than 10 days since you last approved these figures, from \d+ days to \d+ days/);
});

test('exactly 10 days since the last approval is still clean, and so is a move that came back', async () => {
  const { update } = await weekly();
  const now = payload((d) => { phase(d, LETTER).median_days += 3; });
  assert.equal(update({ read, payload: now, baseline: approved((d) => { phase(d, LETTER).median_days -= 7; }) }).draft, false);
  assert.equal(update({ read, payload: now, baseline: approved() }).draft, false);
});

test('a move over 10 days this week is reported once, not twice', async () => {
  const { update } = await weekly();
  const r = update({ read, payload: payload((d) => { phase(d, LETTER).median_days += 11; }), baseline: approved() });
  assert.equal(r.body.match(/- .*DQ to interview letter.*moved by more than 10 days/g).length, 1);
});

test('a median Erin has never approved is held as soon as it changes', async () => {
  const { update } = await weekly();
  const newest = (d) => d.dq_quarters.filter((q) => q.complete && q.median_days != null).at(-1);
  const never = approved((d) => { newest(d).median_days = null; });
  assert.equal(update({ read, payload: payload(), baseline: never }).draft, false, 'its first appearance was clean, and it has not changed');
  const r = update({ read, payload: payload((d) => { newest(d).median_days += 9; }), baseline: never });
  assert.equal(r.draft, true);
  assert.match(r.body, /The median for Wait to letter, DQ’d .* has changed since it first appeared, and you have not approved a figure for it\. It was \d+ days and is now \d+ days\./);
});

test('no approved version to compare with makes a draft', async () => {
  const { update, baselineFrom } = await weekly();
  assert.equal(baselineFrom(path.join(ROOT, 'no-such-folder')), null);
  const r = update({ read, payload: payload(), baseline: null });
  assert.equal(r.draft, true);
  assert.match(r.body, /last figures you approved could not be found/);
});

test('older figures than the pages hold are refused', async () => {
  const { update } = await weekly();
  assert.throws(() => update({ read, payload: payload(() => {}, -1) }), /older/);
});

test('only the publishing step can merge, and packages never see the key', () => {
  const yml = read('.github/workflows/data-refresh.yml');
  assert.doesNotMatch(yml, /pr merge|secrets\.(?!GITHUB_TOKEN)/);
  assert.match(yml, /cron: '43 12 \* \* 3'/);
  assert.match(yml, /persist-credentials: false/);
  assert.match(yml, /PUBLISH: \$\{\{ vars\.PUBLISH_CLEAN_FIGURES \}\}/);
  const steps = yml.split(/\n {6}- /).slice(1);
  const withKey = steps.filter((s) => s.includes('GH_TOKEN:'));
  assert.deepEqual(withKey.map((s) => s.match(/(last-approved\.sh|open-pull-request\.sh|publish\.mjs)/)?.[1]), ['last-approved.sh', 'open-pull-request.sh', 'publish.mjs']);
  for (const s of withKey) assert.doesNotMatch(s, /npm |npx /);
  for (const run of ['npm run data:weekly', '--baseline', 'npm test', 'npm run test:pages']) assert.ok(yml.includes(run), run);
});

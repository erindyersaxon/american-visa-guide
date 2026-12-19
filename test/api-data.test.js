// Characterization tests for /api/data: run the real handler on synthetic
// London rows with the clock frozen, and pin its published statistics.
// UPDATE_GOLDEN=1 rewrites test/fixtures/api-data-golden.json from the current code.
const test = require('node:test');
const { mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROWS = require('./fixtures/api-data-rows.json');
const GOLDEN = path.join(__dirname, 'fixtures', 'api-data-golden.json');
const NOW = '2026-10-25T12:00:00Z';

async function runHandler(rows, nowISO, query) {
  const { default: handler } = await import('../api/data.js');
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://fixture.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fixture-key';
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(rows)) });
  mock.timers.enable({ apis: ['Date'], now: new Date(nowISO) });
  let body, status = 200;
  const res = {
    status(c) { status = c; return this; },
    setHeader() { return this; },
    json(b) { body = b; return this; },
    end() { return this; },
  };
  try { await handler({ method: 'GET', query }, res); } finally { mock.timers.reset(); globalThis.fetch = realFetch; }
  assert.equal(status, 200, `handler status ${status}: ${JSON.stringify(body)}`);
  return body;
}

const pinned = body => ({
  intervals: body.intervals,
  stage_avgs: body.stage_avgs,
  meta: { total_members: body.meta.total_members, total_submissions: body.meta.total_submissions },
});

test('api/data output is unchanged for the fixture', async () => {
  const body = await runHandler(ROWS, NOW);
  if (process.env.UPDATE_GOLDEN) fs.writeFileSync(GOLDEN, JSON.stringify(pinned(body), null, 2) + '\n');
  assert.deepEqual(pinned(body), JSON.parse(fs.readFileSync(GOLDEN, 'utf8')));
});


test('api/data exposes phases and phase_groups', async () => {
  const body = await runHandler(ROWS, NOW);
  assert.equal(body.phases.length, 9);
  assert.deepEqual(body.phase_groups.map(g => g.key), ['nvc', 'waiting', 'interview', 'after']);
  for (const ph of body.phases) {
    assert.equal(typeof ph.n, 'number', ph.key);
    assert.ok(ph.n <= body.meta.total_members, `${ph.key}: n ${ph.n} > members`); // the resubmission counts once
  }
  const p = Object.fromEntries(body.phases.map(x => [x.key, x]));
  for (const k of ['dq_to_il', 'il_to_interview', 'interview_to_passport'])
    assert.equal(p[k].median, body.intervals[k].median, k);
});

test('a case transferred from another embassy is not a London drop or wait', async () => {
  const transfer = { id: 414, username_raw: 'transfer-fixture', embassy: 'London, United Kingdom',
    submitted_at: '2026-10-20T10:00:00Z', dq_date: '2025-02-04', interview_letter: '2026-10-20T14:00:00Z',
    interview: '2027-01-13', interview_expedited: false };
  const base = await runHandler(ROWS, NOW);
  const body = await runHandler([...ROWS, transfer], NOW);
  assert.deepEqual(body.il_schedule.recent_drops, base.il_schedule.recent_drops);
  assert.deepEqual(body.intervals.dq_to_il, base.intervals.dq_to_il);
  assert.equal(body.meta.total_members, base.meta.total_members + 1);
});

test('api/data withholds state and airport counts below 5', async () => {
  const at = (n, us_state, entry_location) => Array.from({ length: n }, (_, i) => ({ id: 9000 + i, username_raw: us_state + i,
    submitted_at: '2026-10-01T00:00:00Z', us_state, entry_location }));
  const body = await runHandler([...ROWS, ...at(6, 'Texas', 'Boston (BOS)'), ...at(2, 'Ohio', 'Miami (MIA)'), ...at(1, 'Iowa', 'Denver (DEN)')], NOW);
  assert.equal(body.state_distribution.Ohio, null);
  for (const k of ['entry_airports', 'state_distribution'])
    for (const [name, v] of Object.entries(body[k])) assert.ok(v === null || v >= 5, `${k} ${name}: ${v}`);
});

test('api/data trends carry their case counts and hide medians below 10 cases', async () => {
  const body = await runHandler(ROWS, NOW);
  for (const [k, periods] of Object.entries(body.trends)) for (const [p, t] of Object.entries(periods)) {
    assert.equal(typeof t.n, 'number', `${k} ${p}`);
    if (t.n < 10) assert.equal(t.median, null, `${k} ${p}`);
  }
});

test('api/data gives a next-drop window until its last day, then null', async () => {
  const last = (await runHandler(ROWS, NOW)).il_schedule.last_il_drop;
  const plus = n => new Date(Date.parse(last + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const windowOn = async day => (await runHandler(ROWS, `${day}T12:00:00Z`)).il_schedule.estimated_next_window;
  assert.equal(await windowOn(plus(33)), `${plus(23)} to ${plus(33)}`);
  assert.equal(await windowOn(plus(34)), null);
});

test('margins and the curve come only when asked for, and change nothing else', async () => {
  const plain = await runHandler(ROWS, NOW), asked = await runHandler(ROWS, NOW, { methods: '1' });
  assert.ok(!('methods' in plain));
  const { methods, ...rest } = asked;
  assert.deepEqual(JSON.parse(JSON.stringify(rest)), JSON.parse(JSON.stringify(plain)));
  assert.deepEqual(Object.keys(methods), ['as_of', 'runs', 'seed', 'margins', 'curve', 'backtest']);
  assert.deepEqual([methods.as_of, methods.runs, methods.seed], ['2026-10-25', 5000, 20261219]);
  assert.deepEqual(Object.keys(methods.margins), plain.phases.map(p => p.key));
  assert.ok(methods.curve.length > 0);
  for (const q of methods.curve) {
    assert.deepEqual(Object.keys(q), ['quarter', 'members', 'letters', 'batches', 'points']);
    assert.ok(q.members >= 10);
    for (const p of q.points) {
      assert.ok(p.day % 10 === 0 && p.day >= 10 && p.day <= 120);
      assert.ok(p.accounted >= 0.8);
    }
  }
  assert.doesNotMatch(JSON.stringify(methods), /fixture-/);
});

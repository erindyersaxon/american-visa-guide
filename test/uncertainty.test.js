// Margins, the batch check and the letter wait curve.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../api/_lib/uncertainty.js');
// [days, done, group, done_by]
const cases = (rows) => rows.map(([days, done, group, done_by = null], i) => ({ days, done: !!done, group: group ?? `g${i}`, done_by }));
const FAST = { runs: 400, seed: 7 };

test('curve matches a worked Kaplan-Meier example', async () => {
  const { waitCurve } = await load();
  // Letters on days 1, 3, 3 and 5; last known waiting on days 2 and 4.
  // Share without a letter: 5/6, then 5/6 * 2/4, then 0.
  const c = waitCurve(cases([[1, 1], [2, 0], [3, 1], [3, 1], [4, 0], [5, 1]]), [1, 2, 3, 4, 5], FAST);
  assert.deepEqual(c.map(p => +p.share.toFixed(4)), [0.1667, 0.1667, 0.5833, 0.5833, 1]);
});

test('with everyone finished, the curve is the plain share and the band closes', async () => {
  const { waitCurve } = await load();
  for (const p of waitCurve(cases([[10, 1], [20, 1], [20, 1], [40, 1]]), [10, 20, 30], FAST)) {
    assert.ok(Math.abs(p.share - p.band_low) < 1e-12 && p.band_low === p.band_high);
    assert.equal(p.accounted, 1);
  }
});

test('with nobody finished, the share is 0 and is not quoted', async () => {
  const { waitCurve } = await load();
  const [p] = waitCurve(cases([[50, 0], [60, 0]]), [30], FAST);
  assert.deepEqual([p.share, p.band_low, p.band_high, p.margin_low, p.do_not_quote], [0, 0, 0, null, true]);
});

test('a later step proves a letter by that day, and only widens the band before it', async () => {
  const { waitCurve } = await load();
  const [a, b] = waitCurve(cases([[10, 1], [90, 1], [0, 0, 'm1', 40], [90, 1]]), [30, 40], FAST);
  assert.deepEqual([a.band_low, a.band_high, a.accounted], [0.25, 0.5, 0.75]);
  assert.deepEqual([b.band_low, b.band_high, b.accounted], [0.5, 0.5, 1]);
});

test('a case last known waiting on day 0 moves the band and not the share', async () => {
  const { waitCurve } = await load();
  const base = [[10, 1], [20, 1], [90, 1]];
  const [without] = waitCurve(cases(base), [30], FAST), [with0] = waitCurve(cases([...base, [0, 0]]), [30], FAST);
  assert.ok(Math.abs(without.share - with0.share) < 1e-12);
  assert.ok(with0.band_high > with0.band_low);
});

const MANY = Array.from({ length: 48 }, (_, i) => [30 + (i * 37) % 60, i % 9 !== 0, i % 9 === 0 ? `m${i}` : `b${i % 6}`]);

test('the same data gives the same margins, in any order', async () => {
  const { waitCurve, medianMargin } = await load();
  const c = cases(MANY), back = [...c].reverse();
  assert.deepEqual(waitCurve(c, [40, 60, 80], FAST), waitCurve(back, [40, 60, 80], FAST));
  assert.deepEqual(medianMargin(c, FAST), medianMargin(back, FAST));
  assert.deepEqual(medianMargin(c, FAST), medianMargin(c, FAST));
});

const grouped = (g) => Array.from({ length: g * 3 }, (_, i) => ({ days: 20 + i, group: `b${i % g}` }));

test('no margin under 5 groups, approximate under 10', async () => {
  const { medianMargin } = await load();
  const four = medianMargin(grouped(4), FAST), five = medianMargin(grouped(5), FAST), ten = medianMargin(grouped(10), FAST);
  assert.deepEqual([four.groups, four.low, four.high], [4, null, null]);
  assert.ok(five.low < five.high && five.approximate === true);
  assert.equal(ten.approximate, false);
});

test('one group gives no margin and no group check', async () => {
  const { medianMargin } = await load();
  assert.deepEqual(medianMargin(grouped(1), FAST), { groups: 1, low: null, high: null, approximate: true, drop_low: null, drop_high: null });
  assert.equal(medianMargin([], FAST).groups, 0);
});

test('no group check under 5 groups, because it could be one batch or one member', async () => {
  const { medianMargin } = await load();
  for (const g of [2, 3, 4]) {
    const m = medianMargin(grouped(g), FAST);
    assert.deepEqual([m.drop_low, m.drop_high], [null, null], `${g} groups`);
  }
});

test('the share and its margin never fall below what later steps prove', async () => {
  const { waitCurve } = await load();
  const c = cases([[10, 1], [20, 1], ...[80, 81, 82, 83, 84, 85].map(d => [d, 1]), [0, 0, 'm1', 15], [0, 0, 'm2', 16]]);
  const points = waitCurve(c, [10, 20, 30, 80, 90], FAST);
  assert.equal(points[2].share, 0.4); // 4 of 10 are known to have had a letter by day 30
  for (const p of points) assert.ok(p.band_low <= p.share && p.share <= p.band_high + 1e-12, `day ${p.day}`);
});

test('the group check is the lowest and highest median with one group removed', async () => {
  const { medianMargin } = await load();
  const m = medianMargin([10, 20, 40, 50, 90].map((days, i) => ({ days, group: `g${i}` })), FAST);
  assert.deepEqual([m.drop_low, m.drop_high], [30, 45]);
});

test('members in one group move together, so grouping widens the margin', async () => {
  const { medianMargin } = await load();
  const rows = Array.from({ length: 60 }, (_, i) => ({ days: 50 + (i % 6) * 10 }));
  const width = (f) => { const m = medianMargin(rows.map((r, i) => ({ ...r, group: f(i) })), FAST); return m.high - m.low; };
  assert.ok(width(i => `b${i % 6}`) > width(i => `m${i}`));
});

test('which points may be quoted', async () => {
  const { doNotQuote } = await load();
  const q = (share, margin_low, margin_high, { groups = 7, members = 50 } = {}) =>
    doNotQuote({ share, margin_low, margin_high, groups, members });
  assert.equal(q(0.8, 0.6, 0.9), true); // 30 points wide
  assert.equal(q(0.87, 0.6, 0.89), false);
  assert.equal(q(0.04, 0, 0.1), true); // over 130% of the share
  assert.equal(q(0.02, 0.02, 0.06), false); // 5 points or less
  assert.equal(q(1, null, null), true); // 0% and 100% have no margin
  assert.equal(q(0, null, null), true);
  assert.equal(q(0.5, 0.45, 0.55, { groups: 4 }), true);
  assert.equal(q(0.5, 0.45, 0.55, { members: 29 }), true);
  assert.equal(q(0.5, 0.45, 0.55, { members: 30 }), false);
});

test('curve matches a published table with ties and drop-outs at every week', async () => {
  const { waitCurve } = await load();
  // 21 patients on 6-MP. https://webpages.math.luc.edu/~tobrien/courses/newab/Corrected_KM_Leukemia.pdf
  const relapsed = [6, 6, 6, 7, 10, 13, 16, 22, 23], left = [6, 9, 10, 11, 17, 19, 20, 25, 32, 32, 34, 35];
  const steps = [[6, 0.8571], [7, 0.8067], [10, 0.7529], [13, 0.6901], [16, 0.6275], [22, 0.5378], [23, 0.4482]];
  const weeks = Array.from({ length: 35 }, (_, i) => i + 1);
  const c = waitCurve(cases([...relapsed.map(d => [d, 1]), ...left.map(d => [d, 0])]), weeks, FAST);
  for (const p of c) {
    const want = steps.filter(([w]) => w <= p.day).at(-1)?.[1] ?? 1;
    // The table cuts week 13 (0.69020) down to 0.6901.
    assert.ok(Math.abs(1 - p.share - want) < 1.01e-4, `week ${p.day}: ${1 - p.share}`);
  }
});

// Margins and the batch check.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../api/_lib/uncertainty.js');
const FAST = { runs: 400, seed: 7 };

test('the same data gives the same margins, in any order', async () => {
  const { medianMargin } = await load();
  const c = grouped(7), back = [...c].reverse();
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

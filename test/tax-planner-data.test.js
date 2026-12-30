const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'data', 'tax-planner');
const read = (name) => JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));
const f2026 = read('federal-2026.json');
const f2027 = read('federal-2027.json');
const stateFile = read('states-2026.json');
const official = read('states-official-2026.json');
const accountTypes = read('account-types.json');
const states = stateFile.states;
const by = (code) => states.find((s) => s.code === code);
const type = (key) => accountTypes.find((t) => t.key === key);
const pick = (key) => ({ fbar: type(key).fbar, form8938: type(key).form8938 });
const round = (n) => Math.round(n * 100) / 100;
const taxAt = (brackets, x) => round(brackets.reduce((sum, [from, rate], i) => {
  const to = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity;
  return sum + Math.max(0, Math.min(x, to) - from) * rate;
}, 0));

test('the top of each bracket matches the IRS cumulative tax', () => {
  // Rev. Proc. tables print these totals; a mistyped bracket breaks them.
  assert.equal(taxAt(f2026.brackets.joint, 768700), 206583.5);
  assert.equal(taxAt(f2026.brackets.separate, 384350), 103291.75);
  assert.equal(taxAt(f2026.brackets.head, 640600), 191171);
  assert.equal(taxAt(f2027.brackets.joint, 793650), 213290.5);
  assert.equal(taxAt(f2027.brackets.separate, 396825), 106645.25);
  assert.equal(taxAt(f2027.brackets.head, 661350), 197360);
});

test('50 states and DC, with Washington kept apart from Virginia', () => {
  assert.equal(states.length, 51);
  assert.equal(new Set(states.map((s) => s.code)).size, 51);
  assert.equal(by('WA').kind, 'gains-only');
  assert.equal(by('VA').single.length, 4);
  assert.deepEqual(by('MA').single, [[0, 0.05], [1107750, 0.09]]);
  assert.deepEqual(by('CA').exemption.single, { amount: 158, as: 'credit' });
  assert.equal(by('TX').kind, 'none');
  for (const s of states) for (const b of [s.single, s.joint])
    b.forEach((x, i) => i && assert.ok(x[0] >= b[i - 1][0] && x[1] >= b[i - 1][1], s.code));
});

test('state schedules give the tax totals the states print', () => {
  // Each total is the "plus" amount at the start of that state's top bracket.
  const printed = [
    ['CA', 'single', 768213, 74675.27], ['HI', 'single', 325000, 25966], ['HI', 'joint', 650000, 51932],
    ['MD', 'single', 1000000, 58385], ['MD', 'joint', 1200000, 69822.5], ['ME', 'single', 64850, 4117],
    ['ME', 'joint', 129750, 8237], ['CT', 'single', 500000, 31250], ['CT', 'joint', 1000000, 62500],
    ['DE', 'single', 60000, 2943.5], ['DC', 'single', 1000000, 91525], ['ND', 'single', 250400, 3916.09],
    ['ND', 'joint', 304850, 4329.98], ['OK', 'single', 7200, 109.25], ['OK', 'joint', 14400, 218.5],
    ['OR', 'single', 125000, 10618], ['OR', 'joint', 250000, 21237], ['RI', 'single', 186450, 8035.88],
    ['VT', 'single', 256300, 16601], ['VT', 'joint', 312050, 18916], ['WV', 'single', 60000, 1950.5],
    ['SC', 'single', 30000, 597], ['VA', 'single', 17000, 720], ['MO', 'single', 9436, 263],
    ['NJ', 'single', 1000000, 74573.75], ['NJ', 'joint', 1000000, 72657.5],
  ];
  // States round their printed totals, some to the whole dollar at each step.
  for (const [code, status, at, tax] of printed)
    assert.ok(Math.abs(taxAt(by(code)[status], at) - tax) <= 2, `${code} ${status}: ${taxAt(by(code)[status], at)} not ${tax}`);
});

test('states whose law changed in 2026 use the new figures', () => {
  assert.deepEqual(by('SC').single, [[0, 0.0199], [30000, 0.0521]]);
  assert.deepEqual(by('GA').single, [[0, 0.0499]]);
  assert.equal(by('GA').deduction.joint.amount, 30000);
  assert.deepEqual(by('UT').single, [[0, 0.0445]]);
  assert.equal(by('WV').single.at(-1)[1], 0.0458);
  assert.equal(by('DC').deduction.single.amount, 15000);
  assert.deepEqual(by('OH').flatAmount, { over: 26050, amount: 332 });
});

test('deductions that shrink with income say where and how fast', () => {
  assert.deepEqual(by('WI').deduction.single, { amount: 13960, as: 'deduction', reduce: { from: 20120, rate: 0.12, floor: 0 } });
  for (const code of ['AL', 'CT', 'ME', 'SC', 'UT', 'WI']) {
    const s = by(code);
    const amounts = [...Object.values(s.deduction), ...Object.values(s.exemption)].filter((a) => a && a.reduce);
    assert.ok(amounts.length >= 2, code);
    for (const a of amounts) assert.ok(a.reduce.rate > 0 && a.reduce.floor < a.amount, code);
  }
});

test('every state names an official source, its year and the day it was checked', () => {
  assert.deepEqual(Object.keys(official.states).sort(), states.map((s) => s.code).sort());
  for (const s of states) {
    assert.match(s.source.url, /^https:\/\//, s.code);
    assert.ok(['2026', '2025', 'draft'].includes(s.source.status), s.code);
    assert.ok(s.source.status === '2026' || s.notes.length > 0, `${s.code} must explain its status`);
  }
  assert.match(stateFile.asOf, /^\d{4}-\d{2}-\d{2}$/);
});

test('every state has an official agency link', () => {
  for (const s of states) assert.match(s.agencyUrl, /^https:\/\//, s.code);
});

test('account answers follow the IRS chart, and gaps say ask', () => {
  assert.deepEqual(pick('bank'), { fbar: 'yes', form8938: 'yes' });
  assert.deepEqual(pick('shares-direct'), { fbar: 'no', form8938: 'yes' });
  assert.deepEqual(pick('property'), { fbar: 'no', form8938: 'no' });
  assert.deepEqual(pick('state-pension'), { fbar: 'no', form8938: 'no' });
  for (const k of ['premium-bonds', 'workplace-pension', 'sipp']) assert.deepEqual(pick(k), { fbar: 'ask', form8938: 'ask' });
  assert.equal(type('stocks-isa').fundFlag, true);
});

test('UK pension entries send readers to GOV.UK', () => {
  for (const k of ['workplace-pension', 'sipp', 'state-pension']) assert.match(type(k).url, /^https:\/\/www\.gov\.uk\//, k);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { couple, account, joint, withAccounts } = require('./helpers/tax-couples.js');
const f2026 = require('../data/tax-planner/federal-2026.json');
const types = require('../data/tax-planner/account-types.json');
const { states } = require('../data/tax-planner/states-2026.json');

let model;
test.before(async () => { model = await import('../scripts/tax-planner/model.mjs'); });
const estimate = (...a) => model.estimate(...a);
const accounts = (input) => model.accounts(input, f2026, types);
const st = (code) => states.find((s) => s.code === code);
const near = (got, want) => assert.ok(typeof got === 'number' && Math.abs(got - want) < 0.01, `${got} is not ${want}`);
const run = (over, code = over.state || 'MA') => estimate(couple({ state: code, ...over }), f2026, st(code));

test('move year, Massachusetts: three routes', () => {
  const { mode, routes: r } = run({ state: 'MA' });
  assert.equal(mode, 'move-year');
  near(r.joint.federal, 11249.33); // 15,340 less a 4,090.67 credit
  near(r.separate.federal, 13122); // 10,970 + 2,152
  near(r.head.federal, 9700); // 7,548 + 2,152
  near(r.joint.state, 5177.33); // 7,060 x 110/150
  near(r.separate.state, 5280); // 4,280 + 1,000
  near(r.joint.total, 11249.33 + 5177.33);
});

test('tax already withheld comes off what is left to pay', () => {
  const { routes: r } = run({ state: 'MA', people: (p) => { p.citizen.withheldFederal = 9000; p.citizen.withheldState = 4000; p.arrival.withheldFederal = 1000; } });
  near(r.separate.left, 13122 + 5280 - 14000);
});

test('Texas has no state tax', () => near(run({ state: 'TX' }).routes.joint.state, 0));

test('the credit never exceeds UK tax paid', () => near(run({ state: 'TX', ukTax: 800 }).routes.joint.federal, 14340));

test('investment and earnings credits stay apart', () => {
  // The arrival earned £16,000 after the move with £8,000 UK tax, plus £4,000 of untaxed ISA interest.
  const { routes: r } = run({ state: 'TX', empty: true, people: (p) => {
    p.citizen.rows.wages.us = 90000;
    Object.assign(p.arrival.rows.wages, { ukAfter: 16000, taxAfter: 8000 });
    p.arrival.rows.interest.ukAfter = 4000;
  } });
  // Arrival: $25,000, no deduction, tax 2,752. Wages are 20/25 of it, so the credit is 2,201.60. Interest gets none.
  near(r.separate.federal, 10970 + 2752 - 2201.6);
});

test('dates pick the mode', () => {
  for (const [d, m] of [['2026-01-01', 'later'], ['2026-01-02', 'move-year'], ['2026-12-31', 'move-year'], ['2025-06-01', 'later'], ['2027-01-01', 'before']])
    assert.equal(run({ residenceDate: d }).mode, m, d);
  assert.equal(run({ residenceDate: '2027-01-01' }).routes.joint.federal, null);
});

test('an earlier joint choice means both are residents all year', () => {
  const { mode, routes: r } = run({ state: 'TX', earlierJointChoice: true });
  assert.equal(mode, 'later');
  near(r.separate.federal, 12643.33); // 10,970 + (5,020 less a 3,346.67 credit)
});

test('no income gives zero, not NaN', () => near(run({ empty: true }).routes.joint.total, 0));

test('head needs every answer', () => {
  for (const residenceDate of ['2026-07-01', '2025-06-01']) {
    assert.equal(run({ residenceDate }).routes.head.available, true);
    for (const key of ['residentAllYear', 'qualifyingPerson', 'halfCosts']) for (const answer of [false, undefined]) {
      const head = { ...couple().head, [key]: answer };
      assert.equal(run({ residenceDate, head }).routes.head.available, false, `${key} ${answer}`);
    }
  }
  const apart = { ...couple().head, spouseApartSixMonths: false };
  assert.equal(run({ residenceDate: '2025-06-01', head: apart }).routes.head.available, false);
  assert.equal(run({ residenceDate: '2026-07-01', head: apart }).routes.head.available, true);
});

test('each problem hides the total', () => {
  const problems = [
    { people: (p) => { p.arrival.rows.selfEmployment.ukBefore = 1; } },
    { people: (p) => { p.arrival.rows.fundGains.ukAfter = 1; } },
    { people: (p) => { p.arrival.rows.pensions.ukBefore = 1; } },
    { usIncomeBefore: true }, { twoStates: true }, { marriedAtYearEnd: false }, { usWorkUkPay: true },
    { rate: undefined }, { residenceDate: undefined },
  ];
  for (const p of problems) for (const route of ['joint', 'separate', 'head']) {
    const r = run(p).routes[route];
    assert.equal(r.total, null, JSON.stringify(p));
    assert.equal(r.left, null);
    assert.ok(r.problems.length > 0);
  }
  const two = run({ twoStates: true }).routes.joint;
  assert.equal(two.state, null);
  near(two.federal, 11249.33);
  assert.equal(run({ rate: undefined }).routes.joint.federal, null);
});

test('state deductions that shrink, and credits, are worked out on full income', () => {
  // Utah joint, all $150,000 after the move: 6,675 less a credit of 1,932 - 1.3% x (150,000 - 37,392) = 468.10.
  const later = (code) => run({ state: code, residenceDate: '2025-06-01', empty: true, people: (p) => { p.citizen.rows.wages.us = 150000; } }).routes.joint.state;
  near(later('UT'), 6675 - 468.096);
  near(later('CA'), (() => { // taxable 138,200, less 316 credit
    const t = 22912 * 0.01 + (54314 - 22912) * 0.02 + (85722 - 54314) * 0.04 + (118996 - 85722) * 0.06 + (138200 - 118996) * 0.08;
    return t - 316;
  })());
  near(later('OH'), 332 + 0.0275 * (150000 - 3800 - 26050));
  near(later('WI'), (() => { // deduction gone to 25,840 - 19.778% x 120,960 = 1,916.53, exemption 1,400
    const x = 150000 - (25840 - 0.19778 * 120960) - 1400;
    return 20150 * 0.035 + (69260 - 20150) * 0.044 + (x - 69260) * 0.053;
  })());
});

test('children count on the joint return or the citizen\'s', () => {
  const kids = run({ state: 'MA', children: 2 }).routes;
  near(kids.joint.state, (7060 - 100) * 110 / 150);
  near(kids.separate.state, 5280 - 100);
});

test('state credits never push the tax under zero', () => near(run({ state: 'AR', empty: true, people: (p) => { p.citizen.rows.wages.us = 8000; } }).routes.joint.state, 0));

test('a £9,000 joint account counts in full for each owner', () => {
  assert.deepEqual(accounts(withAccounts([joint(9000)])).fbar, { citizen: 'File', arrival: 'File' }); // $11,250 each
});

test('exactly $10,000 is not over the threshold', () => {
  assert.equal(accounts(withAccounts([account('citizen', 'bank', 8000)])).fbar.citizen, 'No on these numbers');
  assert.equal(accounts(withAccounts([account('citizen', 'bank', 8001)])).fbar.citizen, 'File');
});

test('Form 8938 counts a joint account once on a joint return, and half on each separate one', () => {
  const no = 'No on these numbers';
  // The instructions' Example 8: a $60,000 joint account, separate returns, neither files.
  assert.deepEqual(accounts(withAccounts([joint(48000)])).form8938, { joint: no, citizen: no, arrival: no });
  // Example 9: $90,000 joint. The spouse with $10,000 more files; the one with $1,000 more does not.
  const nine = accounts(withAccounts([joint(72000), account('citizen', 'bank', 8000), account('arrival', 'bank', 800)])).form8938;
  assert.equal(nine.citizen, 'File');
  assert.equal(nine.arrival, no);
  // Before the arrival is a US tax resident, the citizen counts all of it.
  assert.equal(accounts(withAccounts([joint(48000)], { residenceDate: '2027-02-01' })).form8938.citizen, 'File');
});

test('a balance higher than the highest balance still counts', () => {
  const odd = (owner, over) => accounts(withAccounts([account(owner, 'bank', 100, over)]));
  assert.equal(odd('citizen', { yearEnd: 20000 }).fbar.citizen, 'File');
  assert.equal(odd('arrival', { highSince: 20000 }).fbar.arrival, 'File');
  assert.equal(odd('arrival', { highSince: 70000 }).form8938.arrival, 'File');
});

test('income the planner cannot tax hides federal and state figures too', () => {
  for (const name of ['pensions', 'selfEmployment', 'fundGains']) {
    const r = run({ people: (p) => { p.arrival.rows[name].ukAfter = 24000; } }).routes;
    for (const route of Object.values(r)) assert.deepEqual([route.federal, route.state], [null, null], name);
  }
});

test('no route is open to a couple who were not married at year end', () => {
  for (const route of Object.values(run({ marriedAtYearEnd: false }).routes)) {
    assert.equal(route.available, false);
    assert.equal(route.federal, null);
  }
});

test('living abroad raises the Form 8938 limits', () => {
  const abroad = { livedAbroad: { citizen: true, arrival: false } };
  assert.deepEqual(accounts(withAccounts([joint(100000)], abroad)).form8938, { joint: 'No on these numbers', citizen: 'No on these numbers', arrival: 'File' });
});

test('the arrival\'s separate Form 8938 uses balances since the move', () => {
  const spent = account('arrival', 'bank', 80000, { highSince: 1000, yearEnd: 1000 });
  assert.equal(accounts(withAccounts([spent])).form8938.arrival, 'No on these numbers');
  assert.equal(accounts(withAccounts([spent])).fbar.arrival, 'File');
  assert.equal(accounts(withAccounts([spent], { residenceDate: '2025-06-01' })).form8938.arrival, 'File');
});

test('a pension alone gives Ask a preparer', () => {
  const r = accounts(withAccounts([account('arrival', 'workplace-pension', 40000)]));
  assert.equal(r.fbar.arrival, 'Ask a preparer');
  assert.equal(r.fbar.citizen, 'No on these numbers');
});

test('a half-filled account never says No, but never hides a File', () => {
  const half = { owner: 'citizen', type: 'bank' };
  assert.equal(accounts(withAccounts([half])).fbar.citizen, 'Fill in your accounts');
  assert.equal(accounts(withAccounts([half, account('citizen', 'bank', 9000)])).fbar.citizen, 'File');
  assert.equal(accounts(withAccounts([])).fbar.citizen, 'Fill in your accounts');
  assert.equal(accounts(withAccounts([account('citizen', 'bank', 100)], { yearEndRate: undefined })).fbar.citizen, 'Fill in your accounts');
});

test('someone who moves after the tax year gets the edition message, not an answer', () => {
  const r = accounts(withAccounts([joint(9000)], { residenceDate: '2027-02-01' }));
  assert.equal(r.fbar.arrival, 'Choose the year you move, or a later year');
  assert.equal(r.fbar.citizen, 'File');
});

test('earlier time in the US warns, and hides nothing', () => {
  const plain = run({});
  const warned = run({ earlierUsVisits: true });
  for (const route of ['joint', 'separate', 'head']) near(warned.routes[route].total, plain.routes[route].total);
  assert.equal(warned.checkDate, true);
  assert.equal(plain.checkDate, false);
  assert.equal(run({ earlierUsVisits: true, residenceDate: '2025-06-01' }).checkDate, false);
  assert.equal(run({ earlierUsVisits: true, usWorkUkPay: true }).routes.joint.total, null);
});

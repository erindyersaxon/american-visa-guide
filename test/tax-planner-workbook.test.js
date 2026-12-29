const test = require('node:test');
const assert = require('node:assert/strict');
const { couple, ROWS } = require('./helpers/tax-couples.js');
const { recalc, isErrorValue } = require('./helpers/recalc.js');
const federal = { 2026: require('../data/tax-planner/federal-2026.json'), 2027: require('../data/tax-planner/federal-2027.json') };
const states = require('../data/tax-planner/states-2026.json');
const types = require('../data/tax-planner/account-types.json');

const st = (code) => states.states.find((s) => s.code === code);
const planners = {};
let model;
let OWNERS;
test.before(async () => {
  model = await import('../scripts/tax-planner/model.mjs');
  const built = await import('../scripts/build-tax-planner.mjs');
  ({ OWNERS } = built);
  for (const year of [2026, 2027])
    planners[year] = built.buildPlanner({ federal: federal[year], states, types, generatedAt: new Date('2026-12-29T00:00:00Z') });
});
const labels = {
  state: (code) => st(code)?.name,
  owner: (key) => OWNERS[key],
  type: (key) => types.find((t) => t.key === key)?.label,
};
const calc = (input, year = 2026) => recalc(planners[year].book, planners[year].refs, input, labels);
const formulas = (year = 2026) => planners[year].book.worksheets.flatMap((sheet) => {
  const out = [];
  sheet.eachRow((row) => row.eachCell((cell) => cell.formula && out.push({ at: `${sheet.name}!${cell.address}`, formula: cell.formula })));
  return out;
});
const words = (year = 2026) => planners[year].book.worksheets.flatMap((sheet) => {
  const out = [];
  sheet.eachRow((row) => row.eachCell((cell) => out.push(String(cell.formula ?? cell.value?.text ?? cell.value ?? ''))));
  return out;
});

function agree(got, want, what) {
  if (want === null) assert.equal(typeof got, 'string', `${what}: ${got} should be a message`);
  else assert.ok(typeof got === 'number' && Math.abs(got - want) < 0.01, `${what}: sheet ${got}, model ${want}`);
}

const FULL = (p) => { // every row filled, both people, so no column can be missed
  ROWS.filter((r) => !['selfEmployment', 'fundGains', 'pensions'].includes(r)).forEach((name, i) => {
    Object.assign(p.citizen.rows[name], { ukBefore: 1000 + i, taxBefore: 100 + i, ukAfter: 2000 + i, taxAfter: 300 + i, us: 70000 + i });
    Object.assign(p.arrival.rows[name], { ukBefore: 9000 + i, taxBefore: 900 + i, ukAfter: 4000 + i, taxAfter: 500 + i, us: 6000 + i });
  });
  Object.assign(p.citizen, { withheldFederal: 11000, withheldState: 2500 });
  Object.assign(p.arrival, { withheldFederal: 1200, withheldState: 300 });
};
const rich = (p) => { p.citizen.rows.wages.us = 1300000; p.arrival.rows.interest.ukAfter = 40000; };
const cases = {
  plain: {},
  'little UK tax': { ukTax: 800 },
  'no income': { empty: true },
  'every row, two children': { people: FULL, children: 2 },
  'high income': { people: rich, children: 1 },
  'earlier joint choice': { earlierJointChoice: true },
  'two states': { twoStates: true },
  'self-employed': { people: (p) => { p.arrival.rows.selfEmployment.ukBefore = 5; } },
  'fund gains': { people: (p) => { p.citizen.rows.fundGains.us = 5; } },
  pension: { people: (p) => { p.arrival.rows.pensions.ukAfter = 5; } },
  'US income before': { usIncomeBefore: true },
  'earlier visits': { earlierUsVisits: true },
  'not married': { marriedAtYearEnd: false },
  'head not possible': { head: { residentAllYear: true, qualifyingPerson: false, halfCosts: true, spouseApartSixMonths: true } },
  'head unanswered': { head: {} },
  'head, living together': { head: { residentAllYear: true, qualifyingPerson: true, halfCosts: true, spouseApartSixMonths: false } },
};

for (const year of [2026, 2027]) {
  test(`${year}: the workbook agrees with the model`, () => {
    const dates = { 'move year': `${year}-07-01`, '1 January': `${year}-01-01`, '2 January': `${year}-01-02`, '31 December': `${year}-12-31`, 'earlier year': `${year - 1}-06-01`, 'next year': `${year + 1}-01-01` };
    for (const [caseName, over] of Object.entries(cases)) for (const [dateName, residenceDate] of Object.entries(dates)) for (const code of ['MA', 'TX', 'CA', 'NY', 'UT']) {
      const input = couple({ ...over, residenceDate, state: code });
      const want = model.estimate(input, federal[year], st(code));
      const get = calc(input, year);
      for (const route of ['joint', 'separate', 'head']) {
        for (const part of ['federal', 'state', 'total', 'left'])
          agree(get(`routes.${route}.${part}`), want.routes[route][part], `${caseName}, ${dateName}, ${code}, ${route} ${part}`);
        assert.equal(get(`routes.${route}.available`) !== 'Not on your answers', want.routes[route].available, `${caseName}, ${dateName}, ${route}`);
      }
    }
  });
}

test('every state agrees with the model at low, middle and high incomes', () => {
  for (const s of states.states) for (const us of [9000, 27000, 95000, 260000, 1200000]) {
    const input = couple({ state: s.code, children: 1, people: (p) => { p.citizen.rows.wages.us = us; } });
    const want = model.estimate(input, federal[2026], s);
    const get = calc(input);
    for (const route of ['joint', 'separate', 'head']) agree(get(`routes.${route}.state`), want.routes[route].state, `${s.code} ${us} ${route}`);
  }
});

test('income exactly on a bracket edge agrees with the model', () => {
  for (const [from] of federal[2026].brackets.joint) {
    const input = couple({ empty: true, state: 'TX', people: (p) => { p.citizen.rows.wages.us = from + federal[2026].standardDeduction.joint; } });
    agree(calc(input)('routes.joint.federal'), model.estimate(input, federal[2026], st('TX')).routes.joint.federal, `edge ${from}`);
  }
});

test('an empty file shows messages, never an error', () => {
  for (const year of [2026, 2027]) {
    const get = calc({}, year);
    for (const cell of get.all()) assert.ok(!isErrorValue(cell.value), `${cell.sheet} row ${cell.r} column ${cell.c}`);
    assert.equal(get('routes.joint.total'), 'Fill in Start here');
  }
});

test('leaving out any one answer on Start here gives a message', () => {
  for (const key of ['residenceDate', 'state', 'rate', 'marriedAtYearEnd', 'earlierJointChoice', 'earlierUsVisits', 'twoStates', 'usIncomeBefore']) {
    const get = calc(couple({ [key]: undefined }));
    assert.equal(get('routes.joint.total'), 'Fill in Start here', key);
    for (const cell of get.all()) assert.ok(!isErrorValue(cell.value), `${key}: ${cell.sheet} row ${cell.r} column ${cell.c}`);
  }
});

test('a pasted word, a negative number or a bad date says Check your entries', () => {
  const bad = [
    { people: (p) => { p.citizen.rows.wages.us = 'abc'; } }, { people: (p) => { p.arrival.rows.other.ukAfter = -5; } },
    { people: (p) => { p.arrival.withheldState = 'n/a'; } }, { children: 'two' }, { rate: 1.32 }, { rate: 'about 0.8' },
  ];
  for (const over of bad) {
    const get = calc(couple(over));
    for (const part of ['federal', 'state', 'total', 'left']) assert.equal(get(`routes.joint.${part}`), 'Check your entries', JSON.stringify(over));
    for (const cell of get.all()) assert.ok(!isErrorValue(cell.value), `${cell.sheet} row ${cell.r} column ${cell.c}`);
  }
});

test('the exchange rate rejects an upside-down rate', () => {
  const { book, refs } = planners[2026];
  const cell = book.getWorksheet(refs.rate.sheet).getCell(refs.rate.cell);
  assert.equal(cell.dataValidation.type, 'decimal');
  assert.deepEqual(cell.dataValidation.formulae, [0.4, 1]);
});

test('only yellow cells can be typed in', () => {
  for (const { book, refs } of Object.values(planners)) {
    const inputs = new Set(Object.values(refs).filter((r) => r.input).map((r) => `${r.sheet}!${r.cell}`));
    for (const sheet of book.worksheets) {
      assert.equal(sheet.sheetProtection.sheet, true, sheet.name);
      sheet.eachRow((row) => row.eachCell((cell) => {
        const open = cell.protection?.locked === false;
        assert.equal(open, inputs.has(`${sheet.name}!${cell.address}`), `${sheet.name}!${cell.address}`);
        if (open) assert.equal(cell.fill.fgColor.argb, 'FFFFF2CC');
      }));
    }
  }
});

test('no formula contains a bracket or deduction figure', () => {
  for (const { at, formula } of formulas()) {
    const bare = formula.replace(/"[^"]*"/g, '');
    assert.ok(!/(?<![A-Z$\d.])\d{4,}/.test(bare), `${at}: ${formula}`);
  }
});

test('no formula uses a function Google Sheets or older Excel lacks', () => {
  const banned = /\b(LET|LAMBDA|FILTER|XLOOKUP|XMATCH|SORT|SORTBY|UNIQUE|SEQUENCE|TEXTJOIN|CONCAT|IFS|SWITCH|MAXIFS|MINIFS|TEXT|INDIRECT|OFFSET)\(/;
  for (const { at, formula } of formulas()) assert.ok(!banned.test(formula), `${at}: ${formula}`);
});

test('no route is called best, and every tab with a figure carries the warning', () => {
  for (const w of words()) assert.ok(!/\b(best|cheapest|recommend\w*)\b/i.test(w), w);
  for (const name of ['Start here', 'Income', 'Filing routes', 'State'])
    assert.equal(planners[2026].book.getWorksheet(name).getCell('A2').value, 'Rough estimate, not tax advice', name);
});

test('the copy follows the house style', () => {
  for (const w of words()) assert.ok(!/—|\b(above|below)\b/i.test(w), w);
});

test('the State tab shows the chosen state, its notes and its agency', () => {
  const get = calc(couple({ state: 'OH' }));
  const seen = get.all().filter((c) => c.sheet === 'State').map((c) => String(c.value));
  assert.ok(seen.includes('Ohio'));
  assert.ok(seen.some((v) => v.includes('$332')));
  assert.ok(seen.some((v) => /local income tax/i.test(v)));
  assert.ok(formulas().some((f) => f.at.startsWith('State!') && f.formula.includes('HYPERLINK(')));
});

test('the 2027 file says it uses 2026 state rates', () => {
  const on = (year) => calc(couple({ state: 'MA', residenceDate: `${year}-07-01` }), year).all().filter((c) => c.sheet === 'State').some((c) => /2026 state rates/.test(String(c.value)));
  assert.equal(on(2027), true);
  assert.equal(on(2026), false);
});

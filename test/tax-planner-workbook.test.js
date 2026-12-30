const test = require('node:test');
const assert = require('node:assert/strict');
const { couple, account, joint, withAccounts, ROWS } = require('./helpers/tax-couples.js');
const { recalc, isErrorValue } = require('./helpers/recalc.js');
const federal = { 2026: require('../data/tax-planner/federal-2026.json'), 2027: require('../data/tax-planner/federal-2027.json') };
const states = require('../data/tax-planner/states-2026.json');
const types = require('../data/tax-planner/account-types.json');

const st = (code) => states.states.find((s) => s.code === code);
let planner;
let model;
let OWNERS;
test.before(async () => {
  model = await import('../scripts/tax-planner/model.mjs');
  const built = await import('../scripts/build-tax-planner.mjs');
  ({ OWNERS } = built);
  planner = built.buildPlanner({ federal: [federal[2026], federal[2027]], states, types, generatedAt: new Date('2026-12-29T00:00:00Z') });
});
const labels = {
  state: (code) => st(code)?.name,
  owner: (key) => OWNERS[key],
  type: (key) => types.find((t) => t.key === key)?.label,
};
const calc = (input, year = 2026) => recalc(planner.book, planner.refs, { taxYear: year, ...input }, labels);
const formulas = () => planner.book.worksheets.flatMap((sheet) => {
  const out = [];
  sheet.eachRow((row) => row.eachCell((cell) => cell.formula && out.push({ at: `${sheet.name}!${cell.address}`, formula: cell.formula })));
  return out;
});
const words = () => planner.book.worksheets.flatMap((sheet) => {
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
  'children with SSNs': { children: 3, childrenWithSsn: 2 },
  'low income, refund': { empty: true, children: 2, childrenWithSsn: 2, people: (p) => { p.citizen.rows.wages.us = 34000; } },
  'credit partly gone': { children: 2, childrenWithSsn: 2, people: (p) => { p.citizen.rows.wages.us = 233333; p.arrival.rows.wages.us = 180000; } },
  childcare: { children: 2, childrenWithSsn: 2, careChildren: 1, careCosts: 5000, careEmployer: 700 },
  'childcare, high income': { children: 2, childrenWithSsn: 1, careChildren: 2, careCosts: 9000, people: (p) => { p.citizen.rows.wages.us = 121234; } },
  'no child lived with the citizen': { children: 1, childrenWithSsn: 1, head: { qualifyingPerson: false } },
  'earlier joint choice': { earlierJointChoice: true },
  'two states': { twoStates: true },
  'self-employed': { people: (p) => { p.arrival.rows.selfEmployment.ukBefore = 5; } },
  'fund gains': { people: (p) => { p.citizen.rows.fundGains.us = 5; } },
  pension: { people: (p) => { p.arrival.rows.pensions.ukAfter = 5000; } },
  'every hard case': { people: (p) => { p.arrival.rows.selfEmployment.ukBefore = 9000; p.citizen.rows.fundGains.us = 700; p.citizen.rows.pensions.ukAfter = 8000; }, usWorkUkPay: true, usIncomeBefore: true, twoStates: true },
  'US work, UK pay': { usWorkUkPay: true },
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
        if (want.routes[route].available) agree(get(`credits.${route}`), want.routes[route].credits, `${caseName}, ${dateName}, ${route} credits`);
        if (route === 'joint' && want.routes.separate.total !== null) for (const part of ['federal', 'state'])
          assert.equal(/incomplete/.test(get(`headings.${part}`)), want.incomplete[part], `${caseName}, ${dateName}, ${part} heading`);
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
  for (const key of ['taxYear', 'residenceDate', 'state', 'rate', 'marriedAtYearEnd', 'earlierJointChoice', 'earlierUsVisits', 'twoStates', 'usIncomeBefore', 'usWorkUkPay']) {
    const get = calc(couple({ [key]: undefined }));
    assert.equal(get('routes.joint.total'), 'Fill in Start here', key);
    for (const cell of get.all()) assert.ok(!isErrorValue(cell.value), `${key}: ${cell.sheet} row ${cell.r} column ${cell.c}`);
  }
});

test('a pasted word, a negative number or a bad date says Check your entries', () => {
  const bad = [
    { people: (p) => { p.citizen.rows.wages.us = 'abc'; } }, { people: (p) => { p.arrival.rows.other.ukAfter = -5; } },
    { people: (p) => { p.arrival.withheldState = 'n/a'; } }, { children: 'two' }, { children: 1, childrenWithSsn: 2 }, { children: 1, childrenWithSsn: 'one' }, { children: 1, careChildren: 2, careCosts: 100 }, { children: 1, careCosts: 100 }, { children: 1, careChildren: 1, careCosts: 'lots' }, { rate: 1.32 }, { rate: 'about 0.8' }, { taxYear: 2025 }, { taxYear: 'next year' },
  ];
  for (const over of bad) {
    const get = calc(couple(over));
    for (const part of ['federal', 'state', 'total', 'left']) assert.equal(get(`routes.joint.${part}`), 'Check your entries', JSON.stringify(over));
    for (const cell of get.all()) assert.ok(!isErrorValue(cell.value), `${cell.sheet} row ${cell.r} column ${cell.c}`);
  }
});

test('the exchange rate rejects an upside-down rate', () => {
  const { book, refs } = planner;
  const cell = book.getWorksheet(refs.rate.sheet).getCell(refs.rate.cell);
  assert.equal(cell.dataValidation.type, 'decimal');
  assert.deepEqual(cell.dataValidation.formulae, [0.4, 1]);
});

test('only yellow cells can be typed in', () => {
  {
    const { book, refs } = planner;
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
  for (const name of ['Start here', 'Documents', 'Income', 'Filing routes', 'State', 'Accounts', 'Summary'])
    assert.equal(planner.book.getWorksheet(name).getCell('A2').value, 'Rough estimate, not tax advice', name);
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

test('choosing 2027 says it uses 2026 state rates', () => {
  const on = (year) => calc(couple({ state: 'MA', residenceDate: `${year}-07-01` }), year).all().filter((c) => c.sheet === 'State').some((c) => /2026 state rates/.test(String(c.value)));
  assert.equal(on(2027), true);
  assert.equal(on(2026), false);
});

/* ---------- Accounts, Summary and About ---------- */

function accountsAgree(input, year, what) {
  const want = model.accounts(input, federal[year], types);
  const get = calc(input, year);
  for (const who of ['citizen', 'arrival']) assert.equal(get(`fbar.${who}`), want.fbar[who], `${what}: FBAR ${who}`);
  for (const who of ['joint', 'citizen', 'arrival']) assert.equal(get(`form8938.${who}`), want.form8938[who], `${what}: Form 8938 ${who}`);
}

test('account answers agree with the model', () => {
  const list = {
    'joint £9,000': [joint(9000)], 'joint £60,000': [joint(60000)], 'exactly the limit': [account('citizen', 'bank', 8000)],
    'just over': [account('citizen', 'bank', 8001)], pension: [account('arrival', 'workplace-pension', 40000)],
    'spent before the move': [account('arrival', 'bank', 80000, { highSince: 1000, yearEnd: 1000 })],
    'half-filled': [{ owner: 'citizen', type: 'bank' }], 'half-filled and over': [{ owner: 'citizen', type: 'bank' }, account('citizen', 'bank', 9000)],
    'no owner': [{ type: 'bank', currency: 'USD', highYear: 5, highSince: 5, yearEnd: 5 }], none: [],
    'every type': types.map((t) => account('joint', t.key, 700)),
  };
  for (const [name, accounts] of Object.entries(list)) for (const over of [{}, { residenceDate: '2025-06-01' }, { residenceDate: '2027-03-01' }, { residenceDate: undefined }, { yearEndRate: undefined }, { livedAbroad: { citizen: true, arrival: false } }, { livedAbroad: { citizen: false, arrival: true } }])
    accountsAgree(withAccounts(accounts, over), 2026, `${name} ${JSON.stringify(over)}`);
});

test('300 random sets of accounts agree with the model', () => {
  let seed = 20261229;
  const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const one = (choices) => choices[next(choices.length)];
  for (let i = 0; i < 300; i++) {
    const list = Array.from({ length: 1 + next(6) }, () => {
      const high = next(120000);
      const row = { owner: one(['citizen', 'arrival', 'joint']), type: one(types).key, currency: one(['GBP', 'USD']), highYear: high, highSince: next(high + 1), yearEnd: next(high + 1) };
      if (next(6) === 0) row[one(['highSince', 'yearEnd'])] = high + next(90000); // a slip
      if (next(8) === 0) delete row[one(Object.keys(row))];
      return row;
    });
    const over = { residenceDate: one(['2026-07-01', '2025-06-01']), livedAbroad: { citizen: next(2) === 0, arrival: next(2) === 0 } };
    accountsAgree(withAccounts(list, over), 2026, `case ${i} ${JSON.stringify(list)} ${JSON.stringify(over)}`);
  }
});

test('all 40 account rows count', () => {
  const list = Array.from({ length: 40 }, () => account('citizen', 'bank', 201)); // 40 x $251.25 = $10,050
  accountsAgree(withAccounts(list), 2026, 'forty rows');
  assert.equal(calc(withAccounts(list))('fbar.citizen'), 'File');
});

test('a word or a minus number in a balance never leads to No', () => {
  for (const bad of ['lots', -5]) assert.equal(calc(withAccounts([account('citizen', 'bank', 100, { highYear: bad })]))('fbar.citizen'), 'Fill in your accounts');
});

test('a Stocks and Shares ISA shows the fund warning', () => {
  const get = calc(withAccounts([account('arrival', 'stocks-isa', 100), account('arrival', 'bank', 100), account('arrival', 'sipp', 100)]));
  assert.match(get('accounts.0.message'), /PFIC/);
  assert.doesNotMatch(get('accounts.1.message'), /PFIC/);
  assert.match(get('accounts.2.message'), /Treat as yes until checked/);
  assert.match(get('accounts.2.message'), /GOV\.UK/);
  assert.ok(formulas().some((f) => f.at.startsWith('Accounts!') && f.formula.includes('https://www.americanvisaguide.com/life/tax#life_7a')));
});

test('an unfinished account row says so', () => {
  assert.equal(calc(withAccounts([{ owner: 'citizen', type: 'bank' }]))('accounts.0.message'), 'Fill in the rest of this row');
  const noSince = account('arrival', 'bank', 100, { highSince: undefined });
  assert.equal(calc(withAccounts([noSince]))('accounts.0.message'), 'Fill in the rest of this row');
  assert.notEqual(calc(withAccounts([noSince], { residenceDate: '2025-06-01' }))('accounts.0.message'), 'Fill in the rest of this row');
});

test('Summary fits one printed page and repeats the route totals', () => {
  const setup = planner.book.getWorksheet('Summary').pageSetup;
  assert.equal(setup.fitToPage, true);
  assert.equal(setup.fitToWidth, 1);
  assert.equal(setup.fitToHeight, 1);
  const get = calc(withAccounts([joint(9000)]));
  for (const route of ['joint', 'separate', 'head']) assert.equal(get(`summary.${route}.total`), get(`routes.${route}.total`));
  assert.equal(get('summary.fbar.citizen'), 'File');
});

test('Summary lists the filing dates', () => {
  const text = (year) => calc({}, year).all().filter((c) => c.sheet === 'Summary').map((c) => String(c.value)).join('\n');
  assert.match(text(2026), /15 April 2027/);
  assert.match(text(2026), /15 October 2027/);
  assert.match(text(2027), /18 April 2028/);
  assert.match(text(2027), /16 October 2028/);
});

test('About lists every source with its date, and credits Tax Foundation', () => {
  for (const year of [2026, 2027]) {
    const about = planner.book.getWorksheet('About');
    const text = [];
    about.eachRow((row) => row.eachCell((cell) => text.push(cell.value?.text ? `${cell.value.text} ${cell.value.hyperlink}` : String(cell.value))));
    const all = text.join('\n');
    assert.match(all, /Tax Foundation.*CC BY-NC 4\.0.*reformatted/s);
    for (const s of federal[year].sources) assert.ok(all.includes(s.url), s.url);
    assert.match(all, /29 December 2026/);
    assert.match(all, /11 February 2026/);
  }
});

test('the tabs come in reading order, and one file covers both years', async () => {
  const { OUTPUT } = await import('../scripts/build-tax-planner.mjs');
  assert.equal(OUTPUT.split('/').slice(-3).join('/'), 'public/downloads/american-visa-guide-tax-planner.xlsx');
  assert.deepEqual(planner.book.worksheets.map((s) => s.name), ['Start here', 'Documents', 'Income', 'Filing routes', 'State', 'Accounts', 'Summary', 'About', 'Data']);
});

test('the State tab says how final the figures are', () => {
  for (const [code, words] of [['MA', /^Official 2026 figures/], ['AZ', /from 2025/], ['UT', /^Draft/]])
    assert.match(calc(couple({ state: code }))('state.figures'), words, code);
});

test('Summary asks whether an account counts only when that is unclear', () => {
  const asks = (type) => calc(withAccounts([account('arrival', type, 100)]))('summary.askAccounts');
  assert.equal(asks('stocks-isa'), '');
  assert.match(asks('sipp'), /do they count/);
});

test('an unclear account does not repeat itself', () => {
  const text = calc(withAccounts([account('arrival', 'sipp', 100)]))('accounts.0.message');
  assert.ok((text.match(/ask a preparer/gi) || []).length <= 2, text);
});

test('a row whose balances disagree says so', () => {
  const slip = account('citizen', 'bank', 100, { yearEnd: 20000 });
  assert.match(calc(withAccounts([slip]))('accounts.0.message'), /^Check this row/);
  assert.equal(calc(withAccounts([slip]))('fbar.citizen'), 'File');
  assert.doesNotMatch(calc(withAccounts([account('citizen', 'bank', 100)]))('accounts.0.message'), /Check this row/);
});

test('the entry checks in the finished file never overlap', async () => {
  const JSZip = require('jszip');
  {
    const zip = await JSZip.loadAsync(await planner.book.xlsx.writeBuffer());
    for (const name of Object.keys(zip.files).filter((n) => /worksheets\/sheet\d+\.xml$/.test(n))) {
      const seen = new Set();
      const xml = await zip.file(name).async('string');
      for (const [, ref] of xml.matchAll(/<dataValidation [^>]*sqref="([^"]+)"/g)) {
        const [a, b = a] = ref.split(':').map((x) => [x.charCodeAt(0), Number(x.slice(1))]);
        for (let c = a[0]; c <= b[0]; c++) for (let r = a[1]; r <= b[1]; r++) {
          assert.ok(!seen.has(`${c}-${r}`), `${name} ${ref}`);
          seen.add(`${c}-${r}`);
        }
      }
    }
  }
});

test('Income says which months and which place each amount belongs to', () => {
  const text = words().join('\n');
  assert.match(text, /1 January to 31 December/);
  assert.match(text, /P60 runs from 6 April to 5 April/);
  assert.match(text, /where the work was done/);
  assert.match(text, /selling your main home/);
});

/* ---------- The year choice ---------- */

test('Start here offers both years, and a new file opens on 2026', () => {
  const { sheet, cell, input } = planner.refs.taxYear;
  assert.equal(input, true);
  const choice = planner.book.getWorksheet(sheet).getCell(cell);
  assert.equal(choice.value, 2026);
  assert.deepEqual(choice.dataValidation.formulae, ['"2026,2027"']);
});

test('a year stored as text still works', () => {
  assert.equal(calc(couple({ taxYear: '2027', residenceDate: '2027-07-01' }))('routes.joint.total'), calc(couple({ residenceDate: '2027-07-01' }), 2027)('routes.joint.total'));
});

test('every tab says which year it shows, and no label is left on the other year', () => {
  for (const [year, other] of [[2026, 2027], [2027, 2026]]) {
    const cells = calc({}, year).all();
    for (const name of ['Start here', 'Documents', 'Income', 'Filing routes', 'State', 'Accounts', 'Summary'])
      assert.ok(cells.some((c) => c.sheet === name && c.r === 1 && c.value === year), `${name} ${year}`);
    for (const c of cells.filter((x) => ['Start here', 'Income', 'Accounts'].includes(x.sheet)))
      assert.ok(!String(c.value ?? '').includes(String(other)), `${year}: ${c.sheet} row ${c.r}: ${c.value}`);
    assert.ok(cells.some((c) => c.sheet === 'Accounts' && c.value === `Balance on 31 December ${year}`));
  }
});

test('headings and table heads change color with the year', () => {
  for (const name of ['Start here', 'Documents', 'Income', 'Filing routes', 'State', 'Accounts', 'Summary']) {
    const sheet = planner.book.getWorksheet(name);
    const rules = sheet.conditionalFormattings.flatMap((f) => f.rules.map((r) => ({ ...r, ref: f.ref }))).filter((r) => !/ISBLANK/.test(r.formulae[0]));
    assert.ok(rules.length > 0, name);
    for (const r of rules) {
      assert.match(r.formulae[0], /^\$[A-Z]\$1=2027$/, name); // same tab: Google Sheets refuses other tabs here
      assert.equal(sheet.getCell(r.formulae[0].split('=')[0].replace(/\$/g, '')).numFmt, '"Tax year "0');
    }
  }
});

test('no account message is taller than its row', () => {
  const sheet = planner.book.getWorksheet('Accounts');
  for (const t of types) {
    const text = calc(withAccounts([account('joint', t.key, 100, { yearEnd: 200 })]))('accounts.0.message');
    const lines = Math.ceil(text.length / (sheet.getColumn('H').width * 0.95));
    assert.ok(lines * 15 <= sheet.getRow(25).height, `${t.key}: ${text.length} characters`);
  }
});

/* ---------- Answers deleted by mistake ---------- */

const NEEDED = { taxYear: 'tax year', residenceDate: 'tax residence date', state: 'state', rate: 'exchange rate', marriedAtYearEnd: 'married on 31 December', earlierJointChoice: 'earlier joint choice', earlierUsVisits: 'earlier time in the US', usIncomeBefore: 'earlier US income', twoStates: 'more than one state', usWorkUkPay: 'US work for a UK employer' };

test('Start here names each answer that is blank', () => {
  assert.equal(calc(couple())('start.needed'), 'Every answer the planner needs is filled in.');
  for (const [key, name] of Object.entries(NEEDED)) assert.equal(calc(couple({ [key]: undefined }))('start.needed'), `Still needed: • ${name}`, key);
});

test('a blank answer the planner needs turns orange and keeps its list', () => {
  const sheet = planner.book.getWorksheet('Start here');
  for (const key of Object.keys(NEEDED)) {
    const { cell } = planner.refs[key];
    const rule = sheet.conditionalFormattings.find((f) => f.ref === cell);
    assert.equal(rule?.rules[0].formulae[0], `ISBLANK($B$${cell.slice(1)})`, key);
    assert.ok(sheet.getCell(cell).dataValidation.type, key);
  }
  const ssn = sheet.conditionalFormattings.find((f) => f.ref === planner.refs.childrenWithSsn.cell);
  assert.equal(ssn.rules[0].formulae[0], 'AND(SUM($B$9)>0,ISBLANK($B$28))'); // only once there is a child
  const order = sheet.conditionalFormattings.flatMap((f) => f.rules.map((r) => r.priority));
  assert.equal(new Set(order).size, order.length);
});

/* ---------- Where each exchange rate comes from ---------- */

const CONVERTER = 'https://fiscaldata.treasury.gov/currency-exchange-rates-converter/';

test('each exchange rate links its official source and says what to use before it is out', () => {
  const start = planner.book.getWorksheet('Start here');
  const accounts = planner.book.getWorksheet('Accounts');
  assert.match(start.getCell('C11').value.hyperlink, /irs\.gov.*yearly-average/);
  assert.equal(start.getCell('B11').value.hyperlink, 'https://www.irs.gov/individuals/international-taxpayers/foreign-currency-and-currency-exchange-rates');
  assert.equal(start.getCell('A11').value.hyperlink, CONVERTER);
  assert.equal(accounts.getCell('C5').value.hyperlink, CONVERTER);
  const get = calc(couple());
  assert.match(get.all().find((c) => c.sheet === 'Start here' && c.r === 10 && c.c === 3).value, /IRS yearly average for 2026, which comes out after the year ends\. Until then, use the latest Treasury rate.*The IRS general rule is the rate when you were paid/);
});

/* ---------- Layout ---------- */

const solid = (cell) => cell.fill?.fgColor?.argb;

test('every tab keeps its title bar in view, and the working tabs link to the next one', () => {
  const next = { 'Start here': 'Documents', Documents: 'Income', Income: 'Filing routes', 'Filing routes': 'State', State: 'Accounts', Accounts: 'Summary' };
  for (const sheet of planner.book.worksheets) {
    assert.ok(solid(sheet.getCell('A1')), `${sheet.name} title bar`);
    assert.equal(sheet.getCell('A1').font.color.argb, 'FFFFFFFF', sheet.name);
    assert.equal(sheet.views[0].state, 'frozen', sheet.name);
    assert.equal(sheet.views[0].ySplit, 1, sheet.name);
    assert.ok(sheet.properties.tabColor, sheet.name);
    if (next[sheet.name]) assert.equal(sheet.getCell('C2').formula, `HYPERLINK("#'${next[sheet.name]}'!A1","Next: ${next[sheet.name]}")`);
  }
});

test('answers share one color, and it is never the color of a cell to fill in', () => {
  const answer = solid(planner.book.getWorksheet('Accounts').getCell('B11'));
  assert.ok(answer && answer !== 'FFFFF2CC');
  for (const [path, r] of Object.entries(planner.refs)) {
    if (!/^(routes|fbar|form8938)\./.test(path)) continue;
    assert.equal(solid(planner.book.getWorksheet(r.sheet).getCell(r.cell)), answer, path);
  }
});

test('no fixed text is taller than its row', () => {
  // Filled in, empty, a move after the tax year, and every reason or warning on its own.
  const reasons = ['earlier visits', 'US work, UK pay', 'US income before', 'two states', 'not married', 'self-employed', 'fund gains', 'pension', 'childcare', 'low income, refund'];
  const shown = [couple(), {}, couple({ residenceDate: '2028-02-01' }), ...reasons.map((name) => couple(cases[name]))].flatMap((input) => calc(input).all());
  for (const { sheet: name, r, c, value } of shown) {
    if (name === 'Data' || typeof value !== 'string') continue;
    const sheet = planner.book.getWorksheet(name);
    const cell = sheet.getCell(r, c);
    if (!cell.alignment?.wrapText || (cell.isMerged && cell.master !== cell)) continue;
    let width = 0;
    for (let i = c; i === c || (sheet.getCell(r, i).isMerged && sheet.getCell(r, i).master === cell); i++) width += sheet.getColumn(i).width;
    const lines = Math.ceil((value.length * (cell.font?.size || 11)) / 11 / width);
    assert.ok(lines * 15 <= (sheet.getRow(r).height || 15), `${name} row ${r}: ${value.slice(0, 50)}`);
  }
});

test('readers can widen a column', async () => {
  const JSZip = require('jszip');
  const zip = await JSZip.loadAsync(await planner.book.xlsx.writeBuffer());
  for (const name of Object.keys(zip.files).filter((n) => /worksheets\/sheet\d+\.xml$/.test(n)))
    assert.match(await zip.file(name).async('string'), /<sheetProtection[^>]*sheet="1"[^>]*formatColumns="0"/, name);
});

test('every cell to fill in has a border on all sides, even while it is empty', () => {
  for (const r of Object.values(planner.refs).filter((x) => x.input)) {
    const { border = {} } = planner.book.getWorksheet(r.sheet).getCell(r.cell);
    for (const side of ['top', 'bottom', 'left', 'right']) assert.ok(border[side], `${r.sheet}!${r.cell} ${side}`);
  }
});

test('the State tab says when a state has no notes', () => {
  const notes = (code) => calc(couple({ state: code })).all().filter((c) => c.sheet === 'State' && c.c === 1 && c.r >= 16 && c.r <= 19).map((c) => c.value).join('');
  const quiet = states.states.find((s) => !s.notes?.length && !s.localTax);
  if (quiet) assert.equal(notes(quiet.code), 'No notes for this state.');
  assert.doesNotMatch(notes('UT'), /No notes/);
});

test('the withholding notes say income tax only, for both people', () => {
  const text = words();
  assert.equal(text.filter((t) => t === 'Federal income tax only: W-2 box 2, or Fed Withholding on your last pay stub. Leave out Social Security (OASDI) and Medicare. Add any estimated payments you made with Form 1040-ES.').length, 2);
  assert.equal(text.filter((t) => t === 'State income tax only: W-2 box 17, or the state withholding line on your last pay stub. Add any estimated payments you made to your state.').length, 2);
});

test('earlier time in the US shows the figures with a warning beside the routes it can change', () => {
  const show = (over) => {
    const get = calc(couple(over));
    const on = (sheet) => get.all().filter((c) => c.sheet === sheet).map((c) => String(c.value ?? '')).join('\n');
    return { get, routes: on('Filing routes'), summary: on('Summary') };
  };
  const warned = show({ earlierUsVisits: true });
  assert.equal(typeof warned.get('routes.separate.total'), 'number');
  assert.match(warned.routes, /Check the tax residence date\./);
  assert.equal(warned.get('problems.earlierUsVisits'), 'Applies to you');
  assert.doesNotMatch(warned.routes, /\(incomplete\)/);
  assert.equal(warned.get('routes.joint.available'), 'Yes, if you both choose it');
  assert.equal(warned.get('routes.separate.available'), 'Yes, but check the date');
  assert.equal(warned.get('routes.head.available'), 'Yes, on your answers, but check the date');
  assert.match(warned.summary, /Earlier time in the US/);
  assert.doesNotMatch(warned.summary, /None from Filing routes/);

  const plain = show({});
  assert.doesNotMatch(plain.routes + plain.summary, /check the date|Check the tax residence date/);
  assert.doesNotMatch(plain.summary, /Earlier time in the US/);
  assert.equal(plain.get('problems.earlierUsVisits'), '');
  assert.match(plain.summary, /None from Filing routes/);

  const both = show({ earlierUsVisits: true, usWorkUkPay: true });
  assert.equal(typeof both.get('routes.joint.total'), 'number');
  assert.equal(both.get('headings.total'), 'Total (incomplete)');

  // An earlier move, so the date no longer changes anything this year.
  assert.doesNotMatch(show({ earlierUsVisits: true, residenceDate: '2025-06-01' }).routes, /check the date|Check the tax residence date/);
});

test('the wages note says which US figure to use, for both people', () => {
  assert.equal(words().filter((t) => t === 'US: W-2 box 1, or federal taxable gross on your last pay stub. UK: before tax, 1 January to 31 December. A P60 runs from 6 April to 5 April, so add up your payslips instead.').length, 2);
});

/* ---------- Tax credits ---------- */

test('with a child, the planner waits for the Social Security question', () => {
  const get = calc(couple({ children: 2, childrenWithSsn: undefined }));
  assert.equal(get('routes.joint.total'), 'Fill in Start here');
  assert.match(get('start.needed'), /children with a Social Security number/);
  assert.equal(typeof calc(couple({ children: 2, childrenWithSsn: 0 }))('routes.joint.total'), 'number');
  assert.equal(typeof calc(couple())('routes.joint.total'), 'number');
});

test('Filing routes links the IRS checker when the earned income credit is possible', () => {
  const said = (over) => calc(couple({ empty: true, state: 'TX', ...over })).all().some((c) => c.sheet === 'Filing routes' && /low enough for the earned income tax credit/.test(c.value));
  const wages = (us) => (p) => { p.citizen.rows.wages.us = us; };
  assert.equal(said({ children: 2, people: wages(65000) }), true);
  assert.equal(said({ children: 2, people: wages(66000) }), false);
  assert.equal(said({}), false);
  assert.equal(said({ people: (p) => { wages(30000)(p); p.arrival.rows.pensions.us = 5; } }), false);
});

/* ---------- Documents ---------- */

const keep = (over, year = 2026) => { const get = calc(couple(over), year); return (name) => get(`keep.${name}`); };
const day = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86400000);

test('Documents works out how long to keep records for each year', () => {
  const a = keep({});
  assert.equal(a('three'), day('2030-04-15')); // three years after the due date
  assert.equal(a('six'), day('2033-04-15'));
  assert.equal(a('fbar'), day('2032-10-15')); // five years after the FBAR due date, with its extension
  assert.equal(a('ten'), day('2037-04-15')); // ten years after the regular due date
  assert.equal(a('uk'), day('2029-02-05')); // 22 months after 5 April 2027
  assert.equal(a('folder'), day('2037-04-15'));
  const b = keep({}, 2027);
  assert.equal(b('three'), day('2031-04-18'));
  assert.equal(b('fbar'), day('2033-10-15'));
  assert.equal(b('ten'), day('2038-04-18'));
});

test('a late return moves the three and six year dates, and an early one does not', () => {
  assert.equal(keep({ filedDate: day('2027-10-01') })('three'), day('2030-10-01'));
  assert.equal(keep({ filedDate: day('2027-10-01') })('six'), day('2033-10-01'));
  assert.equal(keep({ filedDate: day('2027-02-01') })('three'), day('2030-04-15'));
  assert.equal(keep({ filedDate: 'soon' })('three'), day('2030-04-15'));
});

test('Documents counts what is still to find', () => {
  const total = Object.keys(planner.refs).filter((k) => /^documents\.\d+\.status$/.test(k)).length;
  assert.ok(total >= 20);
  assert.equal(calc(couple())('documents.left'), total);
  assert.equal(calc(couple({ 'documents.0.status': 'Saved', 'documents.1.status': 'Not for me', 'documents.2.status': 'Need it' }))('documents.left'), total - 2);
});

test('every document says what to save, how long to keep it, and where that comes from', () => {
  const sheet = planner.book.getWorksheet('Documents');
  for (const [key, r] of Object.entries(planner.refs).filter(([k]) => /^documents\.\d+\.status$/.test(k))) {
    const row = r.cell.slice(1);
    for (const col of ['A', 'B', 'D']) assert.ok(sheet.getCell(`${col}${row}`).value, `${key} ${col}`);
    assert.match(sheet.getCell(`F${row}`).value.hyperlink, /^https:\/\/(www\.)?(irs\.gov|gov\.uk|ssa\.gov|i94\.cbp\.dhs\.gov)\//, key);
  }
  const text = words().join('\n');
  assert.match(text, /original, a duplicate original or a certified copy/); // Publication 514
  assert.doesNotMatch(text, /choice carries on in later years/); // the move-year choice is made once
  // Someone who enters on an immigrant visa gets no I-94 for that entry, so it can only prove earlier visits.
  assert.doesNotMatch(text, /Entry stamp, I-94/);
  assert.match(text, /stamped immigrant visa/);
  assert.match(text, /earlier visits, print your I-94 travel history/);
  assert.match(text, /until you start getting Social Security benefits/i); // Publication 17
});

test('the planner explains who can be paid a refunded child credit', () => {
  const text = words().join('\n');
  assert.match(text, /US citizen, US national or “qualified alien”, such as a green card holder, on the day you file/);
  assert.match(text, /Schedule 3-A/);
  const links = [];
  planner.book.getWorksheet('About').eachRow((row) => row.eachCell((c) => links.push(c.value?.hyperlink || '')));
  assert.ok(links.some((url) => url.includes('/2026-26208/'))); // the final rule, 91 FR 85190
});

test('About links Excel1040 for people who prepare their own return', () => {
  const links = [];
  planner.book.getWorksheet('About').eachRow((row) => row.eachCell((c) => links.push(c.value?.hyperlink)));
  assert.ok(links.some((url) => url === 'https://sites.google.com/view/incometaxspreadsheet/home'));
});

test('About lists where to get help, and who free help cannot take', () => {
  const links = [];
  const text = [];
  planner.book.getWorksheet('About').eachRow((row) => row.eachCell((c) => { links.push(c.value?.hyperlink || ''); text.push(String(c.value?.text || c.value)); }));
  for (const part of ['sitelocator', 'taxaide', 'rpo.jsf', '#help']) assert.ok(links.some((url) => url.includes(part)), part);
  assert.match(text.join('\n'), /cannot do your return if you must file an FBAR/);
});

test('each hard case says what the figures do, with a link, and marks the ones that apply', () => {
  const cases = { selfEmployment: { people: (p) => { p.arrival.rows.selfEmployment.ukAfter = 5; } }, usWorkUkPay: { usWorkUkPay: true }, marriedAtYearEnd: { marriedAtYearEnd: false }, twoStates: { twoStates: true } };
  for (const [key, input] of Object.entries(cases)) {
    assert.equal(calc(couple(input))(`problems.${key}`), 'Applies to you', key);
    assert.equal(calc(couple({}))(`problems.${key}`), '', key);
  }
  const sheet = planner.book.getWorksheet('Filing routes');
  for (let r = 13; r <= 20; r++) {
    assert.ok(sheet.getCell(`C${r}`).value.length > 80, `row ${r} explains`);
    assert.match(sheet.getCell(`H${r}`).value.hyperlink, /^https:/);
  }
});

test('no answer in the planner is only "ask a preparer"', () => {
  assert.ok(!words().some((w) => /"[^"]*(Incomplete: ask a preparer|Ask a preparer\.?)"/.test(w) || /hides the tax figures/.test(w)));
});

test('white text only ever sits on a dark fill', () => {
  for (const sheet of planner.book.worksheets) sheet.eachRow((row) => row.eachCell((cell) => {
    if (cell.font?.color?.argb === 'FFFFFFFF') assert.equal(cell.fill?.fgColor?.argb, planner.book.getWorksheet('Filing routes').getCell('A5').fill.fgColor.argb, `${sheet.name}!${cell.address}`);
  }));
});

test('Summary gives the last estimated tax payment date for each year', () => {
  for (const [year, date] of [[2026, '15 January 2027'], [2027, '18 January 2028']]) {
    const text = calc(couple(), year).all().filter((c) => c.sheet === 'Summary').map((c) => String(c.value ?? '')).join('\n');
    assert.ok(text.includes(date), `${year}`);
    assert.match(text, /90% of this year’s tax/);
  }
});

test('the withheld rows say to add quarterly payments, for both people and both taxes', () => {
  const list = words();
  for (const form of ['Add any estimated payments you made with Form 1040-ES.', 'Add any estimated payments you made to your state.'])
    assert.equal(list.filter((t) => t.includes(form)).length, 2, form);
});

test('both date cells say how to type a date, beside the cell and when it is selected', () => {
  const how = /1 July 2026/;
  for (const [path, note] of [['residenceDate', 'C7'], ['filedDate', 'C7']]) {
    const { sheet: name, cell } = planner.refs[path];
    const sheet = planner.book.getWorksheet(name);
    const beside = sheet.getCell(note);
    assert.match(String(beside.formula ?? beside.value), /month as a word/, name);
    const { showInputMessage, prompt, error } = sheet.getCell(cell).dataValidation;
    assert.equal(showInputMessage, true);
    assert.match(prompt, how);
    assert.match(error, how);
    assert.equal(sheet.getCell(cell).numFmt, 'd mmmm yyyy');
  }
});

test('a date pasted as words is named as the problem, on Start here and on Accounts', () => {
  const get = calc(withAccounts([account('arrival', 'bank', 20000)], { residenceDate: 'July last year' }));
  assert.match(String(get.all().find((c) => c.sheet === 'Start here' && c.r === 7 && c.c === 3).value), /cannot read this as a date/);
  assert.equal(get('fbar.arrival'), 'Check your entries');
  assert.equal(get('form8938.joint'), 'Check your entries');
  assert.equal(get('routes.joint.total'), 'Check your entries');
  assert.doesNotMatch(String(calc(couple()).all().find((c) => c.sheet === 'Start here' && c.r === 7 && c.c === 3).value), /cannot read/);
});

test('no note says the planner cannot work out state tax, now that it shows a figure', () => {
  assert.ok(!words().some((w) => /cannot work out state tax/.test(w)));
});

const at = (get, sheet, r, c) => get.all().find((x) => x.sheet === sheet && x.r === r && x.c === c)?.value;

test('a rate pasted the wrong way up gives no dollar totals, and the note gives the right way up', () => {
  const { cell } = planner.refs['people.arrival.wages.ukAfter'];
  const row = Number(cell.slice(1));
  const people = (p) => { p.citizen.rows = { wages: { us: 5000 } }; p.arrival.rows = { wages: { ukAfter: 8000 } }; };
  const citizenRow = Number(planner.refs['people.citizen.wages.us'].cell.slice(1));
  const show = (rate) => calc(couple({ people, rate }));
  for (const rate of [1.25, 125, 0.2, 'about 0.8']) {
    const get = show(rate);
    assert.equal(at(get, 'Income', row, 7), 'Check the rate', String(rate));
    assert.equal(at(get, 'Income', citizenRow, 7), 5000, 'US pay needs no rate');
    assert.equal(get('routes.joint.total'), 'Check your entries');
  }
  assert.match(at(show(1.25), 'Start here', 10, 3), /dollars per pound.*0\.8 instead/);
  assert.match(at(show(125), 'Start here', 10, 3), /cannot use this rate/);
  assert.equal(at(show(0.8), 'Income', row, 7), 10000);
  assert.match(at(show(0.8), 'Start here', 10, 3), /IRS yearly average for 2026/);
  assert.equal(at(show(undefined), 'Income', row, 7), '');
});

test('a year-end rate pasted the wrong way up is named on each pound account', () => {
  const show = (yearEndRate, currency = 'GBP') => calc(withAccounts([{ ...account('citizen', 'bank', 20000), currency }], { yearEndRate }));
  for (const rate of [1.25, 'about 0.8']) {
    assert.match(show(rate)('accounts.0.message'), /^Check the exchange rate/);
    assert.notEqual(show(rate)('fbar.citizen'), show(0.8)('fbar.citizen'));
    assert.match(at(show(rate), 'Accounts', 11, 3), /^Check the exchange rate/);
  }
  assert.doesNotMatch(show(1.25, 'USD')('accounts.0.message'), /exchange rate/);
  assert.doesNotMatch(show(0.8)('accounts.0.message'), /exchange rate/);
  assert.doesNotMatch(at(show(0.8), 'Accounts', 11, 3), /exchange rate/);
  assert.equal(show(undefined)('accounts.0.message'), 'Fill in the rest of this row');
});

test('each rate cell says why it is needed and which number to copy', () => {
  for (const year of [2026, 2027]) {
    const get = calc(couple(), year);
    const why = at(get, 'Start here', 10, 3);
    assert.match(why, /returns are in dollars/);
    assert.match(why, /cannot look it up/);
    const where = at(get, 'Start here', 12, 1);
    assert.match(where, new RegExp(`United Kingdom, Pound, under ${year}`));
    assert.match(where, /1\.00 U\.S\. Dollar =/);
    const accounts = at(get, 'Accounts', 4, 1);
    assert.match(accounts, /last day of the year/);
    assert.match(accounts, new RegExp(`31 December ${year}`));
    assert.match(accounts, /1\.00 U\.S\. Dollar =/);
  }
});

test('Start here and About carry the advice notice, and About lists the tax firms', async () => {
  const { ADVICE } = await import('../scripts/tax-planner/sheets.mjs');
  assert.ok(planner.book.getWorksheet('Start here').getCell('A3').text.startsWith(ADVICE));
  const cells = [];
  planner.book.getWorksheet('About').eachRow((row) => row.eachCell((c) => cells.push(c.value?.hyperlink || c.value)));
  assert.ok(cells.includes(ADVICE));
  for (const url of ['https://www.greenbacktaxservices.com/', 'https://universaltaxprofessionals.com/', 'https://brighttax.com/', 'https://www.myexpattaxes.com/', 'https://expatfile.tax/'])
    assert.ok(cells.some((cell) => cell === url), url);
});

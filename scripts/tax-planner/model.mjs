/* The planner's rules in plain JavaScript. The spreadsheet repeats them as
   formulas; the tests check the two agree. Nothing here is rounded. */

export const MESSAGES = {
  start: 'Fill in Start here',
  entries: 'Check your entries',
  head: 'Not on your answers',
  edition: 'Choose the year you move, or a later year',
  accounts: 'Fill in your accounts',
  file: 'File',
  no: 'No on these numbers',
  ask: 'Treat as yes until checked',
};

export const ROWS = ['wages', 'selfEmployment', 'interest', 'dividends', 'gains', 'fundGains', 'pensions', 'other'];
export const INVESTMENT = ['interest', 'dividends', 'gains', 'fundGains'];

const sum = (list) => list.reduce((a, b) => a + b, 0);

export function bracketTax(amount, brackets) {
  return sum(brackets.map(([from, rate], i) => {
    const to = brackets[i + 1]?.[0] ?? Infinity;
    return Math.max(0, Math.min(amount, to) - from) * rate;
  }));
}

export function modeFor({ residenceDate, earlierJointChoice }, taxYear) {
  if (earlierJointChoice) return 'later'; // the choice carries on (Publication 519)
  if (residenceDate > `${taxYear}-12-31`) return 'before';
  return residenceDate > `${taxYear}-01-01` ? 'move-year' : 'later';
}

// What one person puts on a return, in dollars.
function counted(person, rate, sinceMoveOnly) {
  const out = { invest: { uk: 0, tax: 0 }, earn: { uk: 0, tax: 0 }, us: 0, after: 0 };
  for (const [name, row] of Object.entries(person.rows)) {
    const group = INVESTMENT.includes(name) ? out.invest : out.earn;
    const before = sinceMoveOnly ? 0 : 1;
    group.uk += (row.ukAfter + before * row.ukBefore) / rate;
    group.tax += (row.taxAfter + before * row.taxBefore) / rate;
    out.us += row.us;
    out.after += row.ukAfter / rate + row.us;
  }
  out.total = out.us + out.invest.uk + out.earn.uk;
  return out;
}

function combine(a, b) {
  const add = (k) => ({ uk: a[k].uk + b[k].uk, tax: a[k].tax + b[k].tax });
  return { invest: add('invest'), earn: add('earn'), us: a.us + b.us, after: a.after + b.after, total: a.total + b.total };
}

// Tax after the credit for UK tax.
function federalTax(ret, brackets, deduction) {
  const tax = bracketTax(Math.max(0, ret.total - deduction), brackets);
  if (!ret.total) return 0;
  const credit = (g) => Math.min(g.tax, tax * g.uk / ret.total);
  return tax - credit(ret.invest) - credit(ret.earn);
}

const steps = (income, { over, each }) => Math.ceil(Math.max(0, income - over) / each);

// The childcare credit before the limit to tax owed (Form 2441). Joint returns only.
function careCredit(input, both, earnings, care) {
  const kids = input.careChildren || 0;
  if (!kids) return 0;
  const most = (kids === 1 ? care.costs.one : care.costs.two) - (input.careEmployer || 0);
  const costs = Math.max(0, Math.min(input.careCosts || 0, most, ...earnings));
  const first = Math.max(care.first.floor, care.rate - care.point * steps(both.total, care.first));
  return costs * Math.max(care.second.floor, first - care.point * steps(both.total, care.second));
}

/* Credits for children on one return, in the IRS order: childcare first, then
   the child tax credit, then the part of it that can be refunded (Schedule 8812). */
function childCredits(input, tax, income, earned, limit, care, child) {
  const kids = input.childrenWithSsn || 0;
  const full = kids * child.amount + ((input.children || 0) - kids) * child.other;
  const amount = Math.max(0, full - child.phaseOut.less * steps(income, { over: limit, each: child.phaseOut.each }));
  const careUsed = Math.min(care, tax);
  const used = Math.min(amount, tax - careUsed);
  const { most, earnedOver, rate } = child.refund;
  return careUsed + used + Math.min(amount - used, kids * most, rate * Math.max(0, earned - earnedOver));
}

// An amount after any shrinking with income.
function worth(a, income) {
  if (!a) return 0;
  if (!a.reduce) return a.amount;
  return Math.max(a.reduce.floor, a.amount - a.reduce.rate * Math.max(0, income - a.reduce.from));
}

function stateTax(ret, state, status, children, noDeduction) {
  if (state.kind === 'none' || state.kind === 'gains-only' || !ret.total) return 0;
  const parts = noDeduction ? [] : [
    [state.deduction[status], 1], [state.exemption[status], 1], [state.exemption.dependent, children],
  ];
  const off = (as) => sum(parts.map(([a, n]) => (a?.as === as ? n * worth(a, ret.total) : 0)));
  const taxable = Math.max(0, ret.total - off('deduction'));
  const flat = state.flatAmount && taxable > state.flatAmount.over ? state.flatAmount.amount : 0;
  const tax = Math.max(0, bracketTax(taxable, state[status]) + flat - off('credit'));
  return tax * ret.after / ret.total;
}

function findProblems(input) {
  const { citizen, arrival } = input.people;
  const has = (name) => [citizen, arrival].some((p) => Object.values(p.rows[name]).some((v) => v > 0));
  return [
    [!input.rate, 'rate'], [!input.residenceDate, 'date'],
    [has('selfEmployment'), 'self-employment'], [has('fundGains'), 'fund-gains'], [has('pensions'), 'pensions'],
    [input.usIncomeBefore, 'us-income-before'],
    [input.usWorkUkPay, 'us-work-uk-pay'], [input.twoStates, 'two-states'], [!input.marriedAtYearEnd, 'not-married'],
  ].filter(([on]) => on).map(([, name]) => name);
}

export function estimate(input, federal, state) {
  const mode = input.residenceDate ? modeFor(input, federal.taxYear) : undefined;
  const problems = findProblems(input);
  if (mode === 'before') problems.push('edition');
  const blocked = ['rate', 'date', 'edition'].some((p) => problems.includes(p));
  const moveYear = mode === 'move-year';
  const kids = input.children || 0;
  const { citizen: c, arrival: a } = input.people;
  const withheld = c.withheldFederal + c.withheldState + a.withheldFederal + a.withheldState;

  const h = input.head;
  const married = Boolean(input.marriedAtYearEnd);
  const headOk = Boolean(married && h.residentAllYear && h.qualifyingPerson && h.halfCosts && (moveYear || h.spouseApartSixMonths));

  const none = { federal: null, state: null, total: null, left: null, credits: null };
  // A problem marks a figure as incomplete. It never hides one.
  const incomplete = { federal: problems.some((p) => p !== 'two-states'), state: problems.length > 0 };
  const route = (available, work, single = false) => {
    if (blocked) return { ...none, available, problems };
    // Not married: joint and head are not open, and separate returns stand for two single ones.
    if (!married && !single) return { ...none, available, problems };
    const tax = work();
    const total = tax.federal + tax.state;
    return {
      federal: tax.federal, credits: tax.credits, state: tax.state, total, left: total - withheld,
      available, problems, mayGetEarnedIncomeCredit: Boolean(!incomplete.federal && tax.mayGet),
    };
  };

  const earnings = (person) => {
    const w = person.rows.wages;
    return input.rate ? (w.ukBefore + w.ukAfter) / input.rate + w.us : 0;
  };
  const { child, care, earnedIncome } = federal.credits;

  const two = (status) => () => {
    const mine = counted(c, input.rate, false);
    const theirs = counted(a, input.rate, moveYear);
    const { brackets, standardDeduction: sd } = federal;
    const before = federalTax(mine, brackets[status], sd[status]);
    // A child has to have lived with the parent who claims them.
    const credits = h.qualifyingPerson === false ? 0 : childCredits(input, before, mine.total, earnings(c), child.phaseOut.other, 0, child);
    return {
      credits,
      federal: before - credits + federalTax(theirs, brackets.separate, moveYear ? 0 : sd.separate),
      state: stateTax(mine, state, 'single', kids, false) + stateTax(theirs, state, 'single', 0, moveYear),
    };
  };

  return {
    mode,
    // An earlier date would move the new arrival's income on a separate return, so warn. It hides nothing.
    checkDate: Boolean(moveYear && input.earlierUsVisits),
    incomplete,
    routes: {
      joint: route(married, () => {
        const both = combine(counted(c, input.rate, false), counted(a, input.rate, false));
        const before = federalTax(both, federal.brackets.joint, federal.standardDeduction.joint);
        const each = [earnings(c), earnings(a)];
        const earned = sum(each);
        const credits = childCredits(input, before, both.total, earned, child.phaseOut.joint, careCredit(input, both, each, care), child);
        const investment = both.invest.uk + sum([c, a].flatMap((p) => INVESTMENT.map((k) => p.rows[k].us)));
        return {
          credits,
          // Not worked out, only pointed to: it depends on facts the planner does not ask for.
          mayGet: earned > 0 && both.total < earnedIncome.endsJoint[Math.min(kids, 3)] && investment <= earnedIncome.investmentLimit,
          federal: before - credits,
          state: stateTax(both, state, 'joint', kids, false),
        };
      }),
      separate: route(true, two('separate'), true),
      head: route(headOk, two('head')),
    },
  };
}

const filled = (v) => typeof v === 'number';

export function accounts(input, federal, types) {
  const list = input.accounts || [];
  const mode = input.residenceDate ? modeFor(input, federal.taxYear) : undefined;
  const typeOf = (a) => types.find((t) => t.key === a.type);
  const dollars = (a, field) => a[field] / (a.currency === 'GBP' ? input.yearEndRate : 1);

  /* A highest balance cannot be lower than a later balance in the same row. If
     one is, the larger figure counts, so a slip never turns into a "No". */
  const AT_LEAST = { highYear: ['highYear', 'highSince', 'yearEnd'], highSince: ['highSince', 'yearEnd'], yearEnd: ['yearEnd'] };
  const value = (a, field) => dollars({ ...a, [field]: Math.max(...AT_LEAST[field].map((f) => a[f]).filter(filled)) }, field);

  /* form: which answer to read. tests: [balance field, limit] pairs; going over
     any one limit is enough. share: how much of a joint account counts. */
  const answer = (owners, form, tests, share = 1) => {
    if (!list.length) return MESSAGES.accounts;
    const mine = list.filter((a) => !a.owner || owners.includes(a.owner));
    const ready = (a) => a.owner && typeOf(a) && a.currency && (a.currency !== 'GBP' || input.yearEndRate) && tests.every(([f]) => filled(a[f]));
    const over = (answers) => tests.some(([f, limit]) =>
      sum(mine.filter((a) => ready(a) && answers.includes(typeOf(a)[form])).map((a) => (a.owner === 'joint' ? share : 1) * value(a, f))) > limit);
    if (over(['yes'])) return MESSAGES.file;
    if (!mine.every(ready)) return MESSAGES.accounts;
    return over(['yes', 'ask']) ? MESSAGES.ask : MESSAGES.no;
  };

  const fbar = (who) => answer([who, 'joint'], 'fbar', [['highYear', federal.fbarThreshold]]);
  /* Form 8938 instructions, "Joint Interest Valuation": spouses who are both US
     tax residents and file separately each count half of a joint account. */
  const half = mode === 'before' ? 1 : 0.5;
  const form = (owners, abroad, status, high, share) => {
    const [yearEnd, anyTime] = federal.form8938[abroad ? 'abroad' : 'us'][status];
    return answer(owners, 'form8938', [['yearEnd', yearEnd], [high, anyTime]], share);
  };
  // Someone who moves after the tax year is outside this edition.
  const arrivalOnly = (work) => {
    if (!mode) return MESSAGES.start;
    return mode === 'before' ? MESSAGES.edition : work();
  };
  const { citizen, arrival } = input.livedAbroad;
  return {
    fbar: { citizen: fbar('citizen'), arrival: arrivalOnly(() => fbar('arrival')) },
    form8938: {
      joint: arrivalOnly(() => form(['citizen', 'arrival', 'joint'], citizen || arrival, 'joint', 'highYear')),
      citizen: mode ? form(['citizen', 'joint'], citizen, 'other', 'highYear', half) : MESSAGES.start,
      arrival: arrivalOnly(() => form(['arrival', 'joint'], arrival, 'other', mode === 'move-year' ? 'highSince' : 'highYear', half)),
    },
  };
}

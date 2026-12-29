// The couples used by the model tests and again by the workbook tests.
const ROWS = ['wages', 'selfEmployment', 'interest', 'dividends', 'gains', 'fundGains', 'pensions', 'other'];
const blank = () => Object.fromEntries(ROWS.map((r) => [r, { ukBefore: 0, ukAfter: 0, taxBefore: 0, taxAfter: 0, us: 0 }]));

/* Moved 1 July 2026 at 0.8 pounds to the dollar. The citizen earned $90,000 in
   the US. The new arrival earned £32,000 in the UK first, with £4,800 UK tax,
   then $20,000 in the US. */
function couple({ empty = false, ukTax = 4800, people, ...over } = {}) {
  const citizen = { rows: blank(), withheldFederal: 0, withheldState: 0 };
  const arrival = { rows: blank(), withheldFederal: 0, withheldState: 0 };
  if (!empty) {
    citizen.rows.wages.us = 90000;
    arrival.rows.wages.ukBefore = 32000;
    arrival.rows.wages.taxBefore = ukTax;
    arrival.rows.wages.us = 20000;
  }
  const input = {
    residenceDate: '2026-07-01', state: 'MA', children: 0, rate: 0.8, yearEndRate: 0.8,
    marriedAtYearEnd: true, earlierJointChoice: false, earlierUsVisits: false, twoStates: false, usIncomeBefore: false, usWorkUkPay: false,
    livedAbroad: { citizen: false, arrival: false },
    head: { residentAllYear: true, qualifyingPerson: true, halfCosts: true, spouseApartSixMonths: true },
    people: { citizen, arrival }, accounts: [], ...over,
  };
  // The planner asks this once there is a child. No SSN is the plainest answer.
  if (input.children && !('childrenWithSsn' in over)) input.childrenWithSsn = 0;
  if (people) people(input.people);
  return input;
}

const account = (owner, type, amount, over = {}) => ({ owner, type, currency: 'GBP', highYear: amount, highSince: amount, yearEnd: amount, ...over });
const joint = (amount, type = 'bank') => account('joint', type, amount);
const withAccounts = (accounts, over = {}) => couple({ accounts, ...over });

module.exports = { ROWS, couple, account, joint, withAccounts };

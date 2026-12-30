// Turns the stored figures into the words a page shows.
const SIGN = { USD: '$', GBP: '£' };

export function money(amount, currency) {
  if (!SIGN[currency]) throw new Error(`Unknown currency ${currency}`);
  if (typeof amount !== 'number' || !Number.isFinite(amount)) throw new Error(`Not an amount: ${amount}`);
  const digits = Number.isInteger(amount) ? 0 : 2;
  return SIGN[currency] + amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// facts is data/facts.json. A fee with "sum" is the total of the fees it names.
export function feeValues(facts) {
  return new Map(Object.entries(facts).map(([name, fee]) => {
    if (!fee.sum) return [name, { text: money(fee.amount, fee.currency), label: fee.label }];
    const parts = fee.sum.map((part) => {
      if (!facts[part]) throw new Error(`${name} adds up ${part}, which is not in the facts file`);
      return facts[part];
    });
    if (new Set(parts.map((p) => p.currency)).size !== 1) throw new Error(`${name} adds up different currencies`);
    return [name, { text: money(parts.reduce((n, p) => n + p.amount, 0), parts[0].currency), label: fee.label }];
  }));
}

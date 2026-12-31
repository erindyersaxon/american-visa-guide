// Turns the stored figures into the words a page shows.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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

const inUTC = (iso, options) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
export const longDate = (iso) => inUTC(iso, { day: 'numeric', month: 'long', year: 'numeric' });
const STAGES = [['Case creation', 'nvc.creation'], ['Document review', 'nvc.review'], ['Public Inquiry Form reply', 'nvc.inquiry']];

// csv is data/official-stats/nvc_timeframes.csv, NVC's weekly dates. The
// newest reading is the one the pages show.
export function nvcValues(csv) {
  const rows = csv.trim().split(/\r?\n/).slice(1).map((line) => line.split(','));
  const asOf = rows.map((r) => r[1]).sort().at(-1);
  const out = new Map([['nvc.asof', { text: longDate(asOf), datetime: asOf }]]);
  for (const [stage, name] of STAGES) {
    const row = rows.find((r) => r[0] === stage && r[1] === asOf);
    if (!row) throw new Error(`The NVC record has no "${stage}" row for ${asOf}`);
    const on = row[2], days = Number(row[3]);
    // The as-of date beside it gives the year, unless the two years differ.
    const text = on.slice(0, 4) === asOf.slice(0, 4) ? inUTC(on, { day: 'numeric', month: 'long' }) : longDate(on);
    out.set(`${name}.date`, { text, datetime: on });
    out.set(`${name}.days`, { text: `${days} ${days === 1 ? 'day' : 'days'}` });
    if (name !== 'nvc.review') continue;
    out.set('nvc.review.short', { text: inUTC(on, { day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep'), datetime: on });
    out.set('nvc.review.wait', { text: `${/^(8|11$|18$)/.test(days) ? 'an' : 'a'} ${days}-day` });
    out.set('nvc.review.weeks', { text: String(Math.round(days / 7)) });
  }
  return out;
}

// Every stored figure, for the site in root
export function siteValues(root) {
  const read = (f) => readFileSync(join(root, f), 'utf8');
  return new Map([...feeValues(JSON.parse(read('data/facts.json'))), ...nvcValues(read('data/official-stats/nvc_timeframes.csv'))]);
}

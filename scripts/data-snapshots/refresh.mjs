#!/usr/bin/env node
/*
  Refresh the dated chart snapshots on the member and official /data pages.

  Each page holds <script type="application/json" id="av-snapshot"> with
  {"as_of": "YYYY-MM-DD", "data": {...}}. js/av-charts.js draws from it
  instead of calling /api/dashboard, so the charts and the prose around them
  stay in step until someone refreshes both on purpose.

  This script rewrites only the snapshot. It keeps the ids the page asks for
  (every data-source attribute, plus any listed in the snapshot tag's
  data-av-keep attribute) and sets as_of to the day /api/dashboard generated
  its payload. Read the page's prose after a refresh: sentences that quote a
  figure in words may need the new number.

  Usage:
    node scripts/data-snapshots/refresh.mjs                     # fetch the live API
    node scripts/data-snapshots/refresh.mjs --from payload.json --methods methods.json # use saved payloads
    node scripts/data-snapshots/refresh.mjs --check             # report, write nothing

  Margins, the track record and the letter curve come from
  /api/data?methods=1. The refresh stops if the two responses differ in date
  or medians, so a page does not mix two sets of figures.

  /data/tracker-vs-uscis is not listed: its snapshot comes from the figures
  in that page's own text, not from the API.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { groupType } from '../../api/_lib/phases.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
export const PAGES = [
  // Member pages
  'data/wait-times.html', 'data/interview-letters.html', 'data/interviews.html',
  // Official pages: test/av-charts.test.js checks each snapshot against the page's own tables.
  'data/uk-born.html', 'data/family-visas.html', 'data/i130-us.html',
  // Member page whose tables are written out in full: test/av-charts.test.js checks them too.
  'data/escalations.html',
];
const API = 'https://www.americanvisaguide.com/api/dashboard';
const METHODS_API = 'https://www.americanvisaguide.com/api/data?methods=1';
const TAG = /(<script type="application\/json" id="av-snapshot"([^>]*)>)([\s\S]*?)(<\/script>)/;

export function idsFor(html) {
  const ids = new Set();
  for (const m of html.matchAll(/data-source="([^"]+)"/g)) m[1].split(/\s+/).forEach((id) => id && ids.add(id));
  const tag = html.match(TAG);
  const keep = tag && tag[2].match(/data-av-keep="([^"]+)"/);
  if (keep) keep[1].split(/\s+/).forEach((id) => id && ids.add(id));
  return [...ids].sort();
}

// /api/data?methods=1 as the rows the pages draw. Days are whole, rounded
// outwards. The curve's low and high take in both chance and the members we
// can't account for, and it leaves out groups under 30 members.
const CURVE_MIN = 30;
const QUARTERS = ['January to March', 'April to June', 'July to September', 'October to December'];
const pct = (v) => Math.round(v * 100);
export function methodRows({ phases, methods }) {
  return {
    step_margins: phases.map((p) => {
      const m = methods.margins[p.key];
      const hide = p.suppressed || m.low == null; // under 10 members, or under 5 groups
      return { label: p.label.replace(' → ', ' to '), median: p.suppressed ? null : p.median, low: hide ? null : Math.floor(m.low), high: hide ? null : Math.ceil(m.high),
        groups: m.groups, group_type: groupType(p.key), approximate: m.approximate };
    }),
    letter_backtest: methods.backtest ? [methods.backtest] : [],
    letter_curve: methods.curve.filter((q) => q.members >= CURVE_MIN).flatMap((q) => q.points.map((p) => ({
      quarter: `${QUARTERS[q.quarter.slice(5) - 1]} ${q.quarter.slice(0, 4)}`, members: q.members, letters: q.letters, day: p.day, share: pct(p.share),
      low: pct(Math.min(p.band_low, p.margin_low ?? 1)), high: pct(Math.max(p.band_high, p.margin_high ?? 0)), quote: !p.do_not_quote,
    }))),
  };
}

export function withMethods(payload, api) {
  if (!api.methods || api.methods.backtest === undefined) throw new Error('/api/data?methods=1 has no backtest yet: deploy the current version first');
  const list = (rows, unit) => rows.map((p) => `${p.label.replace(' → ', ' to ')}: ${p['median' + unit]}, ${p['p25' + unit]} to ${p['p75' + unit]} (${p.n})`).join('; ');
  const a = list(payload.data.phases, '_days'), b = list(api.phases, '');
  const day = String(payload.generated_at).slice(0, 10);
  if (a !== b || day !== api.methods.as_of) throw new Error(`the two APIs differ, so nothing was written. Run it again.\n${day} ${a}\n${api.methods.as_of} ${b}`);
  return { ...payload, data: { ...payload.data, ...methodRows(api) } };
}

export function snapshotFor(html, payload) {
  const asOf = String(payload.generated_at || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) throw new Error('payload has no generated_at date');
  const data = {};
  for (const id of idsFor(html)) {
    if (!(id in payload.data)) throw new Error(`payload has no "${id}"`);
    data[id] = payload.data[id];
  }
  return { as_of: asOf, data };
}

export function writeSnapshot(html, snap) {
  if (!TAG.test(html)) throw new Error('page has no av-snapshot tag');
  // "</" inside JSON would close the script element early.
  const json = JSON.stringify(snap).replace(/<\//g, '<\\/');
  return html.replace(TAG, (_, open, _a, _b, close) => open + json + close);
}

export async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return r.json();
}

// Every page, built before any is written, so a failure changes nothing.
export const buildAll = (payload) => PAGES.map((rel) => {
  const file = path.join(ROOT, rel), html = fs.readFileSync(file, 'utf8'), snap = snapshotFor(html, payload);
  return { rel, file, snap, html: writeSnapshot(html, snap) };
});

async function main() {
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const load = async (file, url) => (file ? JSON.parse(fs.readFileSync(file, 'utf8')) : getJson(url));
  const from = option('--from'), methodsFrom = option('--methods');
  if (!from !== !methodsFrom) throw new Error('give --from and --methods together');
  const check = args.includes('--check');
  const payload = withMethods(await load(from, API), await load(methodsFrom, METHODS_API));
  for (const { rel, file, snap, html } of buildAll(payload)) {
    console.log(`${rel}: as_of ${snap.as_of}, ${Object.keys(snap.data).join(', ')}`);
    if (!check) fs.writeFileSync(file, html);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

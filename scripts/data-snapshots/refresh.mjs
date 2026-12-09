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
    node scripts/data-snapshots/refresh.mjs --from payload.json # use a saved payload
    node scripts/data-snapshots/refresh.mjs --check             # report, write nothing

  /data/tracker-vs-uscis is not listed: its snapshot comes from the figures
  in that page's own text, not from the API.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const TAG = /(<script type="application\/json" id="av-snapshot"([^>]*)>)([\s\S]*?)(<\/script>)/;

export function idsFor(html) {
  const ids = new Set();
  for (const m of html.matchAll(/data-source="([^"]+)"/g)) m[1].split(/\s+/).forEach((id) => id && ids.add(id));
  const tag = html.match(TAG);
  const keep = tag && tag[2].match(/data-av-keep="([^"]+)"/);
  if (keep) keep[1].split(/\s+/).forEach((id) => id && ids.add(id));
  return [...ids].sort();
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

async function main() {
  const args = process.argv.slice(2);
  const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : null;
  const check = args.includes('--check');
  const payload = from ? JSON.parse(fs.readFileSync(from, 'utf8')) : await (await fetch(API)).json();
  for (const rel of PAGES) {
    const file = path.join(ROOT, rel);
    const html = fs.readFileSync(file, 'utf8');
    const snap = snapshotFor(html, payload);
    console.log(`${rel}: as_of ${snap.as_of}, ${Object.keys(snap.data).join(', ')}`);
    if (!check) fs.writeFileSync(file, writeSnapshot(html, snap));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

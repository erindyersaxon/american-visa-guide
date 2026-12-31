#!/usr/bin/env node
/*
  Refresh the dated chart snapshots on the member and official /data pages.

  Each page holds <script type="application/json" id="av-snapshot"> with
  {"as_of": "YYYY-MM-DD", "data": {...}}. js/av-charts.js draws from it
  instead of calling /api/dashboard, so the charts and the prose around them
  stay in step until someone refreshes both on purpose.

  This script rewrites the snapshot and the figures in data-draw="cell"
  elements, so readers without JavaScript see them too. It keeps the ids the page asks for
  (every data-source attribute, plus any listed in the snapshot tag's
  data-av-keep attribute) and sets as_of to the day /api/dashboard generated
  its payload. Read the page's prose after a refresh: sentences that quote a
  figure in words may need the new number.

  Usage:
    node scripts/data-snapshots/refresh.mjs                     # fetch the live API
    node scripts/data-snapshots/refresh.mjs --from payload.json --methods methods.json # use saved payloads
    node scripts/data-snapshots/refresh.mjs --check             # report, write nothing
    node scripts/data-snapshots/refresh.mjs --fill              # write figures from the snapshots the pages hold

  Margins and the track record come from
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
export const API = 'https://www.americanvisaguide.com/api/dashboard';
export const METHODS_API = 'https://www.americanvisaguide.com/api/data?methods=1';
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
// outwards.
export function methodRows({ phases, methods }) {
  return {
    step_margins: phases.map((p) => {
      const m = methods.margins[p.key];
      const hide = p.suppressed || m.low == null; // under 10 members, or under 5 groups
      return { label: p.label.replace(' → ', ' to '), median: p.suppressed ? null : p.median, low: hide ? null : Math.floor(m.low), high: hide ? null : Math.ceil(m.high),
        groups: m.groups, group_type: groupType(p.key), approximate: m.approximate };
    }),
    letter_backtest: methods.backtest ? [methods.backtest] : [],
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
    // An API from before the field was added would leave the chart empty.
    if (id === 'il_drops' && data[id].some((d) => d.median_wait === undefined)) throw new Error('il_drops has no median_wait yet: deploy the current version first');
  }
  return { as_of: asOf, data };
}

export function writeSnapshot(html, snap) {
  if (!TAG.test(html)) throw new Error('page has no av-snapshot tag');
  // "</" inside JSON would close the script element early.
  const json = JSON.stringify(snap).replace(/<\//g, '<\\/');
  return html.replace(TAG, (_, open, _a, _b, close) => open + json + close);
}

// The text js/av-charts.js writes into a data-draw="cell" element, worked
// out here so the page holds it before any script runs. attrs are the
// element's data- attributes without the prefix (source, field, row, where,
// agg, fmt, unavailable). Keep this in step with dash.draw('cell').
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const thousands = new Intl.NumberFormat('en-US', { maximumFractionDigits: 12 });
export function cellText(data, attrs) {
  const missing = attrs.unavailable || '–';
  if (!(attrs.source in data)) return missing;
  const d = data[attrs.source];
  let v;
  if (!attrs.field) v = d;
  else {
    let rows = Array.isArray(d) ? d : [d];
    if (attrs.where) {
      const i = attrs.where.indexOf('='), k = decodeURIComponent(attrs.where.slice(0, i)), val = decodeURIComponent(attrs.where.slice(i + 1));
      rows = rows.filter((r) => String(r[k]) === val);
    } else if (attrs.row) rows = [rows.at(+attrs.row)];
    v = attrs.agg === 'sum' ? rows.reduce((s, r) => s + (+r[attrs.field] || 0), 0) : rows[0] ? rows[0][attrs.field] : null;
  }
  if (v == null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return missing;
  const n = +v, f = attrs.fmt;
  if (f === 'int') return thousands.format(n);
  if (f === 'pct') return n + '%';
  if (f === 'abspct') return Math.abs(n) + '%';
  if (f === 'signedpct') return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';
  if (f === 'days') return n + ' days';
  if (f === 'day') {
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : missing;
  }
  return String(v);
}

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The sentence dash.draw('end-margin') writes. Keep the two in step.
export function endMarginText(data) {
  const m = data.end_to_end && data.end_to_end[0];
  if (!m) return 'Margin unavailable.';
  return m.margin_low == null ? 'Too few members for a margin.'
    : `Margin: ${m.margin_low} to ${m.margin_high} days${m.margin_approximate ? ', approximate because few IL drops are behind it' : ''}.`;
}

// The rows dash.draw('dq-quarters') writes. Keep the two in step.
export const DQ_QUARTER_HEADS = ['DQ quarter', 'Members', 'Letters so far', 'No letter logged', 'Middle wait'];
export function dqQuarterCells(rows) {
  return rows.map((q) => [`FY${String(q.fiscal_year).slice(2)} Q${q.fiscal_quarter} (${q.quarter})`, String(q.members), String(q.letters), String(q.no_letter),
    !q.complete ? 'Not finished yet' : q.median_days == null ? 'Too few letters' : `${q.median_days} days (${q.p25_days} to ${q.p75_days})`]);
}
// The table AV.table builds, as HTML.
function quarterTable(data) {
  const rows = data.dq_quarters || [];
  if (!rows.length) return 'No quarter has enough members yet.';
  const h = DQ_QUARTER_HEADS;
  return '<table class="table table--striped stack-table stack-table--pairs"><caption class="sr-only">Wait from DQ to interview letter by federal fiscal quarter of DQ</caption>'
    + `<thead><tr>${h.map((x) => `<th scope="col">${escape(x)}</th>`).join('')}</tr></thead><tbody>`
    + dqQuarterCells(rows).map((r) => `<tr><th scope="row">${escape(r[0])}</th>${r.slice(1).map((c, i) => `<td data-label="${escape(h[i + 1])}">${escape(c)}</td>`).join('')}</tr>`).join('')
    + '</tbody></table>';
}

// The sentence dash.draw('nvc-pace') writes: the members' median total with
// NVC's own figures swapped in on its two rows (case creation for step 1,
// document review for step 4). Keep in step with AV.nvcPace.
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function nvcPaceText(data, attrs, asOf) {
  const m = data.end_to_end && data.end_to_end[0], phases = data.phases;
  const c = +attrs['nvc-creation'], r = +attrs['nvc-review'];
  if (!m || !Array.isArray(phases) || !attrs['nvc-asof'] || !Number.isFinite(c) || !Number.isFinite(r)) return '';
  // The earliest DQ month with no IL drop logged, counted to the snapshot date (AV.oldestWaiting).
  const aw = (data.awaiting_il || []).slice().sort((a, b) => a.dq_month.localeCompare(b.dq_month))[0];
  const waited = aw && asOf ? Math.round((Date.parse(asOf + 'T00:00:00Z') - Date.parse(aw.oldest_dq + 'T00:00:00Z')) / 864e5) : null;
  let total = +m.median_days;
  for (const [step, v] of [[1, c], [4, r], ...(waited != null ? [[5, waited]] : [])]) {
    const p = phases.find((d) => +d.step === step);
    if (p && p.median_days != null) total += Math.max(0, v - +p.median_days);
  }
  // Just the figure: the footnote under the chart says how it is built (AV nvc-pace).
  return `${waited != null ? 'at least' : 'about'} ${total} days`;
}

// The sentence dash.draw('il-front') writes: when the last regular drop went
// out, the latest DQ date it reached, and how long the earliest members DQ'd
// after it have waited with no letter logged (AV.oldestWaiting).
// Keep DEC_DROP in step with js/av-charts.js.
const DEC_DROP = '2026-12-07';
export function ilFrontText(data, asOf) {
  const k = (data.key_stats || []).find((r) => r.metric === 'latest_dq_with_il');
  const last = data.il_since && data.il_since[0] && data.il_since[0].last_drop;
  if (!k || !k.value || !last || !asOf) return '';
  const day = (v) => cellText({ x: String(v).slice(0, 10) }, { source: 'x', fmt: 'day' });
  const aw = (data.awaiting_il || []).slice().sort((a, b) => a.dq_month.localeCompare(b.dq_month))[0];
  const waited = aw ? Math.round((Date.parse(asOf + 'T00:00:00Z') - Date.parse(aw.oldest_dq + 'T00:00:00Z')) / 864e5) : null;
  return `As of ${day(asOf)}, the last interview letter (IL) drop in these charts was on ${day(last)}, for cases DQ\u2019d up to ${day(k.value)}.`
    + (last < DEC_DROP ? ` London sent another drop on ${day(DEC_DROP)}, but no regular-queue member has logged it.` : '')
    + (aw ? ` Members DQ\u2019d in ${MONTH_NAMES[+aw.oldest_dq.slice(5, 7) - 1]} ${aw.oldest_dq.slice(0, 4)} have waited up to ${waited} days with no letter logged.` : '');
}

// Write each cell's figure, and each end-margin sentence, into the page,
// and drop the loading shimmer.
export function fillCells(html, snap) {
  html = html.replace(/<([a-z]+)(\s[^>]*data-draw="(cell|end-margin|nvc-pace|il-front)"[^>]*)>([^<]*)<\/\1>/g, (all, tag, attrs, draw) => {
    const a = {};
    for (const m of attrs.matchAll(/\sdata-([a-z-]+)="([^"]*)"/g)) a[m[1]] = unescape(m[2]);
    const open = attrs.replace(/\sclass="([^"]*)"/, (c, list) => {
      const kept = list.split(/\s+/).filter((x) => x && x !== 'dash-skeleton').join(' ');
      return kept ? ` class="${kept}"` : '';
    });
    const text = draw === 'end-margin' ? endMarginText(snap.data) : draw === 'nvc-pace' ? nvcPaceText(snap.data, a, snap.as_of) : draw === 'il-front' ? ilFrontText(snap.data, snap.as_of) : cellText(snap.data, a);
    return `<${tag}${open}>${escape(text)}</${tag}>`;
  });
  html = html.replace(/<div([^>]*data-draw="dq-quarters"[^>]*)>[\s\S]*?<\/div><!-- \/dq-quarters -->/, (all, attrs) =>
    `<div${attrs.replace(/ dash-skeleton/, '')}>${quarterTable(snap.data)}</div><!-- /dq-quarters -->`);
  return html;
}

export async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return r.json();
}

// Every page, built before any is written, so a failure changes nothing.
export const buildAll = (payload) => PAGES.map((rel) => {
  const file = path.join(ROOT, rel), html = fs.readFileSync(file, 'utf8'), snap = snapshotFor(html, payload);
  return { rel, file, snap, html: fillCells(writeSnapshot(html, snap), snap) };
});

// --fill: write each page's figures from the snapshot it already holds,
// fetching nothing, so no figure changes.
export const fillAll = () => PAGES.map((rel) => {
  const file = path.join(ROOT, rel), html = fs.readFileSync(file, 'utf8'), tag = html.match(TAG);
  if (!tag) throw new Error(`${rel}: page has no av-snapshot tag`);
  const snap = JSON.parse(tag[3]);
  return { rel, file, snap, html: fillCells(html, snap) };
});

// The dashboard draws live data but counts days to the snapshot date, so its
// totals match the saved pages (AV.countTo in js/av-charts.js).
export const DASHBOARD = 'data/dashboard.html';
export function stampCountDate(html, asOf) {
  const [y, m, d] = asOf.split('-').map(Number);
  const out = html.replace(/(<main\b[^>]*\sdata-count-to=")[^"]*"/, `$1${asOf}"`)
    .replace(/<time data-count-date datetime="[^"]*">[^<]*<\/time>/g, `<time data-count-date datetime="${asOf}">${d} ${MONTH_NAMES[m - 1]} ${y}</time>`);
  if (!out.includes(`data-count-to="${asOf}"`)) throw new Error('the dashboard has no data-count-to on <main>');
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const load = async (file, url) => (file ? JSON.parse(fs.readFileSync(file, 'utf8')) : getJson(url));
  const from = option('--from'), methodsFrom = option('--methods');
  if (!from !== !methodsFrom) throw new Error('give --from and --methods together');
  const check = args.includes('--check');
  if (args.includes('--fill')) {
    for (const { rel, file, html } of fillAll()) {
      const before = fs.readFileSync(file, 'utf8');
      console.log(`${rel}: ${before === html ? 'already filled' : 'filled'}`);
      if (!check && before !== html) fs.writeFileSync(file, html);
    }
    return;
  }
  const payload = withMethods(await load(from, API), await load(methodsFrom, METHODS_API));
  for (const { rel, file, snap, html } of buildAll(payload)) {
    console.log(`${rel}: as_of ${snap.as_of}, ${Object.keys(snap.data).join(', ')}`);
    if (!check) fs.writeFileSync(file, html);
  }
  const file = path.join(ROOT, DASHBOARD), asOf = String(payload.generated_at).slice(0, 10);
  const stamped = stampCountDate(fs.readFileSync(file, 'utf8'), asOf);
  console.log(`${DASHBOARD}: counts days to ${asOf}`);
  if (!check) fs.writeFileSync(file, stamped);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

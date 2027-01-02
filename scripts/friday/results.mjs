#!/usr/bin/env node
// Checks Claude's page results before they reach Erin, and writes the decisions
// for the Friday email. See "Page checks" in docs/friday-email.md.
//
//   npm run friday:results -- <folder>   the folder friday:sources wrote
//
// It looks up every quote, on the page and in the saved source. If it refuses a
// result, read the source again and fix the result, never this script.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localToday } from '../facts/fill.mjs';
import { personalDetail } from '../news/personal.mjs';
import { REVIEW_EVERY, addDays, saveName } from './pages.mjs';
import { MARK, pageText } from './sources.mjs';

const SITE = 'https://www.americanvisaguide.com';
const SAVES = 5; // a week, at most
const SHORTEST = 12; // letters in a quote from a source, so "$675" alone proves nothing
const UNREAD = new Set(['blocked', 'gone']);

const ADDRESS = / ?\[https?:\/\/[^\]\s]*\]/g; // as pageText writes them
// Evens out spaces, quotes and dashes. `flat` keeps the addresses; `even` drops them.
export const flat = (s) => s.replace(/\[page \d+\]/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/\|/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').trim().toLowerCase();
export const even = (s) => flat(s.replace(ADDRESS, ''));
const has = (text, quote) => even(text).includes(even(quote));

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, eighteen: 18, twenty: 20, thirty: 30, sixty: 60, ninety: 90 };
const digits = (s) => even(s).replace(/(\d),(?=\d{3})/g, '$1').replace(/\b[a-z]+\b/g, (w) => NUMBERS[w] ?? w);
const N = '(?<![\\d.])(\\d+(?:\\.\\d+)?)';
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:uary|ruary|ch|il|e|y|ust|t|tember|ober|ember)?\\b';
// Each pattern turns a figure into one spelling, such as "30 day" or "$675"
const FIGURES = [
  [/([$£]) ?(\d+(?:\.\d+)?)(?: (thousand|million|billion)\b)?/g, (m) => `${m[1]}${+m[2]}${m[3] ?? ''}`],
  [new RegExp(`${N} dollars\\b`, 'g'), (m) => `$${+m[1]}`],
  [new RegExp(`${N} ?(?:%|per ?cent\\b)`, 'g'), (m) => `${+m[1]}%`],
  [new RegExp(`${N}\\)?[- ](?:(calendar|business|working)[- ])?(hour|day|week|month|year)s?\\b`, 'g'), (m) => `${+m[1]} ${m[2] && m[2] !== 'calendar' ? 'business ' : ''}${m[3]}`],
  [/\b(\d\d\/\d\d\/)(?:20)?(\d\d)\b/g, (m) => m[1] + m[2]],
  [new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MONTH}`, 'g'), (m) => `${+m[1]} ${m[2]}`],
  [new RegExp(`\\b${MONTH}\\.? (\\d{1,2})(?!\\d)`, 'g'), (m) => `${+m[2]} ${m[1]}`],
];
const figures = (s) => FIGURES.flatMap(([rx, spell]) => [...digits(s).matchAll(rx)].map(spell));

// The amounts, time limits and dates in the page's words that the source's
// words do not hold, with the same unit. Legal citations are left out.
export function figuresMissing(page, says) {
  const said = new Set(figures(says));
  return [...new Set(page.match(MARK) ?? [])].filter((mark) => !figures(mark).every((f) => said.has(f)));
}

const marksIn = (s) => new Set(even(s).match(MARK) ?? []);

// read: page(href), source(url, manifest) and site(href) give the saved text.
export function checkResult(result, manifest, read, today) {
  const { href, claims = [], changes = [], notClaims = [], skipped = [] } = result;
  const page = manifest.pages.find((p) => p.href === href);
  if (!page) return [`${href}: not one of this week's pages`];
  const problems = [];
  const bad = (why) => problems.push(`${href}: ${why}`);
  if (result.sha !== page.sha) bad('this result is for a different copy of the page');
  if (!claims.length && !notClaims.length) bad('nothing was compared');

  const onPage = (quote) => { if (!quote?.trim() || !has(read.page(href), quote)) bad(`these words are not on the page: "${quote}"`); };
  const inSource = ({ source, says, where }) => {
    if (source?.startsWith('/')) {
      if (source === href) return bad('a page cannot be the source for itself');
      const other = read.site(source);
      if (!other) return bad(`no such page: ${source}`);
      if (other.date < addDays(today, -REVIEW_EVERY)) return bad(`${source} was last reviewed more than ${REVIEW_EVERY} days ago, so it cannot back a claim`);
    } else if (!manifest.sources[source]) return bad(`not a source that was collected: ${source}`);
    if (!says || even(says).length < SHORTEST) return bad(`the quote from the source is too short: "${says}"`);
    if (!source.startsWith('/') && manifest.sources[source].state !== 'read') {
      if (!where) bad(`say where in ${source} the words are, such as "page 3" or "ECF 169"`);
    } else if (!has(source.startsWith('/') ? read.site(source).text : read.source(source, manifest), says)) bad(`these words are not in the source: "${says}" (${source})`);
  };

  for (const c of claims) {
    onPage(c.page);
    if (c.source === null) continue; // no source found: the date stays
    if (UNREAD.has(manifest.sources[c.source]?.state)) continue; // the page is listed as not checked
    inSource(c);
    const missing = c.agrees === true && !c.note?.trim() ? figuresMissing(c.page ?? '', claims.filter((o) => o.agrees === true && even(o.page ?? '') === even(c.page ?? '')).map((o) => o.says).join(' ; ')) : [];
    if (missing.length) bad(`${missing.join(', ')} is on the page but not in the quote: "${c.says}". Quote the words that hold it, or explain in "note"`);
    if (c.agrees !== true && !changes.some((x) => has(x.old ?? '', c.page) || has(c.page, x.old ?? ''))) bad(`no change is proposed for a claim that does not agree: "${c.page}"`);
  }
  for (const x of changes) {
    onPage(x.old);
    if (/\[https?:/.test(x.old ?? '') && !flat(read.page(href)).includes(flat(x.old))) bad(`this link is not on the page as written: "${x.old}"`);
    if (flat(x.old ?? '') === flat(x.new ?? '')) bad(`this change alters nothing: "${x.old}"`);
    if (!x.new?.trim() || !x.why?.trim()) bad(`a change needs its new wording and a reason: "${x.old}"`);
    if (!['correction', 'update'].includes(x.kind)) bad(`a change's kind is "correction" or "update", not "${x.kind}"`);
    if (UNREAD.has(manifest.sources[x.source]?.state)) bad(`the source for a change was not read: ${x.source}`);
    else inSource(x);
  }
  for (const n of notClaims) {
    onPage(n.page);
    if (!n.why?.trim()) bad(`give the reason this is not a claim: "${n.page}"`);
  }
  // All of this is shown to Erin, and the email refuses it.
  for (const words of [...changes.flatMap((x) => [x.old, x.new, x.why]), ...claims.flatMap((c) => (c.note || c.source === null ? [c.page, c.note] : [])), ...skipped.map((s) => s.why), ...(claims.length ? [] : notClaims.flatMap((n) => [n.page, n.why]))]) {
    const found = personalDetail(words ?? '');
    if (found) bad(`${found} can't go in the email. Quote a shorter part without it`);
  }
  const cited = new Set([...claims.map((c) => c.source), ...skipped.filter((s) => s.why?.trim()).map((s) => s.source)]);
  for (const url of page.links) if (UNREAD.has(manifest.sources[url]?.state) && !cited.has(url)) bad(`${url} was not read. Cite it for the claim it backs, or put it in "skipped" with the reason no claim needs it`);
  const quotes = [...claims.map((c) => c.page), ...notClaims.map((n) => n.page), ...changes.map((x) => x.old)].filter(Boolean);
  for (const { text, marks } of page.answer) {
    for (const mark of marks) if (!quotes.some((q) => marksIn(q).has(even(mark)) && (has(text, q) || has(q, text)))) bad(`"${mark}" is not answered: "${text}"`);
  }
  return problems;
}

// Takes whole pages, the ones missing fewest sources first.
export function toSave(waiting, sources = {}) {
  const left = waiting.filter((w) => w.waiting.length), chosen = [];
  while (left.length && chosen.length < SAVES) {
    const missing = (w) => w.waiting.filter((u) => !chosen.includes(u));
    left.sort((a, b) => missing(a).length - missing(b).length);
    const next = missing(left.shift());
    if (chosen.length && chosen.length + next.length > SAVES) break;
    chosen.push(...next.slice(0, SAVES));
  }
  return chosen.map((url) => ({ url, saveAs: sources[url]?.saveAs ?? saveName(url), pages: waiting.filter((w) => w.waiting.includes(url)).map((w) => w.href) }));
}

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// The email takes the name only as a link.
const linked = (s) => s.replace(/Track My Visa \[https?:\/\/(?:www\.)?trackmyvisa\.com[^\]\s]*\]/g, 'Track My Visa').replace(/(?<!\[)Track My Visa/g, '[Track My Visa](https://trackmyvisa.com)');

// What the script can't judge, so that Erin can
function shown(r, manifest) {
  const unsearched = r.claims.filter((c) => c.where && manifest.sources[c.source] && manifest.sources[c.source].state !== 'read').length;
  return [
    ...(unsearched ? [`${count(unsearched, 'quote')} came from files the script could not search`] : []),
    ...r.claims.filter((c) => c.note?.trim()).map((c) => `"${c.page}": ${c.note}`),
    ...(r.skipped ?? []).map((s) => `Not read: ${s.source} (${s.why})`),
    ...(r.claims.length ? [] : r.notClaims.map((n) => `"${n.page}": ${n.why}`)),
  ].map((l) => `\n  ${linked(l)}`).join('');
}

export function summarize(results, manifest) {
  const twice = results.find((r, i) => results.findIndex((o) => o.href === r.href) !== i);
  if (twice) throw new Error(`${twice.href}: there are two results for this page. Keep one.`);
  const title = (href) => linked(manifest.pages.find((p) => p.href === href).title);
  const at = (href) => `${title(href)}: ${SITE}${href}`;
  const unread = (r) => [...new Set(r.claims.map((c) => c.source))].filter((u) => UNREAD.has(manifest.sources[u]?.state));
  const noSource = (r) => r.claims.filter((c) => c.source === null);
  const open = (r) => unread(r).length + noSource(r).length;
  const couldNotCheck = results.filter(open).map((r) => ({
    href: r.href,
    waiting: unread(r).filter((u) => manifest.sources[u].state === 'blocked'),
    why: [...new Set(unread(r).map((u) => `${new URL(u).hostname}: ${manifest.sources[u].why}`)), ...noSource(r).map((c) => linked(`No source found for "${c.page}"`))],
  }));
  const change = results.filter((r) => r.changes?.length).map((r) => ({ href: r.href, sha: r.sha, full: !open(r), changes: r.changes }));
  const matched = results.filter((r) => !r.changes?.length && !open(r));
  const save = toSave([...couldNotCheck, ...Object.entries(manifest.waiting ?? {}).filter(([href]) => !results.some((r) => r.href === href)).map(([href, w]) => ({ href, waiting: w.waiting }))], manifest.sources);

  const decisions = [];
  if (matched.length) {
    const compared = matched.filter((r) => r.claims.length), none = matched.filter((r) => !r.claims.length);
    const list = (rs) => rs.map((r) => `- ${at(r.href)}${r.claims.length ? `\n  ${count(r.claims.length, 'claim')} compared` : ''}${shown(r, manifest)}`).join('\n');
    decisions.push({
      title: [`Page checks: ${results.length} checked.`, compared.length && `${count(compared.length, 'matches its sources', 'match their sources')}.`, none.length && `${count(none.length, 'has', 'have')} nothing to compare.`].filter(Boolean).join(' '),
      text: [`A yes moves the "Last reviewed" date on ${matched.length === 1 ? 'this page' : 'these pages'}:`, compared.length && list(compared), none.length && `Nothing to compare with a source, only advice or examples:\n${list(none)}`].filter(Boolean).join('\n'),
    });
  }
  const all = change.flatMap((c) => c.changes.map((x) => ({ ...x, href: c.href, full: c.full })));
  const also = results.filter((r) => r.changes?.length && shown(r, manifest)).map((r) => `- ${title(r.href)}${shown(r, manifest)}`);
  if (all.length) {
    decisions.push({ title: `Page checks: ${count(all.length, 'change')} on ${count(change.length, 'page')}.`,
      text: `Answer by letter if you want only some.\n\n${all.map((x, i) => `${letter(i)}. ${at(x.href)} (${x.kind})\nNow: ${linked(x.old)}\nNew: ${linked(x.new)}\nWhy: ${linked(x.why)}\nSource: ${x.source.startsWith('/') ? SITE + x.source : x.source}${x.full ? '' : '\nThe review date stays, because another claim on this page could not be checked.'}`).join('\n\n')}${also.length ? `\n\nAlso on these pages:\n${also.join('\n')}` : ''}` });
  }
  if (save.length) {
    decisions.push({ title: `Save ${count(save.length, 'source')}, if you have time.`,
      text: `These sites refuse automated reading. Open each link, save it as a PDF under the name shown, and put it in data/private/sources in your AVG folder. If you skip this, the pages keep their old dates.\n\n${save.map((s) => `- ${s.url}\n  Save as ${s.saveAs}. ${count(s.pages.length, 'page needs it', 'pages need it')}.`).join('\n')}` });
  }
  return { matches: matched.map((r) => ({ href: r.href, sha: r.sha, claims: r.claims.length })), change, couldNotCheck, toSave: save, fees: [...new Set(results.filter((r) => !open(r)).flatMap((r) => r.fees ?? []))], decisions };
}
const letter = (i) => (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(97 + (i % 26));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) throw new Error('Usage: npm run friday:results -- <folder>');
  const root = resolve(fileURLToPath(import.meta.url), '../../..');
  const text = (f) => readFileSync(join(dir, f), 'utf8');
  const manifest = JSON.parse(text('manifest.json'));
  const read = {
    page: (href) => text(manifest.pages.find((p) => p.href === href).text),
    source: (url, m) => text(m.sources[url].file),
    site: (href) => {
      const file = [`public${href}.html`, `public${href}/index.html`].map((f) => join(root, f)).find(existsSync);
      if (!file) return null;
      const html = readFileSync(file, 'utf8');
      return { text: pageText(html), date: html.match(/Last reviewed <time datetime="([^"]+)"/)?.[1] ?? '' };
    },
  };
  const results = readdirSync(join(dir, 'results')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(text(join('results', f))));
  const problems = results.flatMap((r) => checkResult(r, manifest, read, localToday()));
  if (problems.length) {
    console.error(`${problems.length} problems. Nothing was written.\n${problems.map((p) => `- ${p}`).join('\n')}`);
    process.exit(1);
  }
  const order = manifest.pages.map((p) => p.href);
  const summary = summarize(results.sort((a, b) => order.indexOf(a.href) - order.indexOf(b.href)), manifest);
  writeFileSync(join(dir, 'summary.json'), JSON.stringify(summary, null, 2));
  const left = order.filter((h) => !results.some((r) => r.href === h));
  console.log(summary.decisions.map((d) => `${d.title}\n${d.text}`).join('\n\n'));
  if (left.length) console.log(`\nNot reached: ${left.join(', ')}`);
}

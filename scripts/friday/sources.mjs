#!/usr/bin/env node
// Saves the pages to check, and every source they cite, as text. Claude then
// compares them. See "Page checks" in docs/friday-email.md.
//
//   npm run friday:sources -- <gather.json> --out <folder> [--saved <folder>]
//   npm run friday:sources -- --add <address> --out <folder> [--saved <folder>]   one more source
//
// It says what it is and asks each site one thing at a time. A site that
// refuses it is listed as blocked. Never disguise it to get past that.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localToday } from '../facts/fill.mjs';
import { suspectRedirect } from '../links/summary.mjs';
import { REVIEW_EVERY, addDays, saveName, savedCopies } from './pages.mjs';

const AGENT = 'Mozilla/5.0 (compatible; source checker)';
const CONNECTOR = /(^|\.)courtlistener\.com$/; // Claude reads these with the CourtListener connector
const BLOCKED = /^\s*(just a moment|attention required|access denied|request access|are you a robot|pardon our interruption|you need to enable cookies)/i;

// Erin reads this page in a browser, and the site keeps each reading.
const RECORDED = { 'https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html': 'data/official-stats/nvc_timeframes.csv' };

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', euro: '€', sect: '§', middot: '·', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', frac12: '½', times: '×', rarr: '→', copy: '©', reg: '®' };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => (dec ? String.fromCodePoint(dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : NAMED[name] ?? all));

// What is left out leaves a gap, so the words on either side never join up.
const mainOf = (html) => (html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html)
  .replace(/<details class="page-history[\s\S]*?<\/details>/g, '\n').replace(/<p class="page-dates[\s\S]*?<\/p>/g, '\n');
const outside = (href) => (/^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?americanvisaguide\.com/.test(href) ? decode(href).split('#')[0] : null);

// Reads the page once, from start to end, and keeps only its words. Comments and
// code are passed over whole, even when they are never closed.
const PIECE = /<!--[\s\S]*?(?:-->|$)|<(script|style|noscript|svg|nav)\b[\s\S]*?(?:<\/\1\s*>|$)|<(?=[a-z/!?])\/?([a-z][\w-]*)?[^>]*>|[^<]+|</gi;
const BLOCK = /^(p|div|li|ul|ol|h[1-6]|tr|table|section|article|header|footer|details|summary|dl|dt|dd|br|main|body|blockquote)$/i;
function toText(html) {
  const words = [];
  for (const [piece, hidden, tag] of html.matchAll(PIECE)) {
    if (piece[0] !== '<' || piece === '<') words.push(piece.replace(/\s+/g, ' '));
    else if (piece.startsWith('<!--') || hidden) words.push(' ');
    else if (BLOCK.test(tag ?? '')) words.push('\n');
    else if (/^<\/t[dh]\b/i.test(piece)) words.push(' | ');
  }
  return decode(words.join('')).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

const LINK = / ?\[https?:\/\/[^\]\s]*\]/g; // as pageText writes them

// A page of this site, with each outside address after the words that link to it
export const pageText = (html) => textOf(mainOf(html));
function textOf(main) {
  return toText(main.replace(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, href, words) => {
    const url = outside(href);
    return url ? `${words} [${url.replaceAll('&', '&amp;')}]` : words;
  }));
}

export function linksOf(html) {
  return [...new Set([...mainOf(html).matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => outside(m[1])).filter(Boolean))];
}

// The sentences that hold an amount, a time limit, a deadline, a form edition or
// a legal citation. Each needs a claim, or a reason why it isn't one.
export const MARK = /[$£]\d(?:[\d,.]*\d)?(?: (?:thousand|million|billion)\b)?|\b\d+(?:\.\d+)?(?:%| percent\b)|\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|eighteen|twenty|thirty|sixty|ninety)[- ](?:(?:calendar|business|working)[- ])?(?:hour|day|week|month|year)s?\b|\b\d{2}\/\d{2}\/(?:20)?\d{2}\b|\b\d+ (?:C\.?F\.?R|U\.?S\.?C|FAM)\b|\bINA (?:§ ?)?\d+|\b\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)\b(?! 20\d\d)|\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b(?!,? 20\d\d)/gi;
const CITATION = /^(?:\d+ (?:C|U|F)|INA)/i;
export function mustAnswer(html, href) {
  let main = mainOf(html);
  // The Wednesday job checks the members' figures.
  if (href.startsWith('/data/')) main = main.replace(/<table[\s\S]*?<\/table>/g, '\n').replace(/<(\w+)\b[^>]*\sdata-stat=[^>]*>[^<]*<\/\1>/g, ' ');
  return textOf(main).split('\n').flatMap((l) => l.split(/(?<=[.!?]) (?=[A-Z])/))
    .map((text) => ({ text, marks: [...new Set(text.replace(LINK, '').match(MARK) ?? [])].filter((m) => !(/^Sources?:/.test(text) && CITATION.test(m))) })).filter((s) => s.marks.length);
}

export function judge({ url, finalUrl, status, text }) {
  if (status === 404 || status === 410) return { state: 'gone', why: `HTTP ${status}` };
  if (status !== 200) return { state: 'blocked', why: `HTTP ${status}` };
  if (new URL(finalUrl).hostname === 'unblock.federalregister.gov' || BLOCKED.test(text)) return { state: 'blocked', why: 'The site refused the check' };
  const moved = suspectRedirect(url, finalUrl);
  if (moved) return { state: 'gone', why: moved };
  if (text.length < 200) return { state: 'blocked', why: 'The page shows no words without a browser' };
  return { state: 'read' };
}

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(30_000) });
  return { status: res.status, finalUrl: res.url, type: res.headers.get('content-type') ?? '', body: Buffer.from(await res.arrayBuffer()) };
}

// macOS can read a PDF's words. Elsewhere, or for a scan, this gives null.
function macText(file) {
  const script = `ObjC.import('PDFKit'); function run(a) { const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(a[0])); const out = []; for (let i = 0; i < d.pageCount; i++) out.push('[page ' + (i + 1) + ']\\n' + ObjC.unwrap(d.pageAtIndex(i).string)); return out.join('\\n'); }`;
  try {
    return execFileSync('osascript', ['-l', 'JavaScript', '-e', script, resolve(file)], { encoding: 'utf8', maxBuffer: 2 ** 27, timeout: 60_000, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

async function readSource(url, { root, out, today, saved, savedDir, get, pdfText }) {
  // The PDF's words, saved as text, or the PDF itself to open with the Read tool
  const fromPdf = (path, otherwise) => {
    const text = pdfText(path);
    if (!text || text.replace(/\[page \d+\]|\s/g, '').length < 200) return otherwise;
    const file = join('sources', saveAs.replace(/pdf$/, 'txt'));
    writeFileSync(join(out, file), text);
    return { state: 'read', file, pdf: otherwise.file };
  };
  const saveAs = saveName(url);
  if (RECORDED[url]) {
    const from = join(root, RECORDED[url]), file = join('sources', saveAs.replace(/pdf$/, 'csv'));
    const asOf = readFileSync(from, 'utf8').trim().split(/\r?\n/).at(-1).split(',')[1];
    if (asOf >= addDays(today, -REVIEW_EVERY)) { cpSync(from, join(out, file)); return { state: 'read', file, why: `Erin's reading, as of ${asOf}` }; }
  }
  if (CONNECTOR.test(new URL(url).hostname)) return { state: 'connector', why: 'Read it with the CourtListener connector' };
  let found;
  for (let tries = 0; tries < 2 && !found; tries += 1) {
    try {
      const { type, body, ...res } = await get(url);
      const pdf = res.status === 200 && /application\/pdf/.test(type);
      const text = pdf ? '' : toText(body.toString('utf8'));
      const verdict = pdf ? { state: 'pdf' } : judge({ url, text, ...res });
      if (!['read', 'pdf'].includes(verdict.state)) { found = verdict; break; }
      const file = join('sources', pdf ? saveAs : saveAs.replace(/pdf$/, 'txt'));
      writeFileSync(join(out, file), pdf ? body : text);
      found = pdf ? fromPdf(join(out, file), { ...verdict, file }) : { ...verdict, file };
    } catch (e) {
      if (tries) found = { state: 'blocked', why: e.name === 'TimeoutError' ? 'Timed out' : e.cause?.code ?? e.message };
    }
  }
  if (found.state !== 'blocked') return found;
  const copy = join(savedDir, saveAs);
  return saved.includes(saveAs) ? fromPdf(copy, { state: 'saved', file: copy }) : { ...found, saveAs };
}

export async function collect({ root, out, pages, today = localToday(), waiting = {}, saved = [], savedDir = '', get = download, pdfText = macText, wait = 2000 }) {
  for (const d of ['pages', 'sources', 'results']) mkdirSync(join(out, d), { recursive: true });
  const read = pages.map(({ href, file, title, date }) => {
    const html = readFileSync(join(root, file), 'utf8');
    const text = join('pages', `${href === '/' ? 'home' : href.slice(1).replaceAll('/', '--')}.txt`);
    writeFileSync(join(out, text), pageText(html));
    return { href, title, date, file, sha: createHash('sha256').update(html).digest('hex'), text, links: linksOf(html), answer: mustAnswer(html, href) };
  });
  // One queue for each site, so no site gets two requests at once
  const urls = [...new Set(read.flatMap((p) => p.links))];
  const sites = Map.groupBy(urls, (u) => new URL(u).hostname);
  const found = new Map();
  await Promise.all([...sites.values()].map(async (queue) => {
    for (const [i, url] of queue.entries()) {
      if (i) await new Promise((done) => setTimeout(done, wait));
      found.set(url, await readSource(url, { root, out, today, saved, savedDir, get, pdfText }));
    }
  }));
  const manifest = {
    pages: read,
    sources: Object.fromEntries(urls.map((u) => [u, found.get(u)])),
    // Pages from earlier weeks that still need a saved copy
    waiting: Object.fromEntries(Object.entries(waiting).map(([href, w]) => [href, { ...w, waiting: w.waiting.filter((u) => !saved.includes(saveName(u))) }])),
  };
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}

// Reads one more source into a folder that collect wrote.
export async function addSource(url, { root, out, savedDir = '', today = localToday(), get = download, pdfText = macText }) {
  const file = join(out, 'manifest.json'), manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.sources[url] = await readSource(url, { root, out, today, saved: savedCopies(savedDir, today), savedDir, get, pdfText });
  writeFileSync(file, JSON.stringify(manifest, null, 2));
  return manifest.sources[url];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const out = option('--out'), savedDir = option('--saved') ?? '';
  const root = resolve(fileURLToPath(import.meta.url), '../../..'), add = option('--add');
  if (!out || (!add && args[0].startsWith('--'))) throw new Error('Usage: npm run friday:sources -- <gather.json> --out <folder> [--saved <folder>]');
  if (add) {
    console.log(await addSource(add, { root, out, savedDir }));
  } else {
    const { sources } = await collect({ root, out, savedDir, saved: savedCopies(savedDir, localToday()), waiting: JSON.parse(readFileSync(join(root, 'data/page-checks.json'), 'utf8')), pages: JSON.parse(readFileSync(args[0], 'utf8')).pages.check });
    const counts = Object.entries(Object.groupBy(Object.values(sources), (x) => x.state)).map(([state, all]) => `${state} ${all.length}`);
    console.log(`${Object.keys(sources).length} sources: ${counts.join(', ')}`);
  }
}

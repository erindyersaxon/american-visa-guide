// /guide/i130/before-you-file: decisions to make before the I-130 goes in.
// Added 11 December 2026. Spec: docs/superpowers/specs/2026-12-11-before-you-file-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const page = read('guide/i130/before-you-file.html');

const sectionIds = (html) => [...html.matchAll(/<section class="child-sec" id="([^"]+)"/g)].map((m) => m[1]);
const section = (id) => {
  const m = page.match(new RegExp(`<section class="child-sec" id="${id}">([\\s\\S]*?)</section>`));
  assert.ok(m, `#${id} exists`);
  return m[1];
};
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const bodyRows = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)]
  .flatMap((t) => [...t[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)])
  .map((r) => [...r[1].matchAll(/<t[dh]\b[^>]*>/g)].map((c) => c[0]));
const notes = (html) => (html.match(/<section class="page-notes"[\s\S]*?<\/section>/) || [''])[0];
const externalLinks = (html) => [...html.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]);

test('sections appear in the agreed order', () => {
  assert.deepEqual(sectionIds(page), ['wait', 'immigration-history', 'police-certificates', 'visitor-visa',
    'where-to-finish', 'petitioner-taxes', 'two-year-marriage', 'other-checks']);
});

test('the wait figure matches /data/how-long and is labelled an estimate', () => {
  const fig = (h) => (text(h).match(/about (\d+) to (\d+) months from filing the I-130/) || [])[0];
  assert.ok(fig(page), 'figure present');
  assert.equal(fig(page), fig(read('data/how-long.html')));
  assert.match(text(section('wait')), /estimate/i);
  assert.doesNotMatch(text(section('wait')), /member-reported/i);
});

test('the visa section says ESTA depends on nationality', () => {
  assert.match(text(section('visitor-visa')), /nationality/i);
});

test('the member 214(b) claim did not move', () => {
  assert.doesNotMatch(page, /In members' experience, most applicants/);
});

test('table cells carry data-label for phones', () => {
  const rows = bodyRows(page);
  assert.ok(rows.length >= 3, 'police certificate table has rows');
  for (const row of rows) for (const cell of row.slice(1)) assert.match(cell, /data-label="/);
});

test('every footnote reference has a note, and notes cite primary sources', () => {
  const refs = [...page.matchAll(/id="fnref-(\d+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 8, 'page is footnoted');
  for (const n of refs) assert.ok(page.includes(`id="fn-${n}"`), `fn-${n}`);
  const ALLOWED = /^https:\/\/([a-z0-9-]+\.)*(state\.gov|uscis\.gov|usembassy\.gov|uscode\.house\.gov|ecfr\.gov|govinfo\.gov|federalregister\.gov|acro\.police\.uk|gov\.uk|irs\.gov|cbp\.gov|trackmyvisa\.com)\//;
  for (const href of externalLinks(notes(page))) assert.match(href, ALLOWED, href);
});

test('while-you-wait keeps the anchor and points to the new page', () => {
  const w = read('guide/i130/while-you-wait.html');
  assert.match(w, /id="visiting-while-pending"/);
  assert.match(w, /href="\/guide\/i130\/before-you-file#visitor-visa"/);
  assert.doesNotMatch(w, /Already in the US on a student or work visa/);
  assert.doesNotMatch(w, /In members' experience, most applicants/);
});

test('nvc/documents agrees: order other-country certificates before filing', () => {
  const d = read('guide/nvc/documents.html');
  assert.doesNotMatch(d, /near the end of the I-130 wait or early at NVC/);
  assert.match(d, /href="\/guide\/i130\/before-you-file#police-certificates"/);
});

test('the Stage 1 Action list links each pre-filing task to the new page', () => {
  const s = read('guide/i130.html');
  const list = s.match(/<section class="article-actions-section"[\s\S]*?<\/section>/)[0];
  for (const id of ['police-certificates', 'visitor-visa', 'petitioner-taxes'])
    assert.match(list, new RegExp(`href="/guide/i130/before-you-file#${id}"`), id);
  assert.match(read('guide.html'), /href="\/guide\/i130\/before-you-file"/);
});

// Final review fixes, 11 December 2026
test('meeting in person applies only to online or proxy marriages', () => {
  const s = text(section('other-checks'));
  assert.doesNotMatch(s, /meet in person after the ceremony\./);
  assert.match(s, /married online or by proxy/);
  assert.match(section('other-checks'), /href="\/guide\/i130\/evidence#proxy-marriage"/);
});
test('the wait figure says who it applies to', () => {
  const s = text(section('wait'));
  assert.match(s, /spouse of a US citizen/);
  assert.match(s, /Visa Bulletin/);
});
test('the two-year section says most couples pass two years before entry', () => {
  const s = section('two-year-marriage');
  assert.match(s, /href="\/data\/how-long"/);
  assert.match(text(s), /second anniversary passes before you enter/);
});
test('the ESTA list starts with Visa Waiver Program nationality', () => {
  const s = section('visitor-visa');
  const first = s.match(/<ul>\s*<li>([\s\S]*?)<\/li>/)[1];
  assert.match(first, /Visa Waiver Program country/);
  assert.match(s, /href="https:\/\/travel\.state\.gov\/content\/travel\/en\/us-visas\/tourism-visit\/visa-waiver-program\.html"/);
});
test('waiting.html points visa readers to the new page without the dropped member claim', () => {
  const w = read('guide/waiting.html');
  assert.doesNotMatch(w, /members report most applications are refused/);
  assert.match(w, /href="\/guide\/i130\/before-you-file#visitor-visa"/);
});
test('New Zealand is not described as a postal form ordered before filing', () => {
  assert.doesNotMatch(section('police-certificates'), /postal form/);
  assert.match(text(section('police-certificates')), /case number/);
});
test('the misrepresentation callout names a material fact', () => {
  assert.match(text(section('immigration-history')), /material fact/);
});
test('the stepchild line is limited to US citizen petitioners', () => {
  assert.match(text(section('other-checks')), /US citizen petitioner/);
});

test('readers with a record keep ACRO under 6 months old at the interview', () => {
  assert.match(text(section('police-certificates')), /6 months old/);
});
test('filing in London needs exceptional circumstances', () => {
  assert.match(text(section('other-checks')), /online or on paper, or at the US Embassy in London if you qualify \(this needs exceptional circumstances\)/);
});

// Police certificate residence rule: follow 22 CFR 42.65(c)(1), decided by Erin 11 December 2026.
test('the police section follows the regulation and notes the UK page', () => {
  const s = section('police-certificates');
  assert.match(s, /href="https:\/\/www\.ecfr\.gov\/current\/title-22\/section-42\.65"/);
  assert.match(text(s), /6 months/);
  assert.match(text(s), /reason to believe/);
  assert.doesNotMatch(text(s), /lived for 6 months or more, aged 16/);
});
test('the visa section cites the State Department visas page', () => {
  assert.match(page, /href="https:\/\/www\.state\.gov\/visas"/);
});

// Correction, 11 December 2026: "No Trace" means no record (ACRO, Embassies and High Commissions).
test('No Trace is described as no record, not as needing a court record', () => {
  const s = text(section('police-certificates'));
  assert.doesNotMatch(s, /"No Trace" or "No Live Trace"/);
  assert.match(s, /"No Trace" means you have no convictions, cautions, final warnings or reprimands/);
  assert.match(s, /"No Live Trace"/);
  assert.match(s, /"Further Information Stepped Down"/);
  assert.match(section('police-certificates'), /href="https:\/\/www\.acro\.police\.uk\/s\/acro-services\/police-certificates\/embassiesandhighcomissions"/);
});

test('the member-reported court line gives a full as-of date', () => {
  assert.match(text(section('police-certificates')), /member-reported, 1 case, as of 11 December 2026/);
});

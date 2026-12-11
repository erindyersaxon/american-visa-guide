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

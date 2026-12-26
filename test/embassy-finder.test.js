// The embassy finder on /guide/other-embassies: its data, then its rules.
// Design: docs/superpowers/specs/2026-12-26-embassy-finder-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../public/js/embassy-data.js');

test('the lists are whole', () => {
  assert.equal(Object.keys(D.places).length, 233);
  assert.equal(Object.keys(D.posts).length, 114);
  assert.equal(new Set(D.ban).size, 39);
  assert.equal(D.ban.length, 39);
});

test('every place leads to an embassy with a city, country and page', () => {
  for (const [place, codes] of Object.entries(D.places)) {
    assert.ok(codes.length, place);
    for (const c of codes) for (const k of ['city', 'country', 'page']) assert.ok(D.posts[c]?.[k], `${place} ${c} ${k}`);
  }
  assert.equal(D.posts.LIB.country, 'Gabon');
});

test('every other list uses names and codes that exist', () => {
  for (const n of [...D.ban, ...Object.keys(D.notes), ...Object.keys(D.alsoKnownAs)]) assert.ok(D.places[n], n);
  for (const c of Object.keys(D.notices)) assert.ok(D.posts[c], c);
});

test('five embassies carry a notice, each linked to an official site, with no promise', () => {
  assert.deepEqual(Object.keys(D.notices).sort(), ['ABD', 'BGH', 'KIN', 'MST', 'RID']);
  for (const { text, url, link } of Object.values(D.notices)) {
    assert.match(new URL(url).hostname, /(^|\.)(usembassy|state)\.gov$/);
    assert.match(text, /\b20\d\d\b/, 'gives a date');
    assert.ok(link);
    assert.doesNotMatch(text, /back to normal|has reopened/i);
  }
});

test('no full instruction address is stored', () => {
  assert.doesNotMatch(JSON.stringify(D), /Supplements_by_Post/);
});

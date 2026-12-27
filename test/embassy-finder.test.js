// The embassy finder on /guide/other-embassies: its data, then its rules.
// Design: docs/superpowers/specs/2026-12-26-embassy-finder-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../public/js/embassy-data.js');
const { answer, isFresh } = require('../public/js/embassy-finder.js');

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

const codes = (l, n) => { const a = answer(D, l, n); return [a.live?.codes, a.nat?.codes ?? null]; };

test('residence first, then nationality', () => {
  assert.deepEqual(codes('Zambia', 'Ukraine'), [['JHN'], ['KEV']]);
  assert.deepEqual(codes('Ghana', ''), [['ACC'], null]);
  assert.deepEqual(codes('Ghana', 'Ghana'), [['ACC'], null]);
  assert.equal(answer(D, 'Norway', 'Finland').same, true);
  assert.equal(answer(D, '', 'Ghana').live, null);
});

test('several embassies, and the unlisted', () => {
  assert.deepEqual(codes('India', '')[0], ['BMB', 'NWD']);
  assert.deepEqual(codes('Iran', '')[0], ['ANK', 'YRV']);
  assert.equal(answer(D, '?', 'Brazil').live.kind, 'unlisted');
});

test('Palestinian territories', () => {
  assert.deepEqual(codes('Palestinian territories', '')[0], ['JRS']);
  assert.equal(answer(D, 'Israel', 'Palestinian territories').nat.kind, 'ask-nvc');
  assert.equal(answer(D, 'Israel', 'Palestinian territories').same, false);
});

test('exactly 39 nationalities get the firm warning', () => {
  const hit = Object.keys(D.places).filter((n) => answer(D, 'United Kingdom', n).flag?.kind === 'nationality');
  assert.deepEqual(hit.sort(), [...D.ban].sort());
});

test('the other flags', () => {
  const kind = (l, n) => answer(D, l, n).flag?.kind ?? null;
  assert.equal(kind('Nigeria', ''), 'residence');
  assert.equal(kind('Nigeria', 'Ghana'), 'other-nationality');
  assert.equal(kind('Jordan', 'Palestinian territories'), 'documents');
  assert.equal(kind('Palestinian territories', 'Syria'), 'nationality');
  assert.equal(kind('Ghana', 'France'), null);
});

test('an embassy with a notice can come up through nationality', () =>
  assert.deepEqual(codes('Belgium', 'Republic of the Congo')[1], ['KIN']));

test('hides after 60 days, or when any date is missing', () => {
  const D60 = { ...D, checked: { list: '2026-12-26', ban: '2026-12-26', notices: '2026-12-26' } };
  const on = (d) => isFresh(D60, new Date(d));
  assert.equal(on('2027-02-24T12:00:00Z'), true);
  assert.equal(on('2027-02-25T00:00:01Z'), false);
  assert.equal(isFresh({ ...D60, checked: { ...D60.checked, ban: '2026-10-01' } }, new Date('2026-12-27')), false);
  assert.equal(isFresh({ ...D60, checked: { ...D60.checked, ban: 'soon' } }, new Date('2026-12-27')), false);
  assert.equal(isFresh({ ...D60, checked: undefined }, new Date('2026-12-27')), false);
  assert.equal(isFresh({ ...D60, checked: { list: '2026-12-26' } }, new Date('2026-12-27')), false);
});

// A year typed wrong would keep the finder showing long after its last check.
test('no check date is in the future', () => {
  for (const [name, date] of Object.entries(D.checked)) assert.ok(Date.parse(date) <= Date.now() + 864e5, `${name}: ${date}`);
});

// Style guide, section 4. The site-wide copy test can't see text a script
// writes, and a table has no columns to point at once it stacks on a phone.
test('the page and the finder never point at a place on the screen', () => {
  const read = (f) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', f), 'utf8');
  const script = read('js/embassy-finder.js').replace(/^\s*(?:\/\/|\/?\*).*$/gm, '');
  for (const text of [script, read('guide/other-embassies.html').replace(/<[^>]+>/g, ' ')]) {
    assert.doesNotMatch(text, /\b(?:above|below|(?:first|middle|last|left|right) column)\b/i);
  }
});

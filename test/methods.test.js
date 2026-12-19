// The statistical rules: one list, used by the methodology page and the Zenodo README.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const methods = () => import(path.join(ROOT, 'scripts/fair/methods.mjs'));
const META = require('../scripts/fair/metadata.json');

test('there are 12 rules in order, and 8 are live', async () => {
  const { RULES, liveRules } = await methods();
  assert.deepEqual(RULES.map(r => r.id), ['evidence', 'members-only', 'median', 'margin', 'missing', 'curve',
    'small-samples', 'percent-margin', 'long-gaps', 'changes-in-waits', 'backtest', 'versions']);
  assert.deepEqual(RULES.filter(r => !r.live).map(r => r.id), ['margin', 'curve', 'percent-margin', 'backtest']);
  assert.equal(liveRules().length, 8);
});

test('every rule has plain and technical wording, and the plain wording has no jargon', async () => {
  const { RULES } = await methods();
  for (const r of RULES) {
    for (const text of [r.plain, r.technical]) {
      assert.ok(text.length > 20, r.id);
      assert.doesNotMatch(text, /\u2014/, r.id);
    }
    assert.doesNotMatch(r.plain, /confidence interval|Kaplan|censored|bootstrap|quartile/i, r.id);
  }
});

test('no live rule mentions a margin, because none is published yet', async () => {
  const { liveRules } = await methods();
  for (const r of liveRules()) assert.doesNotMatch(r.plain + r.technical, /margin/i, r.id);
});

test('the long gaps rule lists every step that has a limit, with its days', async () => {
  const { RULES } = await methods();
  const { PHASES } = await import(path.join(ROOT, 'api/_lib/phases.js'));
  const text = RULES.find(r => r.id === 'long-gaps').technical;
  const capped = PHASES.filter(p => p.cap);
  assert.equal(capped.length, 6);
  for (const p of capped) assert.ok(text.includes(`${p.label} (${p.cap} days)`), p.key);
});

test('the import note gives the counts and dates in metadata.json', async () => {
  const { importNote } = await methods();
  assert.equal(importNote(META), '148 of our 279 London records, as of 19 December 2026, come from the Google form and spreadsheet we used before moving to our current form in May 2026. Erin cleaned them by hand. 144 were loaded together on 13 May 2026. Each has a load date, not the date of the last update, so some may be outdated.');
});

test('no rule claims more than the site and data support', async () => {
  const { RULES } = await methods();
  const rule = (id) => RULES.find(r => r.id === id);
  // 3 of the 17 gaps over a limit (19 December 2026) look like a wrong year.
  assert.doesNotMatch(rule('long-gaps').plain, /most are/);
  // Site pages mark figures under 10. Only the download flags under 30.
  assert.match(rule('small-samples').plain, /download[^.]*fewer than 30/);
  // Only the interview letter wait shows missing members on the site.
  assert.match(rule('missing').plain, /interview letter wait/);
  // One chart on the site marks the mean.
  assert.doesNotMatch(rule('median').technical, /No means for waits\./);
});

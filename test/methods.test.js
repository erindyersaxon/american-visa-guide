// The statistical rules: one list, used by the methodology page and the Zenodo README.
// Spec: docs/superpowers/specs/2026-12-19-statistical-methodology-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const methods = () => import(path.join(ROOT, 'scripts/fair/methods.mjs'));
const META = require('../scripts/fair/metadata.json');

test('12 rules in order: 8 live on the site, 11 in the dataset', async () => {
  const { RULES, liveRules } = await methods();
  assert.deepEqual(RULES.map(r => r.id), ['evidence', 'members-only', 'median', 'margin', 'missing', 'curve',
    'small-samples', 'percent-margin', 'long-gaps', 'changes-in-waits', 'backtest', 'versions']);
  const planned = (where) => RULES.filter(r => !liveRules(where).includes(r)).map(r => r.id);
  assert.deepEqual(planned('site'), ['margin', 'curve', 'percent-margin', 'backtest']);
  assert.deepEqual(planned('dataset'), ['backtest']);
  assert.throws(() => liveRules(), /site or dataset/);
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

test('no rule on the site mentions a margin, because the site shows none yet', async () => {
  const { liveRules } = await methods();
  for (const r of liveRules('site')) assert.doesNotMatch(r.plain + r.technical, /margin/i, r.id);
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

test('METHODS.md states every dataset rule, the calculations, the weaknesses and the references', async () => {
  const { RULES, liveRules, importNote, METHODS_VERSION } = await methods();
  const { methodsDoc } = await import(path.join(ROOT, 'scripts/fair/methods-doc.mjs'));
  const { PHASES } = await import(path.join(ROOT, 'api/_lib/phases.js'));
  const doc = methodsDoc(META, { version: 'test', exportedAt: '2026-12-19T00:00:00Z', runs: 5000, seed: 20261219 });
  for (const r of liveRules('dataset')) assert.ok(doc.includes(r.technical) && doc.includes(r.plain), r.id);
  assert.ok(!doc.includes(RULES.find(r => r.id === 'backtest').technical));
  assert.ok(doc.includes(`Methods version ${METHODS_VERSION.dataset}`));
  assert.ok(doc.includes(importNote(META)));
  assert.match(doc, /5,000/);
  assert.match(doc, /20261219/);
  for (const name of ['Parker', 'Kaplan', 'Field', 'Cameron']) assert.match(doc, new RegExp(name));
  for (const h of ['Who is in the data', 'Letter batches', 'Margins', 'The letter wait curve', 'What we have checked', 'Known weaknesses', 'References'])
    assert.ok(doc.includes(`\n## ${h}\n`), h);
  for (const p of PHASES) assert.ok(doc.includes(`  - ${p.label}\n`), p.key);
  assert.doesNotMatch(doc, /\u2014|undefined|NaN/);
});

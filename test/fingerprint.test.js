// Fingerprint matching (scripts/fingerprint/lib.mjs): finds the site's own
// statistics and canary phrases in someone else's text, and ignores chance numbers.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const lib = () => import(path.join(__dirname, '..', 'scripts/fingerprint/lib.mjs'));

const TABLES = {
  'phases.csv': [
    { phase: 'dq_to_il', label: 'DQ → interview letter', n: '74', median_days: '85', p25_days: '69', p75_days: '96' },
    { phase: 'fees_to_docs', label: 'Fees paid → documents submitted', n: '43', median_days: '8', p25_days: '5', p75_days: '20' },
  ],
  'intervals.csv': [
    { interval: 'dq_to_il', n: '74', median_days: '85', p25_days: '69', p75_days: '96', p90_days: '101' },
  ],
  'interview_letter_drops.csv': [
    { drop_date: '2026-07-14', gap_days: '15', dq_from: '2026-04-03', dq_to: '2026-04-14', dq_span_days: '12', letters_reported: '5', interviews_from: '2026-09-02', interviews_to: '2026-09-16', interviews_reported: '5' },
  ],
};
const source = async (name = 'Zenodo 2026-12-02', published = '2026-12-02') =>
  ({ name, published, signatures: (await lib()).signaturesFrom(TABLES) });

test('a copied median, IQR and case count is found, once, with its source', async () => {
  const { matchStats } = await lib();
  const text = 'London families wait a median of 85 days for the letter (most between 69 and 96 days; 74 cases).';
  const hits = matchStats(text, [await source(), await source('Live', '2026-12-04')]);
  assert.equal(hits.length, 1, 'phases and intervals hold the same figure');
  assert.deepEqual(hits[0].matched.sort(), ['69', '74', '85', '96']);
  assert.equal(hits[0].sources[0].published, '2026-12-02');
  assert.equal(hits[0].strength, 'strong');
});

test('the same numbers spread far apart, or fewer than three of them, do not match', async () => {
  const { matchStats, WINDOW } = await lib();
  const far = `median 85 days, from 69 ${"filler ".repeat(WINDOW)} up to 96 days in 74 cases`;
  assert.equal(matchStats(far, [await source()]).length, 0);
  assert.equal(matchStats('It took 85 days, about 96 days for some.', [await source()]).length, 0);
});

test('small numbers never count, so common figures cannot add up to a match', async () => {
  const { signaturesFrom } = await lib();
  const sigs = signaturesFrom(TABLES);
  assert.ok(!sigs.some(s => s.id === 'phases:fees_to_docs'), 'only 20 and 43 are 10 or more');
  assert.ok(sigs.every(s => s.values.every(v => /-/.test(v) || Number(v) >= 10)));
});

test('batch dates match in day-month-year, US and range forms, flagged as weak', async () => {
  const { matchStats, tokensOf } = await lib();
  const vals = (t) => tokensOf(t).map(x => x.value);
  assert.ok(vals('on 14 July 2026').includes('2026-07-14'));
  assert.ok(vals('on July 14th, 2026').includes('2026-07-14'));
  assert.ok(vals('qualified 3 to 14 April 2026').includes('2026-04-03'));
  assert.ok(vals('3 April - 14 May 2026').includes('2026-04-03'));
  const hits = matchStats('A batch came on 14 July 2026 for DQ 3 to 14 April 2026.', [await source()]);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].strength, 'weak');
});

test('canary phrases match whatever the case, spacing or quote style', async () => {
  const { matchPhrases, htmlToText } = await lib();
  const phrases = ["The embassy's letters tend to land midweek", { text: 'a quiet month is not a slow month', page: '/data' }];
  const html = '<p>THE EMBASSY’S   letters tend to land <b>midweek</b>. A quiet month is not a slow month!</p>';
  assert.equal(matchPhrases(htmlToText(html), phrases).length, 2);
  assert.equal(matchPhrases('a quiet month is not a slow monthly report', phrases).length, 0, 'whole words only');
});

test('the private canary list is gitignored', () => {
  const ignore = require('node:fs').readFileSync(path.join(__dirname, '..', '.gitignore'), 'utf8');
  assert.match(ignore, /^fingerprints\.private\.json$/m);
});

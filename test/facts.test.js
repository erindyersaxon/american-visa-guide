// Fees are typed once, in data/facts.json. `npm run facts` writes them into
// the data-fact marks in the pages. See docs/shared-facts.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const values = () => import('../scripts/facts/values.mjs');
const fill = () => import('../scripts/facts/fill.mjs');
const facts = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/facts.json'), 'utf8'));

test('amounts read the way the site writes them', async () => {
  const { money } = await values();
  assert.equal(money(325, 'USD'), '$325');
  assert.equal(money(1440, 'USD'), '$1,440');
  assert.equal(money(52.5, 'USD'), '$52.50');
  assert.equal(money(70, 'GBP'), '£70');
  assert.throws(() => money(70, 'EUR'), /EUR/);
  assert.throws(() => money('70', 'GBP'), /70/);
});

test('a total is worked out from its parts', async () => {
  const { feeValues } = await values();
  const v = feeValues({
    'fee.a': { label: 'A fee', amount: 325, currency: 'USD' },
    'fee.b': { label: 'B fee', amount: 1120, currency: 'USD' },
    'fee.total': { label: 'total', sum: ['fee.a', 'fee.b'] },
  });
  assert.deepEqual(v.get('fee.total'), { text: '$1,445', label: 'total' });
  assert.throws(() => feeValues({ 'fee.total': { label: 'total', sum: ['fee.x'] } }), /fee\.x/);
  assert.equal(feeValues(facts()).get('fee.london.total').text, '$680');
});

test('every stored fee has a label, an official link and a checked date', () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const [name, f] of Object.entries(facts())) {
    assert.ok(f.label, `${name} needs a label`);
    if (f.sum) continue;
    assert.match(f.source, /^https:\/\//, name);
    assert.match(f.checked, /^\d{4}-\d{2}-\d{2}$/, name);
    assert.ok(f.checked <= today, `${name} was checked in the future`);
  }
});

const A = new Map([['fee.a', { text: '$330', label: 'A fee' }], ['fee.p', { text: '£70', label: 'P fee' }]]);

test('only the marked figure changes', async () => {
  const { fillMarks } = await fill();
  const r = fillMarks('Pay <span data-fact="fee.a">$325</span> now, not $325.', A, 'x.html');
  assert.equal(r.source, 'Pay <span data-fact="fee.a">$330</span> now, not $325.');
  assert.deepEqual(r.changes, [{ name: 'fee.a', label: 'A fee', from: '$325', to: '$330' }]);
  assert.deepEqual(fillMarks(r.source, A, 'x.html').changes, []);
});

test('a figure used twice on a page is one change', async () => {
  const { fillMarks } = await fill();
  const one = '<span class="b" data-fact="fee.a">$325</span>';
  const r = fillMarks(one + one, A, 'x.html');
  assert.equal(r.changes.length, 1);
  assert.equal(r.source.match(/\$330/g).length, 2);
});

test('marks inside a script list keep their escaped quotes', async () => {
  const { fillMarks } = await fill();
  assert.equal(fillMarks('"<span data-fact=\\"fee.a\\">$325</span>"', A, 'x.js').source,
    '"<span data-fact=\\"fee.a\\">$330</span>"');
});

test('&pound; and £ are the same figure', async () => {
  const { fillMarks } = await fill();
  const s = '<span data-fact="fee.p">&pound;70</span>';
  assert.deepEqual(fillMarks(s, A, 'x.html'), { source: s, changes: [], review: [] });
});

test('a mark that cannot be filled stops with the page and the name', async () => {
  const { fillMarks } = await fill();
  assert.throws(() => fillMarks('<span data-fact="fee.b">$1</span>', A, 'x.html'), /x\.html.*fee\.b/);
  assert.throws(() => fillMarks('<i data-fact-review="fee.b">$1</i>', A, 'x.html'), /x\.html.*fee\.b/);
  // On a tag the filler does not read, or around another tag, a mark would be skipped without a word.
  assert.throws(() => fillMarks('<strong data-fact="fee.a">$1</strong>', A, 'x.html'), /x\.html.*fee\.a/);
  assert.throws(() => fillMarks('<span data-fact="fee.a"><b>$1</b></span>', A, 'x.html'), /x\.html.*fee\.a/);
});

test('a sentence left to Erin is listed and not edited', async () => {
  const { fillMarks } = await fill();
  const s = 'Pay <span data-fact-review="fee.a fee.p">$325–530</span>.';
  const r = fillMarks(s, A, 'x.html');
  assert.equal(r.source, s);
  assert.deepEqual(r.review, [{ names: ['fee.a', 'fee.p'], text: '$325–530' }]);
});

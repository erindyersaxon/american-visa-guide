const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const NAMES = ['nvc-timelines', 'i130-approvals', 'gc-ssn', 'first-entry'];
const load = () => import('../scripts/build-post-totals.mjs');
// The text of a page: what follows each tag.
const plain = (p) => read(p).split('<').map((s, i) => (i ? s.slice(s.indexOf('>') + 1) : s)).join('');
const parse = (csv) => {
  const [head, ...lines] = csv.trim().split('\n').map((l) => l.split(','));
  return lines.map((l) => Object.fromEntries(head.map((h, i) => [h, l[i]])));
};

test('no public data file holds one row per member', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter((f) => f.endsWith('.csv'))) {
    assert.ok(!read(`data/${f}`).split('\n')[0].split(',').includes('id'), `data/${f} has an id column`);
  }
  for (const n of NAMES) {
    assert.ok(!fs.existsSync(path.join(ROOT, `data/${n}-2026.csv`)), n);
    assert.doesNotMatch(read(`data/${n}-2026.md`), /`[NAGF]\d{3}`/, `${n}: the notes point at single rows`);
  }
  assert.match(read('.gitignore'), /^data\/private\/$/m);
});

test('the published totals withhold small counts and thin waits', () => {
  for (const n of NAMES) {
    const rows = parse(read(`data/${n}-2026-totals.csv`));
    assert.ok(rows.length > 5, n);
    for (const r of rows) {
      const at = `${n}: ${r.group} ${r.measure} ${r.answer}`;
      for (const k of ['count', 'n']) if (r[k]) assert.ok(+r[k] === 0 || +r[k] >= 5, `${at} ${k}=${r[k]}`);
      if (r.median || r.p25 || r.p75) assert.ok(+r.n >= 10, `${at} n=${r.n}`);
      if (r.withheld === 'true') assert.equal(r.count + r.median + r.p25 + r.p75, '', at);
    }
  }
});

test('a small answer is withheld with enough others that it cannot be worked out', async () => {
  const { countRows } = await load();
  const people = (v, k) => Array.from({ length: k }, () => ({ x: v }));
  const by = (rows) => Object.fromEntries(countRows(rows, 'all', 'x').map((r) => [r.answer, r.count]));
  assert.deepEqual(by([...people('a', 20), ...people('b', 9), ...people('c', 3)]), { a: 20, b: '', c: '' });
  assert.deepEqual(by([...people('a', 20), ...people('b', 5)]), { a: 20, b: 5 });
  assert.deepEqual(by([...people('a', 20), ...people('b', 2), ...people('c', 1), ...people('d', 8)]),
    { a: 20, d: '', b: '', c: '' }, 'two hidden answers that add up to 3 still give a small group away');
});

test('each count is published for one group, so groups cannot be subtracted to find a small one', () => {
  for (const n of NAMES) {
    const seen = {};
    for (const r of parse(read(`data/${n}-2026-totals.csv`)).filter((r) => r.answer)) (seen[r.measure] ||= new Set()).add(r.group);
    for (const [m, groups] of Object.entries(seen)) assert.equal(groups.size, 1, `${n}: ${m} in ${[...groups]}`);
  }
});

test('a wait needs 10 cases, and uses the percentiles the methodology describes', async () => {
  const { waitRow } = await load();
  const rows = Array.from({ length: 11 }, (_, i) => ({ d: String(i) }));
  assert.deepEqual(waitRow(rows, 'all', 'd'),
    { group: 'all', measure: 'd', answer: '', count: '', n: 11, median: 5, p25: 2.5, p75: 7.5, withheld: false });
  assert.equal(waitRow(rows.slice(0, 9), 'all', 'd').median, '');
  assert.equal(waitRow(rows.slice(0, 9), 'all', 'd').n, 9);
  assert.equal(waitRow(rows.slice(0, 4), 'all', 'd').n, '');
  assert.equal(waitRow([{ d: '' }, { d: '' }], 'all', 'd').n, 0, 'blank is not a wait of 0 days');
});

test('the totals agree with the case counts the pages give', () => {
  const total = (n) => Object.fromEntries(parse(read(`data/${n}-2026-totals.csv`)).filter((r) => r.group === 'all' && r.measure === 'cases').map((r) => ['n', +r.n]));
  assert.match(plain('public/guide/nvc.html'), new RegExp(`${total('nvc-timelines').n} timelines`));
  assert.match(plain('public/data/escalations.html'), new RegExp(`cover ${total('i130-approvals').n} I-130 approvals`));
  const wait = (n, m) => parse(read(`data/${n}-2026-totals.csv`)).find((r) => r.group === 'all' && r.measure === m);
  const demand = wait('i130-approvals', 'days_demand_letter_to_approval');
  assert.ok(plain('public/data/escalations.html').includes(`typical gap from demand letter to approval is now ${demand.median} days across ${demand.n} people`),
    `demand letter: ${demand.median} days, ${demand.n} people`);
  const ssn = wait('gc-ssn', 'days_entry_to_ssn');
  assert.ok(plain('public/data/interviews.html').includes(`a median of ${ssn.median} days after entry (${ssn.n} members)`), 'SSN');
  assert.match(plain('public/guide/us-entry.html'), new RegExp(`${total('first-entry').n} first entries`));
});

test('the escalation timing on the page and in the API matches the published totals', async () => {
  const { STATIC } = await import('../api/_lib/dashboard-static.js');
  const totals = parse(read('data/i130-approvals-2026-totals.csv'));
  const low = (s) => s.toLowerCase();
  for (const [step, measure] of [['Demand letter', 'demand_letter_sent_at'], ['Writ of mandamus', 'wom_filed_at']]) {
    const shown = STATIC.esc_wait.filter((r) => r.step === step);
    assert.equal(shown.length, 4, step);
    for (const r of shown) assert.equal(+r.approvals, +totals.find((t) => t.measure === measure && t.answer === low(r.waited)).count, `${step} ${r.waited}`);
  }
  const html = read('public/data/escalations.html');
  const row = (id, i) => [...html.slice(html.indexOf(`id="${id}"`)).split('</table>')[0].matchAll(/<tr><td>.*?<\/tr>/g)][i][0];
  const check = (id, i, group, measures, unit) => measures.forEach((m) => {
    const t = totals.find((x) => x.group === group && x.measure === m);
    if (t.withheld === 'true') return;
    assert.ok(row(id, i).includes(`${t.median} ${unit} (${t.n}`), `${id}: ${group} ${m} ${t.median} (${t.n})`);
  });
  ['spouse escalated before 18 months', 'spouse escalated at 18 months or later'].forEach((g, i) =>
    check('table-eighteen', i, g, ['days_demand_letter_to_approval', 'days_wom_to_approval'], 'days'));
  ['spouse filed before Mar 2025', 'spouse filed Mar-Apr 2025', 'spouse filed from May 2025'].forEach((g, i) =>
    check('table-filed', i, g, ['months_to_demand_letter', 'months_to_wom'], 'months'));
});

test('pages link to the totals, and the methodology page says so', () => {
  const pages = { 'public/guide/nvc.html': 'nvc-timelines', 'public/data/escalations.html': 'i130-approvals', 'public/data/interviews.html': 'gc-ssn', 'public/guide/us-entry.html': 'first-entry' };
  for (const [p, n] of Object.entries(pages)) {
    const html = read(p);
    assert.ok(html.includes(`href="/downloads/data/${n}-2026-totals.csv"`), p);
    assert.ok(!html.includes(`data/${n}-2026.csv"`), `${p} links the removed rows`);
    assert.doesNotMatch(html, /Download the anonymised data/, p);
  }
  assert.match(plain('public/data/methodology.html'), /I publish totals and statistics only, never names or individual timelines\. That includes the Discord posts I read and coded myself\./);
  assert.match(read('public/about/corrections.html'), /id="c-2026-12-19-row-files"/);
});

test('the site serves current copies of the totals and column notes', () => {
  const again = 'copy it from data/ or run scripts/build-post-totals.mjs';
  for (const n of NAMES) {
    assert.equal(read(`public/downloads/data/${n}-2026-totals.csv`), read(`data/${n}-2026-totals.csv`), `${n} totals: ${again}`);
    const notes = `public/downloads/data/${n}-2026-columns.txt`;
    if (fs.existsSync(path.join(ROOT, notes))) assert.equal(read(notes), read(`data/${n}-2026.md`), `${n} notes: ${again}`);
  }
  for (const [p, n] of [['data/escalations', 'i130-approvals'], ['data/interviews', 'gc-ssn'], ['guide/nvc', 'nvc-timelines']]) {
    assert.ok(read(`public/${p}.html`).includes(`href="/downloads/data/${n}-2026-columns.txt"`), p);
    assert.ok(fs.existsSync(path.join(ROOT, `public/downloads/data/${n}-2026-columns.txt`)), n);
  }
});

test('no public file links to the GitHub account', () => {
  const files = fs.readdirSync(path.join(ROOT, 'public'), { recursive: true }).filter((f) => /\.(html|js|css|json|txt|xml|csv|md|svg)$/.test(f));
  assert.ok(files.length > 50);
  for (const f of files) assert.doesNotMatch(read(`public/${f}`), /erindyersaxon/i, f);
});

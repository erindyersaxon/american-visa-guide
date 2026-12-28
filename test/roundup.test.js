// The 2026 roundup (/data/2026-review): one data file feeds the page and the
// share images, so the two can't show different figures. Where the site already
// holds an official figure, these tests compare the roundup with it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const csv = (p) => {
  const [head, ...rows] = read(p).trim().split(/\r?\n/).map((l) => l.split(','));
  return rows.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
};
const snapshot = (p) => JSON.parse(read(p).match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);

let data, CHARTS, chart, words;
test.before(async () => {
  data = JSON.parse(read('data/roundup-2026.json'));
  ({ CHARTS, chart, words } = await import('../scripts/roundup/charts.mjs'));
});

test('the approvals match the collected USCIS file', () => {
  const q = csv('data/official-stats/ir_quarterly.csv');
  const got = data.approvals.quarters.map((r) => [r.y2025, r.y2026]);
  const want = [2, 3, 4].map((n) => [`FY25Q${n}`, `FY26Q${n}`].map((k) => Number(q.find((r) => r.quarter === k).ir_approved)));
  assert.deepEqual(got, want);
});
test('the queue figures match the collected USCIS file', () => {
  const q = csv('data/official-stats/ir_quarterly.csv');
  for (const [key, id] of [['y2025', 'FY25Q4'], ['y2026', 'FY26Q4']]) {
    const r = q.find((x) => x.quarter === id);
    assert.deepEqual(data.approvals.queue[key], { received: +r.ir_received, decided: +r.ir_approved + +r.ir_denied, pending: +r.ir_pending });
  }
  const months = (x) => Math.round(x.pending / x.decided * 3);
  assert.deepEqual([months(data.approvals.queue.y2025), months(data.approvals.queue.y2026)], [10, 28]);
});
test('the visas match the State Department figures on /data/family-visas', () => {
  const rows = snapshot('public/data/family-visas.html').data.worldwide;
  const at = (m, k) => Number(rows.find((r) => r.month === m)[k]);
  assert.deepEqual(data.visas.pause, ['2025-02', '2026-02'].map((m) => at(m, 'pause_countries')));
  assert.deepEqual(data.visas.other, ['2025-02', '2026-02'].map((m) => at(m, 'other_countries')));
});
test('the green card figures match the totals file', () => {
  const rows = csv('data/gc-ssn-2026-totals.csv').filter((r) => r.measure === 'days_entry_to_card_received');
  for (const [key, group] of [['before', 'entered before Apr 2026'], ['since', 'entered from Apr 2026']]) {
    const r = rows.find((x) => x.group === group);
    assert.deepEqual(data.greencards[key], { days: Number(r.median), members: Number(r.n) });
  }
});
test('the pause counts add up, and the squares come to 100', () => {
  const p = data.pause;
  assert.equal(p.approved + p.refused_again, p.redecided);
  const html = chart('pause', data);
  assert.match(html, /About 36,775/);
  assert.equal((html.match(/class="rd-sq/g) || []).length, 100);
  assert.equal((html.match(/rd-sq--wait/g) || []).length, 83);
});
test('the London gap is counted from its dates', () => {
  assert.match(chart('london', data), /146 days/);
  assert.equal(data.london.drops.reduce((n, d) => n + d.letters, 0), 109);
});
test('every chart names its source and date, and only a share image carries the credit', () => {
  for (const name of CHARTS) {
    for (const k of ['title', 'caption', 'label', 'source', 'as_of', 'alt']) assert.ok(data[name][k], `${name}: ${k}`);
    assert.doesNotMatch(chart(name, data), /americanvisaguide\.com/, name);
    const shared = chart(name, data, { credit: true });
    assert.equal(shared.split('<p class="cr">Chart: americanvisaguide.com</p>').length, 2, name);
    assert.equal(shared.split('americanvisaguide.com').length, 2, `${name}: the address appears once, under the chart`);
  }
});
test('headlines take their figures from the data, so they change with it', () => {
  assert.match(words('approvals', data).title, /68% fewer/);
  assert.match(words('pause', data).title, /^83 of every 100/);
  assert.match(words('visas', data).title, /fell 98%/);
  assert.match(words('london', data).title, /146 days/);
  assert.match(words('greencards', data).title, /within 18 days/);
  const changed = structuredClone(data);
  changed.greencards.since.days = 21;
  assert.match(words('greencards', changed).title, /within 21 days/);
  for (const name of CHARTS) for (const v of Object.values(words(name, data))) assert.doesNotMatch(v, /[{}]|undefined|NaN/, name);
});
test('each chart describes itself to screen readers with its figures', () => {
  const label = (name) => chart(name, data).match(/role="img" aria-label="([^"]+)"/)[1];
  assert.match(label('approvals'), /232,609[\s\S]*74,626/);
  assert.match(label('visas'), /16,663[\s\S]*372/);
  assert.match(label('london'), /24 on 29 May/);
  assert.match(label('greencards'), /40 days[\s\S]*18 days/);
});

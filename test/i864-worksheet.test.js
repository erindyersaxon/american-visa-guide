const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const html = read('tools/worksheet-i864.html');

// The worksheet's maths is inline, so lift the two pure functions out of the page.
function load() {
  const pick = re => (html.match(re) || assert.fail(`missing ${re}`))[0];
  const src = [
    pick(/const povertyGuidelines = .*?;/),
    pick(/function incomeShare\([\s\S]*?\n    \}/),
    pick(/function getThreshold\([\s\S]*?\n    \}/),
  ].join('\n');
  return new Function(`${src}\nreturn { incomeShare, getThreshold };`)();
}

test('only an active-duty petitioner sponsoring a spouse or child is held to 100%', () => {
  const { incomeShare } = load();
  assert.equal(incomeShare('Yes', 'Spouse'), 1);
  assert.equal(incomeShare('Yes', 'Child'), 1);
  assert.equal(incomeShare('Yes', 'Parent'), 1.25);
  assert.equal(incomeShare('Yes', ''), 1.25);
  assert.equal(incomeShare('No', 'Spouse'), 1.25);
});

test('thresholds match the tables in the USCIS Sponsor Eligibility Tool', () => {
  const { getThreshold } = load();
  assert.equal(getThreshold(2, 1), 21640);
  assert.equal(getThreshold(8, 1), 55720);
  assert.equal(getThreshold(9, 1), 61400);
  assert.equal(getThreshold(2, 1.25), 27050);
  assert.equal(getThreshold(9, 1.25), 76750);
});

test('a joint sponsor is always held to 125%', () => {
  assert.match(html, /function updateJointSponsor\(\) \{[\s\S]*?getThreshold\(size, 1\.25\)/);
});

test('the I-864 pages link to the USCIS tool', () => {
  for (const f of ['tools/worksheet-i864.html', 'tools/i864-household.html', 'tools/checklist-nvc.html', 'guide/nvc/financial.html']) {
    assert.match(read(f), /<a href="https:\/\/www\.uscis\.gov\/i-864"[^>]*>(USCIS )?Sponsor Eligibility Tool<\/a>/, f);
  }
});

test('every page that gives the I-865 deadline gives both: 10 days for non-citizens, 30 for US citizens', () => {
  for (const f of ['guide/nvc/financial.html', 'guide/us-entry.html', 'life/first-30-days.html', 'tools/worksheet-i864.html']) {
    const text = read(f).split(/id="(?:notes-title|page-history)"/)[0].split(/<[^>]+>/).join('').replace(/\s+/g, ' ');
    const at = [...text.matchAll(/30 days/g)].map(m => text.slice(Math.max(0, m.index - 260), m.index + 120)).filter(t => /I-865|sponsor/.test(t));
    assert.ok(at.length, `${f} gives the deadline`);
    for (const t of at) assert.match(t, /10 days/, `${f}: ${t}`);
  }
});

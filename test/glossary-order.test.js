const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { TERMS, byName } = require(path.join(__dirname, '..', 'public', 'js', 'glossary.js'));

test('glossary terms sort alphabetically, numbers first, ignoring a leading "The"', () => {
  const names = TERMS.slice().sort(byName).map(t => t.term);
  assert.strictEqual(names[0], '221(g)');
  assert.ok(names.indexOf('Joint sponsor') < names.indexOf('The line'));
  assert.ok(names.indexOf('The line') < names.indexOf('LPR'));
  for (let i = 1; i < names.length; i++) {
    const a = names[i - 1].replace(/^the\s+/i, ''), b = names[i].replace(/^the\s+/i, '');
    assert.ok(a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true }) <= 0, `${a} before ${b}`);
  }
});

// The weekly London report lists usernames for Erin. Members who asked to be left off stay off.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildReport } = require('../scripts/weekly-discord-report.js');

test('the weekly report leaves out members who asked to be left off', () => {
  const row = (username_raw) => ({ username_raw, embassy: 'London, United Kingdom', medical: '2027-01-05' });
  const { messages, counts } = buildReport([row('sample-member'), row('off-list-123')], new Date('2027-01-02T00:00:00Z'));
  assert.equal(counts.medicals, 1);
  assert.match(messages[0], /@sample-member/);
  assert.doesNotMatch(messages.join(''), /off-list/);
});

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

test('explicit No answers are excluded from every section while unanswered records stay eligible for review', () => {
  const row = (username_raw, discord_list) => ({
    username_raw,
    discord_list,
    embassy: 'London, United Kingdom',
    interview: '2027-01-04',
    medical: '2027-01-05',
    flight: '2027-01-06',
    i130_approval: '2026-12-29',
    dq_date: '2027-01-01',
  });
  const { messages, counts } = buildReport([
    row('sample-yes', 'Yes, include me'),
    row('sample-unanswered', null),
    row('sample-no', 'No, leave me off'),
    row('sample-no-variant', '  nO  '),
  ], new Date('2027-01-02T00:00:00Z'));

  assert.deepEqual(counts, { interviews: 2, medicals: 2, flights: 2, i130s: 2, dqs: 2 });
  for (const message of messages) {
    assert.match(message, /@sample-yes/);
    assert.match(message, /@sample-unanswered/);
    assert.doesNotMatch(message, /@sample-no/);
  }
});

test('case deduplication cannot copy dates from an opted-out reporter to an eligible reporter', () => {
  const shared = { case_id: 'sample-case', embassy: 'London, United Kingdom' };
  const { messages, counts } = buildReport([
    { ...shared, username_raw: 'sample-no', discord_list: 'No, leave me off',
      submitted_at: '2026-12-31', interview: '2027-01-04' },
    { ...shared, username_raw: 'sample-yes', discord_list: 'Yes, include me',
      submitted_at: '2027-01-01', medical: '2027-01-05' },
  ], new Date('2027-01-02T00:00:00Z'));

  assert.equal(counts.interviews, 0);
  assert.equal(counts.medicals, 1);
  assert.match(messages[0], /@sample-yes/);
  assert.doesNotMatch(messages[0], /@sample-no/);
});

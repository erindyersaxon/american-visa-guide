// The weekly London report lists usernames for Erin. Members who asked to be left off stay off.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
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

test('a No covers every row with that username, whatever the other rows say', () => {
  const row = (username_raw, discord_list, extra) => ({ username_raw, discord_list, embassy: 'London, United Kingdom', ...extra });
  const { messages, counts, unanswered } = buildReport([
    row('sample-a', 'No, leave me off', { submitted_at: '2026-12-31' }),
    row('sample-a', 'Yes, include me', { submitted_at: '2026-12-01', medical: '2027-01-05' }),
    row('sample-b', null, { submitted_at: '2026-12-01', interview: '2027-01-06' }),
    row(' Sample-B ', 'No, leave me off', { submitted_at: '2026-12-31', dq_date: '2027-01-01' }),
    row('sample-c', 'Yes, include me', { medical: '2027-01-05' }),
    // Rows with no username are different people, so one No must not cover the rest.
    row(null, 'No, leave me off', { flight: '2027-01-06' }),
    row(null, null, { flight: '2027-01-07' }),
  ], new Date('2027-01-02T00:00:00Z'));

  assert.doesNotMatch(messages.join(''), /sample-[ab]/i);
  assert.match(messages[0], /@sample-c/);
  assert.deepEqual(counts, { interviews: 0, medicals: 1, flights: 1, i130s: 0, dqs: 0 });
  assert.ok(!unanswered.some(u => /sample/i.test(u.username)));
});

// The private review list: unanswered members whose usernames are in the report.
const LONDON = 'London, United Kingdom';
const RUN_DATE = new Date('2027-01-02T00:00:00Z');

test('the review lists only unanswered usernames that are in the report, with the messages they are in', () => {
  const { unanswered } = buildReport([
    { username_raw: 'sample-yes', discord_list: 'Yes, include me', embassy: LONDON, medical: '2027-01-05' },
    { username_raw: 'sample-no', discord_list: 'No, leave me off', embassy: LONDON, medical: '2027-01-05' },
    { username_raw: 'sample-null', discord_list: null, embassy: LONDON, medical: '2027-01-05', dq_date: '2026-12-30' },
    { username_raw: 'sample-missing', embassy: LONDON, dq_date: '2026-12-31' },
    { username_raw: 'sample-other-label', discord_list: 'Maybe', embassy: LONDON, flight: '2027-01-06' },
    { username_raw: 'sample-not-this-week', discord_list: null, embassy: LONDON, medical: '2027-03-01' },
  ], RUN_DATE);

  assert.deepEqual(unanswered, [
    { username: 'sample-missing', messages: [2] },
    { username: 'sample-null', messages: [1, 2] },
    { username: 'sample-other-label', messages: [1] },
  ]);
});

test('a Yes from the older reporter of a shared case does not count for the newer, unanswered one', () => {
  const shared = { case_id: 'sample-case', embassy: LONDON };
  const { messages, unanswered } = buildReport([
    { ...shared, username_raw: 'sample-older-yes', discord_list: 'Yes, include me',
      submitted_at: '2026-12-01', interview: '2027-01-04' },
    { ...shared, username_raw: 'sample-newer-unanswered', discord_list: null,
      submitted_at: '2026-12-31', medical: '2027-01-05' },
  ], RUN_DATE);

  assert.match(messages[0], /@sample-newer-unanswered/);
  assert.doesNotMatch(messages[0], /@sample-older-yes/);
  assert.deepEqual(unanswered, [{ username: 'sample-newer-unanswered', messages: [1] }]);
});

test('when a shared case shows the older reporter, their own Yes counts', () => {
  const shared = { case_id: 'sample-case', embassy: LONDON };
  const { messages, unanswered } = buildReport([
    { ...shared, username_raw: 'sample-older-yes', discord_list: 'Yes, include me',
      submitted_at: '2026-12-01', interview: '2027-01-04' },
    { ...shared, username_raw: null, discord_list: null, submitted_at: '2026-12-31' },
  ], RUN_DATE);

  assert.match(messages[0], /@sample-older-yes/);
  assert.deepEqual(unanswered, []);
});

// Runs the script offline on fictional rows and splits what it prints at the ===== headings.
const printed = (rows) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'weekly-report-'));
  try {
    const file = path.join(dir, 'rows.json');
    fs.writeFileSync(file, JSON.stringify(rows));
    const run = spawnSync(process.execPath,
      [path.join(__dirname, '../scripts/weekly-discord-report.js'), '--json', file, '--date', '2027-01-02'],
      { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    return run.stdout.split(/^(?======)/m);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
};

test('the review is printed first, in its own block, outside both copy-ready messages', () => {
  const [review, ...messages] = printed([
    { username_raw: 'sample-yes', discord_list: 'Yes, include me', embassy: LONDON, medical: '2027-01-05' },
    { username_raw: 'sample-null', discord_list: null, embassy: LONDON, medical: '2027-01-05', dq_date: '2026-12-30' },
  ]);

  assert.match(review, /^===== PRIVATE REVIEW, DO NOT POST \(1 unanswered\) =====/);
  assert.match(review, /^sample-null \(messages 1 and 2\)$/m);
  assert.doesNotMatch(review, /sample-yes/);
  assert.equal(messages.length, 2);
  messages.forEach((m, i) => {
    assert.ok(m.startsWith(`===== MESSAGE ${i + 1} of 2 `));
    assert.doesNotMatch(m, /review|unanswered/i);
  });
});

test('the review says so when nobody in the report is unanswered', () => {
  const [review] = printed([
    { username_raw: 'sample-yes', discord_list: 'Yes, include me', embassy: LONDON, medical: '2027-01-05' },
  ]);
  assert.match(review, /\(0 unanswered\)/);
  assert.match(review, /Nobody to check/);
});

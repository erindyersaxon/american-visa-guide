// Unit tests for api/_lib/submit-fields.js (Fillout answer conversion).
const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../api/_lib/submit-fields.js');

test('toBoolean reads Fillout Yes/No labels in any casing', async () => {
  const F = await load();
  assert.equal(F.toBoolean('Yes'), true);
  assert.equal(F.toBoolean(' no '), false);
  assert.equal(F.toBoolean(true), true);
  assert.equal(F.toBoolean(null), null);
  assert.equal(F.toBoolean('Maybe'), null);
});

test('normalizeFields converts i130_interview and leaves other keys alone', async () => {
  const F = await load();
  const out = F.normalizeFields({ i130_interview: 'Yes', i130_interview_date: '2026-11-03', i130_rfe: 'No' });
  assert.deepEqual(out, { i130_interview: true, i130_interview_date: '2026-11-03', i130_rfe: 'No' });
  assert.deepEqual(F.normalizeFields({ username_raw: 'a' }), { username_raw: 'a' });
});

test('dropFutureMilestones clears future past-only dates and keeps appointments', async () => {
  const F = await load();
  const now = new Date('2026-12-03T12:00:00Z');
  const out = F.dropFutureMilestones({
    interview_letter: '2027-05-29T13:53:00Z', dq_date: '2026-12-03', i130_approval: '2026-12-04',
    interview: '2027-01-15', medical: '2027-01-02', username_raw: 'a',
  }, now);
  assert.equal(out.interview_letter, null);
  assert.equal(out.dq_date, '2026-12-03');
  assert.equal(out.i130_approval, null);
  assert.equal(out.interview, '2027-01-15');
  assert.equal(out.medical, '2027-01-02');
  assert.equal(out.username_raw, 'a');
});

test('flattenListAnswers joins text multi-selects but keeps i130_escalation a JSON array', async () => {
  const F = await load();
  const out = F.flattenListAnswers({
    entry_location: ['Boston, MA (BOS)', ' ', 'Other'],
    i130_escalation: ['Congressional inquiry (asked my US Representative or Senator to contact USCIS)', 'Writ of mandamus filed in federal court', ''],
    visa_type: 'CR1/IR1',
    notes: '',
  });
  assert.equal(out.entry_location, 'Boston, MA (BOS); Other');
  assert.deepEqual(out.i130_escalation, [
    'Congressional inquiry (asked my US Representative or Senator to contact USCIS)',
    'Writ of mandamus filed in federal court',
  ]);
  assert.equal(out.visa_type, 'CR1/IR1');
  assert.equal(out.notes, null);
});

test('flattenListAnswers wraps a lone escalation label and clears an empty one', async () => {
  const F = await load();
  assert.deepEqual(F.flattenListAnswers({ i130_escalation: 'USCIS expedite request' }).i130_escalation, ['USCIS expedite request']);
  assert.equal(F.flattenListAnswers({ i130_escalation: [] }).i130_escalation, null);
  assert.equal(F.flattenListAnswers({ i130_escalation: '' }).i130_escalation, null);
});

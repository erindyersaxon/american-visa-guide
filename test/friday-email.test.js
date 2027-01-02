// The Friday email: its layout, and what it refuses to send. See docs/friday-email.md.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../scripts/friday/email.mjs');
const ok = { date: '2027-01-15', sessionUrl: 'https://claude.ai/code/session_x', decisions: [], comingUp: [], published: [],
  status: { pages: 'p', uscis: 'u', zenodo: 'z' }, couldNotCheck: [] };
const d = (n) => Array.from({ length: n }, (_, i) => ({ title: `Title ${i + 1}`, text: `Text ${i + 1}` }));

test('the subject has the date and the number of decisions', async () => {
  const { buildEmail } = await load();
  const subject = (n) => buildEmail({ ...ok, decisions: d(n) }).subject;
  assert.equal(subject(0), 'AVG this week, 15 January 2027: nothing to decide');
  assert.equal(subject(1), 'AVG this week, 15 January 2027: 1 decision');
  assert.equal(subject(7), 'AVG this week, 15 January 2027: 7 decisions');
});
test('five decisions in full, the rest by title, numbered straight through', async () => {
  const { buildEmail } = await load();
  const { body } = buildEmail({ ...ok, decisions: d(7) });
  assert.match(body, /^5\. Title 5\nText 5$/m);
  assert.match(body, /^6\. Title 6$/m);
  assert.doesNotMatch(body, /Text 6/);
});
test('an empty week still has every line', async () => {
  const { buildEmail } = await load();
  const { body } = buildEmail(ok);
  for (const l of ['Published without you: nothing', 'Page checks: p', 'USCIS: u', 'Zenodo: z', 'Could not check: nothing', 'Replying to this email does nothing.'])
    assert.ok(body.includes(l), l);
});
test('what is coming up has its own section, and is not counted as a decision', async () => {
  const { buildEmail } = await load();
  const { subject, body } = buildEmail({ ...ok, decisions: d(1), comingUp: ['A report is due', 'A brief is due'] });
  assert.match(subject, /: 1 decision$/);
  assert.match(body, /^1\. Title 1\nText 1\n\nComing up, nothing to answer:\n- A report is due\n- A brief is due\n\nPublished/m);
  assert.match(buildEmail({ ...ok, comingUp: ['A report is due'] }).body, /^Coming up, nothing to answer: A report is due$/m);
  assert.doesNotMatch(buildEmail(ok).body, /Coming up/);
  assert.throws(() => buildEmail({ ...ok, comingUp: undefined }), /coming up/i);
  assert.throws(() => buildEmail({ ...ok, comingUp: ['u/someone said'] }));
});
test('what could not be checked is named with its reason', async () => {
  const { buildEmail } = await load();
  assert.match(buildEmail({ ...ok, couldNotCheck: [{ what: 'Held figures', why: 'GitHub did not answer' }] }).body, /Could not check: Held figures: GitHub did not answer/);
});
test('it refuses names, unfinished drafts, missing lines and bad links', async () => {
  const { buildEmail } = await load();
  const text = (t) => ({ ...ok, decisions: [{ title: 'T', text: t }] });
  for (const bad of [text('u/someone said'), text('see reddit.com/user/someone'), text('@someone got a letter'), text('write to a@b.com'),
    text('DRAFT: 3 threads'), text(''), text('Track My Visa says so'), text('Track My Visa (https://trackmyvisa.com) says so'), text('a — b'),
    { ...ok, status: { pages: 'p', uscis: 'u' } }, { ...ok, sessionUrl: '' }, { ...ok, sessionUrl: 'https://example.com' }, { ...ok, date: '15 January' }])
    assert.throws(() => buildEmail(bad));
  assert.doesNotThrow(() => buildEmail(text('[Track My Visa](https://trackmyvisa.com) says so. See https://www.reddit.com/r/x/comments/1/')));
});

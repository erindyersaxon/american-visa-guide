// A typo that breaks one CHECK constraint (an interview letter dated before DQ,
// say) must not lose the whole submission: the webhook drops the fields that
// constraint compares and saves the rest.
const test = require('node:test');
const assert = require('node:assert/strict');
const loadFields = () => import('../api/_lib/submit-fields.js');
const loadHandler = () => import('../api/submit.js').then(m => m.default);

const SECRET = 'test-secret-0123456789abcdef';
const violation = name => JSON.stringify({
  code: '23514', details: 'Failing row contains (...)', hint: null,
  message: `new row for relation "form_responses" violates check constraint "${name}"`,
});

// Posts `body` as a new member; `reject` lists errors the table returns, in order.
async function submit(body, reject) {
  const handler = await loadHandler();
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k', SUBMIT_WEBHOOK_SECRET: SECRET };
  const before = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  const realFetch = global.fetch;
  const realWarn = console.warn;
  const writes = [];
  const queue = [...reject];
  Object.assign(process.env, env);
  console.warn = () => {};
  global.fetch = async (url, opts = {}) => {
    if (!opts.method) return { ok: true, json: async () => [] };
    writes.push(JSON.parse(opts.body));
    const err = queue.shift();
    return err ? { ok: false, text: async () => err } : { ok: true, text: async () => '' };
  };
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
  try {
    await handler({ method: 'POST', headers: { 'x-webhook-secret': SECRET }, query: {}, body }, res);
  } finally {
    global.fetch = realFetch;
    console.warn = realWarn;
    for (const [k, v] of Object.entries(before)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  return { res, writes };
}

test('fieldsToDrop names the sent fields of a broken CHECK constraint only', async () => {
  const F = await loadFields();
  assert.deepEqual(F.fieldsToDrop(violation('form_responses_il_after_dq'), { dq_date: '2026-05-01', interview_letter: '2026-04-01' }), ['interview_letter', 'dq_date']);
  assert.deepEqual(F.fieldsToDrop(violation('form_responses_interview_after_il'), { interview: '2026-03-01' }), ['interview']);
  assert.deepEqual(F.fieldsToDrop(violation('some_unknown_check'), { interview: '2026-03-01' }), []);
  assert.deepEqual(F.fieldsToDrop(JSON.stringify({ code: '23505', message: 'duplicate key' }), { interview: 'x' }), []);
  assert.deepEqual(F.fieldsToDrop('not json', { interview: 'x' }), []);
});

test('every CHECK constraint named in the migrations has a field list', async () => {
  const F = await loadFields();
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '..', 'db', 'migrations');
  const sql = fs.readdirSync(dir, { recursive: true }).filter(f => String(f).endsWith('.sql'))
    .map(f => fs.readFileSync(path.join(dir, String(f)), 'utf8')).join('\n');
  const names = [...sql.matchAll(/add\s+constraint\s+"?(\w+)"?/gi)].map(m => m[1]);
  assert.ok(names.length >= 8, `found ${names.length}`);
  for (const n of new Set(names)) if (/^(form_responses_|entry_location_)/.test(n)) assert.ok(F.CONSTRAINT_FIELDS[n], n);
});

test('a date typo drops only the clashing dates and saves the rest', async () => {
  const body = {
    visa_category: 'CR1/IR1', embassy: 'London, United Kingdom',
    dq_date: '2026-05-01', interview_letter: '2026-04-01T00:00:00Z', medical: '2026-06-01',
    i130_escalation: ['Congressional inquiry (asked my US Representative or Senator to contact USCIS)', 'White House inquiry'],
  };
  const { res, writes } = await submit(body, [violation('form_responses_il_after_dq')]);
  assert.equal(res.code, 200);
  assert.deepEqual(res.body.dropped, ['interview_letter', 'dq_date']);
  assert.equal(writes.length, 2);
  assert.equal(writes[1].interview_letter, undefined);
  assert.equal(writes[1].dq_date, undefined);
  assert.equal(writes[1].medical, '2026-06-01');
  assert.deepEqual(writes[1].i130_escalation, body.i130_escalation);
});

test('two different clashes are both cleared', async () => {
  const body = { dq_date: '2026-05-01', interview_letter: '2026-04-01', interview: '2026-03-01', passport_in_hand: '2026-02-01' };
  const { res, writes } = await submit(body, [violation('form_responses_il_after_dq'), violation('form_responses_passport_after_interview')]);
  assert.equal(res.code, 200);
  assert.equal(writes.length, 3);
  assert.deepEqual(Object.keys(writes[2]).filter(k => k !== 'submitted_at'), []);
});

test('any other database error still returns 500', async () => {
  const { res, writes } = await submit({ dq_date: '2026-05-01' }, [JSON.stringify({ code: '42501', message: 'permission denied' })]);
  assert.equal(res.code, 500);
  assert.equal(writes.length, 1);
});

test('a text escalation answer is sent as a JSON array', async () => {
  const { res, writes } = await submit({ i130_escalation: 'No, I did not escalate' }, []);
  assert.equal(res.code, 200);
  assert.deepEqual(writes[0].i130_escalation, ['No, I did not escalate']);
});

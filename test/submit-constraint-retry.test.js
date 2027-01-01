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

// Posts `body`; `reject` lists errors the table returns, in order. `existing`
// is the rows the username lookup finds: none for a new member.
async function submit(body, reject, existing = []) {
  const handler = await loadHandler();
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k', SUBMIT_WEBHOOK_SECRET: SECRET };
  const before = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  const realFetch = global.fetch;
  const realWarn = console.warn;
  const writes = [];
  const requests = [];
  const queue = [...reject];
  Object.assign(process.env, env);
  console.warn = () => {};
  global.fetch = async (url, opts = {}) => {
    if (!opts.method) return { ok: true, json: async () => existing };
    writes.push(JSON.parse(opts.body));
    requests.push({ method: opts.method, url });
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
  return { res, writes, requests };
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

test('a returning member keeps their saved row and only the new clashing date is left out', async () => {
  const body = { username_raw: 'Test_Member', interview_letter: '2026-04-01', medical: '2026-06-01' };
  const { res, writes, requests } = await submit(body, [violation('form_responses_il_after_dq')], [{ id: 7, username_raw: 'test_member' }]);
  assert.equal(res.code, 200);
  assert.equal(res.body.action, 'updated');
  assert.deepEqual(res.body.dropped, ['interview_letter']);
  assert.equal(writes.length, 2);
  for (const r of requests) {
    assert.equal(r.method, 'PATCH');
    assert.match(r.url, /[?]id=eq[.]7$/);
  }
  // Left out, not sent as null: a null would wipe the date already saved.
  assert.ok(!('interview_letter' in writes[1]));
  assert.ok(!('dq_date' in writes[1]));
  assert.equal(writes[1].medical, '2026-06-01');
});

test('an entry that breaks every CHECK constraint still saves the rest', async () => {
  const F = await loadFields();
  // One error per constraint that still has a sent field left to drop.
  const body = {
    i130_escalation: ['White House inquiry'], entry_location: 'Boston', i130_interview_date: '2025-06-01',
    i130_approval: '2025-05-01', i130_interview: 'No', interview_letter: '2026-04-01', dq_date: '2026-05-01',
    interview: '2026-03-01', interview_change_type: 'Other', new_interview_at: '2026-02-01',
    passport_in_hand: '2026-01-01', medical: '2026-06-01',
  };
  const left = new Set(Object.keys(body));
  const reject = [];
  for (const [name, fields] of Object.entries(F.CONSTRAINT_FIELDS)) {
    if (!fields.some(f => left.has(f))) continue;
    reject.push(violation(name));
    fields.forEach(f => left.delete(f));
  }
  assert.ok(reject.length > 4, `only ${reject.length} rejections`);
  const { res, writes } = await submit(body, reject);
  assert.equal(res.code, 200);
  assert.equal(writes.length, reject.length + 1);
  assert.deepEqual(Object.keys(writes.at(-1)).filter(k => k !== 'submitted_at'), ['medical']);
});

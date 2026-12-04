// The FillOut webhook must prove it is FillOut before /api/submit writes
// anything. Without this, anyone could overwrite a member's timeline by
// posting their username.
const test = require('node:test');
const assert = require('node:assert/strict');
const loadAuth = () => import('../api/_lib/submit-auth.js');
const loadHandler = () => import('../api/submit.js').then(m => m.default);

const SECRET = 'test-secret-0123456789abcdef';

function mockRes() {
  return {
    statusCode: null, body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
}

test('accepts the secret in the x-webhook-secret header', async () => {
  const { hasValidSecret } = await loadAuth();
  assert.equal(hasValidSecret({ headers: { 'x-webhook-secret': SECRET }, query: {} }, SECRET), true);
});

test('accepts the secret in the ?secret= query parameter', async () => {
  const { hasValidSecret } = await loadAuth();
  assert.equal(hasValidSecret({ headers: {}, query: { secret: SECRET } }, SECRET), true);
});

test('rejects a missing, wrong or different-length secret', async () => {
  const { hasValidSecret } = await loadAuth();
  assert.equal(hasValidSecret({ headers: {}, query: {} }, SECRET), false);
  assert.equal(hasValidSecret({ headers: { 'x-webhook-secret': 'nope' }, query: {} }, SECRET), false);
  assert.equal(hasValidSecret({ headers: {}, query: { secret: SECRET.replace(/.$/, 'X') } }, SECRET), false);
  assert.equal(hasValidSecret({ headers: {}, query: { secret: [SECRET, SECRET] } }, SECRET), false);
});

test('never accepts anything when no secret is configured', async () => {
  const { hasValidSecret } = await loadAuth();
  assert.equal(hasValidSecret({ headers: { 'x-webhook-secret': '' }, query: {} }, ''), false);
  assert.equal(hasValidSecret({ headers: {}, query: {} }, undefined), false);
});

test('POST without the secret gets 401 and never reaches Supabase', async (t) => {
  const handler = await loadHandler();
  const saved = { ...process.env };
  t.after(() => { process.env = saved; });
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  process.env.SUBMIT_WEBHOOK_SECRET = SECRET;
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('fetch must not be called'); });

  const res = mockRes();
  await handler({ method: 'POST', headers: {}, query: {}, body: { username_raw: 'someone' } }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(globalThis.fetch.mock.callCount(), 0);
});

test('POST is refused with 503 when the secret is not configured', async (t) => {
  const handler = await loadHandler();
  const saved = { ...process.env };
  t.after(() => { process.env = saved; });
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  delete process.env.SUBMIT_WEBHOOK_SECRET;

  const res = mockRes();
  await handler({ method: 'POST', headers: {}, query: {}, body: {} }, res);
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.body.missing, ['SUBMIT_WEBHOOK_SECRET']);
});

test('POST with the secret goes on to save the submission', async (t) => {
  const handler = await loadHandler();
  const saved = { ...process.env };
  t.after(() => { process.env = saved; });
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  process.env.SUBMIT_WEBHOOK_SECRET = SECRET;
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => [], text: async () => '' }));

  const res = mockRes();
  await handler({ method: 'POST', headers: { 'x-webhook-secret': SECRET }, query: {}, body: { username_raw: 'Someone' } }, res);
  assert.equal(res.statusCode, 200);
  assert.ok(globalThis.fetch.mock.callCount() >= 1);
});

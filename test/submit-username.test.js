// A returning member updates their own row, and only their own. ILIKE reads
// "_" and "%" as wildcards, and PostgREST reads "*" as "%", so a username
// holding one of them once matched other members' rows.
const test = require('node:test');
const assert = require('node:assert/strict');
const loadFields = () => import('../api/_lib/submit-fields.js');
const loadHandler = () => import('../api/submit.js').then(m => m.default);

const SECRET = 'test-secret-0123456789abcdef';

// PostgREST's ilike: "*" becomes "%", then Postgres LIKE rules, any case.
function ilike(pattern, value) {
  let re = '';
  const p = pattern.replace(/\*/g, '%');
  for (let i = 0; i < p.length; i++) {
    if (p[i] === '\\') re += p[++i].replace(/[^\w]/g, '\\$&');
    else if (p[i] === '%') re += '.*';
    else if (p[i] === '_') re += '.';
    else re += p[i].replace(/[^\w]/g, '\\$&');
  }
  return new RegExp(`^${re}$`, 'is').test(value);
}

// Submit a form against a table holding `rows`; returns the write it made.
async function submit(username, rows) {
  const handler = await loadHandler();
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k', SUBMIT_WEBHOOK_SECRET: SECRET };
  const before = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  const realFetch = global.fetch;
  let write = null;
  Object.assign(process.env, env);
  global.fetch = async (url, opts = {}) => {
    const u = new URL(url);
    if (!opts.method) {
      const pattern = u.searchParams.get('username_raw').replace(/^ilike\./, '');
      return { ok: true, json: async () => rows.filter(r => ilike(pattern, r.username_raw)) };
    }
    write = { method: opts.method, id: u.searchParams.get('id'), body: JSON.parse(opts.body) };
    return { ok: true, text: async () => '' };
  };
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
  try {
    await handler({ method: 'POST', headers: { 'x-webhook-secret': SECRET }, query: {}, body: { username_raw: username, dq_date: '2026-01-02' } }, res);
  } finally {
    global.fetch = realFetch;
    for (const [k, v] of Object.entries(before)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  assert.equal(res.code, 200);
  return write;
}

test('an underscore, percent sign or asterisk never matches another member', async () => {
  const rows = [{ id: 1, username_raw: 'samx1' }];
  for (const name of ['sam_1', 'sam%', 'sam*', '%', '*']) {
    assert.equal((await submit(name, rows)).method, 'POST', name);
  }
});

test('a returning member updates their own row, whatever the capitals', async () => {
  const rows = [{ id: 1, username_raw: 'samx1' }, { id: 2, username_raw: 'Sam_1' }, { id: 3, username_raw: 'Quinn' }, { id: 4, username_raw: 'a*b%c\\d' }];
  for (const [name, id] of [['sam_1', 2], [' SAM_1 ', 2], ['quinn', 3], ['A*b%c\\d', 4]]) {
    const w = await submit(name, rows);
    assert.deepEqual([w.method, w.id], ['PATCH', `eq.${id}`], name);
  }
});

test('escapeLike escapes the LIKE wildcards and the escape character', async () => {
  const { escapeLike } = await loadFields();
  assert.equal(escapeLike('a_b%c\\d'), 'a\\_b\\%c\\\\d');
  assert.equal(escapeLike('quinn'), 'quinn');
});

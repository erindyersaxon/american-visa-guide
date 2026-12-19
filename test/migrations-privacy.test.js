// This repository is public: migrations identify cases by row id, never by username.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'db', 'migrations');

test('no migration compares username_raw with a literal name', () => {
  for (const f of fs.readdirSync(DIR, { recursive: true }).filter(f => f.endsWith('.sql'))) {
    const sql = fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const m of sql.matchAll(/username_raw\)*\s*(?:=|<>|I?LIKE|IN\s*\()\s*'([^']*)'/gi))
      assert.equal(m[1], '<username withheld>', `${f}: use the row id instead`);
  }
});

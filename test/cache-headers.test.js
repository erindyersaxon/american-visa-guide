const { test } = require('node:test');
const assert = require('node:assert');
const { headers } = require('../vercel.json');

// While a deploy goes live, a new page can load for a few seconds with the old
// stylesheet under its new address. With a one-year limit the browser kept that
// wrong copy, and the page stayed broken (23 December 2026).
test('browsers recheck stylesheets and scripts within five minutes', () => {
  for (const source of ['/css/(.*)', '/js/(.*)']) {
    const rule = headers.find((h) => h.source === source);
    const value = rule.headers.find((h) => h.key === 'Cache-Control').value;
    assert.doesNotMatch(value, /immutable/, source);
    assert.ok(Number(value.match(/max-age=(\d+)/)[1]) <= 300, source);
  }
});

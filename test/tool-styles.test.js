// Tool pages keep their styles in stylesheets, not <style> blocks (T7, 10 December 2026),
// and every stylesheet a tool page links exists.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});
const pages = walk(path.join(PUBLIC, 'tools'));

test('tool pages carry no <style> blocks', () => {
  for (const f of pages) {
    const html = fs.readFileSync(f, 'utf8').replace(/<script\b[\s\S]*?<\/script>/gi, '');
    assert.ok(!/<style\b/i.test(html), path.relative(PUBLIC, f));
  }
});

test('stylesheets linked from tool pages exist', () => {
  for (const f of pages) {
    const html = fs.readFileSync(f, 'utf8');
    for (const [, href] of html.matchAll(/<link[^>]*href="(\/css\/[^"?]+)/g)) {
      assert.ok(fs.existsSync(path.join(PUBLIC, href)), `${path.relative(PUBLIC, f)}: ${href}`);
    }
  }
});

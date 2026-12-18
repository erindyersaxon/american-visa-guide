// No tracking where people type personal or case details.
// Any page with a field for typed details (a receipt number, a name, a date,
// an amount) must set <html data-no-trackers>, so consent.js never loads
// Microsoft Clarity or the Ko-fi button there, whatever the visitor chose.
// Checkboxes, radio buttons, drop-down filters and site search boxes don't count.
// The privacy policy lists every such page, so that list is checked too.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return htmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

// A field someone types details into: a textarea, or an input that isn't
// a checkbox, radio, search box, button or hidden field. Drop-down filters
// (question topic, US state) don't count on their own.
// data-clarity-mask also counts: it marks text the page thinks is private.
const NOT_TYPED = /type\s*=\s*["']?(checkbox|radio|search|button|submit|reset|hidden|range|color|file|image)\b/i;
function hasTypedField(source) {
  if (/<textarea\b|data-clarity-mask/i.test(source)) return true;
  const inputs = source.match(/<input\b[^>]*>/gi) || [];
  return inputs.some(tag => !NOT_TYPED.test(tag));
}

// Scripts a page loads from /js/, so fields a script builds are caught too.
function localScripts(html) {
  return [...html.matchAll(/<script[^>]*\ssrc=["']\/js\/([^"'?]+)/g)]
    .map(m => path.join(PUBLIC, 'js', m[1]))
    .filter(p => fs.existsSync(p));
}

const pages = htmlFiles(PUBLIC).map(file => {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = localScripts(html).map(p => fs.readFileSync(p, 'utf8'));
  return {
    rel: path.relative(PUBLIC, file),
    url: '/' + path.relative(PUBLIC, file).replace(/\.html$/, ''),
    typed: hasTypedField(html) || scripts.some(hasTypedField),
    noTrackers: /<html\b[^>]*\sdata-no-trackers\b/.test(html),
  };
});

test('every page with a field for personal or case details sets data-no-trackers', () => {
  const missing = pages.filter(p => p.typed && !p.noTrackers).map(p => p.rel);
  assert.deepEqual(missing, [], 'Add data-no-trackers to <html> on: ' + missing.join(', '));
});

test('consent.js still obeys data-no-trackers for Clarity and Ko-fi', () => {
  const consent = fs.readFileSync(path.join(PUBLIC, 'js', 'consent.js'), 'utf8');
  assert.match(consent, /hasAttribute\('data-no-trackers'\)/);
  assert.match(consent, /function loadClarity\(\) \{\s*if \([^)]*NO_TRACKERS/);
  assert.match(consent, /function loadKofi\(\) \{\s*if \(NO_TRACKERS\) return;/);
});

test('the privacy policy lists every no-tracking page', () => {
  const privacy = fs.readFileSync(path.join(PUBLIC, 'privacy.html'), 'utf8');
  const list = privacy.match(/<ul id="no-tracking-pages">([\s\S]*?)<\/ul>/);
  assert.ok(list, 'privacy.html needs <ul id="no-tracking-pages">');
  const listed = new Set([...list[1].matchAll(/href="([^"#]+)"/g)].map(m => m[1]));
  const flagged = pages.filter(p => p.noTrackers).map(p => p.url);
  assert.deepEqual(flagged.filter(u => !listed.has(u)), [], 'Missing from the privacy list');
  assert.deepEqual([...listed].filter(u => !flagged.includes(u)), [], 'Listed but still tracked');
});

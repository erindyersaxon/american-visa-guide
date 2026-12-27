const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const tokensCss = read('public/css/tokens.css');

// Resolve every --name: value in tokens.css, following var() references.
const raw = Object.fromEntries([...tokensCss.replace(/\/\*[\s\S]*?\*\//g, '')
  .matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const resolve = (name, seen = new Set()) => {
  assert.ok(!seen.has(name), `cycle at ${name}`);
  const v = raw[name];
  assert.ok(v, `missing token ${name}`);
  const ref = v.match(/^var\((--[\w-]+)\)$/);
  return ref ? resolve(ref[1], new Set([...seen, name])) : v;
};

const lum = (hex) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(resolve(a)), lum(resolve(b))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// [foreground, background, minimum]. 4.5 for text, 3 for controls and focus.
const PAIRS = [
  ['--color-ink', '--color-paper', 4.5], ['--color-ink', '--color-card', 4.5], ['--color-ink', '--color-tint', 4.5],
  ['--color-ink-soft', '--color-paper', 4.5], ['--color-ink-soft', '--color-tint', 4.5],
  ['--color-ink-muted', '--color-paper', 4.5], ['--color-ink-muted', '--color-card', 4.5], ['--color-ink-muted', '--color-tint', 4.5],
  ['--color-mark', '--color-paper', 4.5], ['--color-mark', '--color-card', 4.5], ['--color-mark', '--color-tint', 4.5],
  ['--color-brand-blue', '--color-paper', 4.5],
  ['--color-on-ink', '--color-ink', 4.5], ['--color-on-ink', '--color-ink-raised', 4.5],
  ['--color-on-ink-muted', '--color-ink', 4.5], ['--color-on-ink-faint', '--color-ink', 4.5],
  ['--color-mark-on-ink', '--color-ink', 4.5],
  ['--color-danger', '--color-danger-bg', 4.5], ['--color-warn', '--color-warn-bg', 4.5], ['--color-good', '--color-good-bg', 4.5],
  ['--color-on-ink', '--color-role-petitioner', 4.5], ['--color-on-ink', '--color-role-beneficiary', 4.5],
  ['--color-on-ink', '--color-role-either', 4.5],
  ['--color-on-blue', '--color-brand-blue', 4.5], ['--color-on-blue', '--color-blue-raised', 4.5], ['--color-on-blue', '--color-blue-deep', 4.5],
  ['--color-on-blue-muted', '--color-brand-blue', 4.5], ['--color-on-blue-muted', '--color-blue-deep', 4.5], ['--color-mark-on-blue', '--color-blue-deep', 4.5], ['--color-on-blue-muted', '--color-blue-raised', 4.5],
  ['--color-on-blue-faint', '--color-brand-blue', 4.5], ['--color-on-blue-faint', '--color-blue-raised', 4.5],
  ['--color-mark-on-blue', '--color-brand-blue', 4.5], ['--color-blue-control', '--color-brand-blue', 3],
  ['--color-brand-blue', '--color-tint', 4.5],
  ['--color-border-strong', '--color-paper', 3], ['--color-border-strong', '--color-card', 3],
  ['--color-focus', '--color-paper', 3], ['--color-focus', '--color-card', 3], ['--color-focus', '--color-tint', 3],
];

test('every declared text and control pair meets WCAG AA', () => {
  for (const [fg, bg, min] of PAIRS) {
    const r = ratio(fg, bg);
    assert.ok(r >= min, `${fg} on ${bg}: ${r.toFixed(2)}:1, needs ${min}:1`);
  }
});

// The palette lives in tokens.css. These are its values; other files use var().
const PALETTE = [...new Set(Object.keys(raw).map((k) => resolve(k)).filter((v) => /^#[0-9a-f]{6}$/i.test(v)))];
const hexIn = (css) => (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || [])
  .map((h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toLowerCase())
  .filter((h) => PALETTE.includes(h));

test('stylesheets take palette colors from tokens.css', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'public/css'))) {
    if (['tokens.css', 'print.css'].includes(f)) continue;
    assert.deepEqual(hexIn(read(`public/css/${f}`)), [], f);
  }
});

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : p.endsWith('.html') ? [p] : [];
});
const pages = walk(path.join(ROOT, 'public')).map((f) => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]);

// The relationship-evidence examples imitate real paperwork, so they keep their own colors.
test('page styles take palette colors from tokens.css', () => {
  for (const [f, html] of pages) {
    if (/relationship-evidence\/.*example/.test(f)) continue;
    // The glossary's style is a copy of the one in glossary.js.
    const styles = [...html.replace(/<style id="glossary-css">[\s\S]*?<\/style>/, '').matchAll(/<style[^>]*>([\s\S]*?)<\/style>|\sstyle="([^"]*)"|\s(?:fill|stroke)="([^"]*)"/g)]
      .map((m) => m[1] || m[2] || m[3]).join('\n');
    assert.deepEqual(hexIn(styles), [], f);
  }
});

test('tokens.css loads before any other stylesheet', () => {
  for (const [f, html] of pages) {
    const head = html.slice(0, html.indexOf('</head>'));
    const first = head.match(/<link[^>]*rel="stylesheet"[^>]*>|<link[^>]*href="[^"]*\.css[^"]*"[^>]*>|<style\b/);
    assert.ok(first, f);
    assert.match(first[0], /\/css\/tokens\.css/, f);
  }
});

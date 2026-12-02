const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : p.endsWith('.html') ? [p] : [];
});
const pages = walk(path.join(ROOT, 'public')).map((f) => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]);

test('every page is in US English', () => {
  for (const [f, html] of pages) assert.match(html, /<html lang="en-US"[\s>]/, f);
});

test('no page repeats the main landmark role', () => {
  for (const [f, html] of pages) assert.doesNotMatch(html, /<main\b[^>]*role="main"/, f);
});

test('the footer sits outside main', () => {
  for (const [f, html] of pages) {
    const end = html.indexOf('</main>');
    const foot = html.search(/id="footer-placeholder"|<footer\b/);
    if (end > -1 && foot > -1) assert.ok(foot > end, f);
  }
});

test('a page offers one skip link at most', () => {
  for (const [f, html] of pages) {
    const links = html.match(/<a\b[^>]*>Skip to (main )?content<\/a>/gi) || [];
    assert.ok(links.length <= 1, `${f}: ${links.length}`);
  }
});

test('the identity strip names the author, the non-affiliation and the official source', () => {
  const nav = fs.readFileSync(path.join(ROOT, 'public/js/nav.js'), 'utf8');
  const strip = nav.slice(nav.indexOf('IDENTITY_HTML'), nav.indexOf('`;', nav.indexOf('IDENTITY_HTML')));
  const text = strip.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const s of ['Independent guide by Erin (informed by applicants).',
    'Not affiliated with the US Embassy, State Department or USCIS.',
    'General information, not legal advice.', 'Official source: travel.state.gov'])
    assert.ok(text.includes(s), s);
  assert.match(strip, /href="https:\/\/travel\.state\.gov\//);
});

test('the dormant dark mode is gone', () => {
  for (const dir of ['public/css', 'public/js'])
    for (const f of fs.readdirSync(path.join(ROOT, dir)))
      assert.doesNotMatch(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'), /data-theme/, f);
});

test('motion stops for readers who ask, and anchors clear the sticky nav', () => {
  const css = fs.readFileSync(path.join(ROOT, 'public/css/nav.css'), 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce\)[\s\S]*?scroll-behavior: auto/);
  assert.match(css, /html \{\s*scroll-padding-top:/);
  assert.match(css, /@media \(forced-colors: active\)/);
});

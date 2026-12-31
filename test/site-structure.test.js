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

test('the footer names the author, the non-affiliation and the official source', () => {
  const nav = fs.readFileSync(path.join(ROOT, 'public/js/nav.js'), 'utf8');
  const foot = nav.slice(nav.indexOf('FOOTER_HTML'), nav.indexOf('`;', nav.indexOf('FOOTER_HTML')));
  const text = foot.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const s of ["I'm Erin", 'not a lawyer', 'independent guide', 'not affiliated with the US Embassy London',
    'Not legal advice', 'general information', 'the official source, travel.state.gov'])
    assert.ok(text.includes(s), s);
  assert.match(foot, /href="https:\/\/travel\.state\.gov\//);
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

test('every page links the browser tab icon once', () => {
  const pub = path.join(ROOT, 'public');
  for (const f of fs.readdirSync(pub, { recursive: true }).filter((n) => n.endsWith('.html') && !n.startsWith('pagefind'))) {
    const icons = fs.readFileSync(path.join(pub, f), 'utf8').match(/<link rel="icon"[^>]*>/g) || [];
    assert.equal(icons.length, 1, f);
    assert.match(icons[0], /href="\/favicon\.svg\?v=\w+"/, f);
  }
});

test('every link preview picture exists and is 1200 by 630', () => {
  const pub = path.join(ROOT, 'public');
  const used = new Set();
  for (const f of fs.readdirSync(pub, { recursive: true }).filter((n) => n.endsWith('.html') && !n.startsWith('pagefind'))) {
    const html = fs.readFileSync(path.join(pub, f), 'utf8');
    const og = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    if (!og) continue;
    assert.equal(html.match(/name="twitter:image" content="([^"]+)"/)?.[1], og, f);
    used.add(og);
  }
  assert.ok(used.size > 0);
  for (const url of used) {
    const png = fs.readFileSync(path.join(pub, new URL(url).pathname));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], url);
  }
});

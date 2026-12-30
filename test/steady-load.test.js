// Pages should not move while they load. The header is added by nav.js and the
// web font arrives after the text, so both need their space settled up front.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUB = path.join(__dirname, '..', 'public');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const pages = fs.readdirSync(PUB, { recursive: true }).filter((f) => f.endsWith('.html'));
const SLOTS = ['<div id="nav-placeholder"></div>', '<nav role="navigation" aria-label="Main navigation"></nav>'];

test('every page has one empty header slot that nav.css can size', () => {
  assert.ok(pages.length > 100);
  for (const f of pages) {
    const html = read(f);
    assert.equal(SLOTS.reduce((n, s) => n + html.split(s).length - 1, 0), 1, f);
  }
});

test('the empty header slot is as tall as the header', () => {
  const css = read('css/nav.css');
  const slot = css.match(/#nav-placeholder:empty,\s*nav\[aria-label="Main navigation"\]:empty \{([^}]*)\}/);
  assert.ok(slot, 'slot rule');
  const header = css.match(/\n\.site-nav \{([^}]*)\}/)[1];
  const height = (block) => block.match(/(?:^|\s)height: ([^;]+);/)[1];
  assert.equal(height(slot[1]), height(header));
});

test('the body font never swaps in after the text has been drawn', () => {
  const faces = read('css/tokens.css').match(/@font-face \{[^}]*\}/g);
  const main = faces.find((f) => f.includes('rethink-sans-latin-wght-normal.woff2'));
  assert.match(main, /font-display: optional;/);
  for (const f of pages) assert.match(read(f), /<link rel="preload" href="\/fonts\/rethink-sans-latin-wght-normal\.woff2" as="font"/, f);
});

test('the fallback font has its own width for each weight', () => {
  const weights = read('css/tokens.css').match(/@font-face \{[^}]*\}/g)
    .filter((f) => f.includes("'Rethink Sans Fallback'"))
    .map((f) => f.match(/font-weight: (\d+);/)?.[1]);
  assert.deepEqual(weights, ['400', '500', '600', '700', '800']);
});

test('the page holds room for the "In this section" box until it arrives', () => {
  const css = read('css/section-nav.css');
  const js = read('js/section-nav.js');
  // The box goes under the breadcrumb, or under the "Part of" line after it.
  assert.match(js, /querySelector\('\.avg-crumbs'\)[\s\S]*?contains\('avg-partof'\)/);
  assert.match(css, /\.avg-crumbs:not\(:has\(\+ \.avg-partof, \+ \.snav-fold\)\)::after,\s*body\.has-snav \.avg-crumbs \+ \.avg-partof:not\(:has\(\+ \.snav-fold\)\)::after \{[^}]*height: var\(--snav-fold-room\);/);
  // On wide screens without the stage rail the box is hidden, so no room.
  assert.match(css, /body\.has-snav:not\(\.has-srail\) \{ --snav-fold-room: 0px; \}/);
  for (const f of pages) {
    const html = read(f);
    if (html.includes('js/section-nav.js')) assert.match(html, /<body[^>]*has-snav[\s\S]*class="avg-crumbs"/, f);
  }
});

test('the page holds room for the closed "Terms on this page" box until it arrives', () => {
  const css = read('css/section-nav.css');
  const [, margin] = read('js/glossary.js').match(/\n    \.glossary \{ margin:([^;]+);/);
  const room = css.match(/\[data-glossary\]:not\(\[data-glossary="all"\]\):empty \{([^}]*)\}/)[1];
  assert.ok(room.includes(`margin: ${margin};`), 'same margins as the box');
  assert.match(room, /height: 52px;/);
  for (const f of pages) {
    const html = read(f);
    if (html.includes('<div data-glossary>')) assert.ok(html.includes('<div data-glossary></div>') && html.includes('/css/section-nav.css?v='), f);
  }
});

test('every photo has its size in the page, so the text does not drop when it arrives', () => {
  const bad = [];
  for (const f of pages) {
    for (const [tag] of read(f).matchAll(/<img\b[^>]*>/g)) {
      const sized = /\swidth="\d+"/.test(tag) && /\sheight="\d+"/.test(tag);
      if (!sized && !/\btu-h-\d+px\b/.test(tag)) bad.push(`${f}: ${tag.slice(0, 80)}`);
    }
  }
  assert.deepEqual(bad, []);
});

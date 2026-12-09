// Guard for the "Related tools" block at the bottom of section pages
// (public/js/section-nav.js: TOOLS and RELATED_TOOLS). Every guide,
// public charge and naturalization page lists tools, and every
// tool link reaches a real page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const { TOOLS, RELATED_TOOLS } = require('../public/js/section-nav.js');
const SECTIONS = ['guide', 'public-charge', 'naturalization']; // /interview closed 9 December 2026

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return pages(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}
const urlOf = (file) => ('/' + path.relative(PUBLIC, file).split(path.sep).join('/'))
  .replace(/\.html$/, '').replace(/\/index$/, '');

function pageFile(urlPath) {
  const rel = urlPath.slice(1);
  return [rel + '.html', rel + '/index.html']
    .map((c) => path.join(PUBLIC, c))
    .find((p) => fs.existsSync(p));
}

const SECTION_PAGES = SECTIONS.flatMap((s) => [
  '/' + s,
  ...pages(path.join(PUBLIC, s)).map(urlOf),
]);

test('every section page has related tools', () => {
  for (const url of SECTION_PAGES) {
    const list = (RELATED_TOOLS[url] || []).filter((h) => h.split('#')[0] !== url);
    assert.ok(list.length >= 1, `${url}: add an entry to RELATED_TOOLS`);
  }
});

test('related tools lists only name known tools, once each', () => {
  for (const [url, list] of Object.entries(RELATED_TOOLS)) {
    assert.ok(pageFile(url), `${url}: no such page`);
    assert.equal(new Set(list).size, list.length, `${url}: duplicate tool`);
    for (const href of list) assert.ok(TOOLS[href], `${url}: ${href} is not in TOOLS`);
  }
});

for (const href of Object.keys(TOOLS)) {
  test(`related tool ${href} resolves`, () => {
    const [urlPath, fragment] = href.split('#');
    const file = pageFile(urlPath);
    assert.ok(file, `${urlPath} has no file in public/`);
    if (fragment) {
      assert.match(fs.readFileSync(file, 'utf8'), new RegExp(`id="${fragment}"`));
    }
    const t = TOOLS[href];
    assert.ok(t.title && t.desc, `${href}: title and desc`);
    assert.doesNotMatch(t.title + t.desc, /—/, `${href}: no em dashes`);
  });
}

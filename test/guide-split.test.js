// Stage 1 (/guide/i130) and Stage 2 (/guide/nvc) became overview pages on
// 8 December 2026, and Stage 6 (/guide/interview) on 9 December 2026; their long sections moved to child pages. Old links from
// outside the site reach the new pages through public/js/moved-anchors.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const fileOf = (url) => url.slice(1) + '.html';

// Run moved-anchors.js in a sandbox to read its map
const src = read('js/moved-anchors.js');
const MOVED = (() => {
  const box = { location: { pathname: '/', hash: '', replace() {} }, window: { addEventListener() {} }, decodeURIComponent };
  vm.runInNewContext(src.replace("'use strict';", "'use strict'; globalThis.__moved = null;").replace('function go()', 'globalThis.__moved = MOVED; function go()'), box);
  return box.__moved;
})();

const CHILDREN = {
  '/guide/i130': ['/guide/i130/before-you-file', '/guide/i130/evidence', '/guide/i130/filing', '/guide/i130/while-you-wait', '/guide/i130/rfe',
    '/guide/i130/petitioner-interview', '/guide/i130/mistakes-and-denials'],
  '/guide/nvc': ['/guide/nvc/financial', '/guide/nvc/documents', '/guide/nvc/dq'],
  '/guide/interview': ['/guide/interview/prepare', '/guide/interview/questions', '/guide/interview/on-the-day',
    '/guide/interview/experiences', '/guide/interview/reinterview'],
  '/guide/after-interview': ['/guide/after-interview/221g', '/guide/after-interview/administrative-processing'],
  // /life split on 10 December 2026 (T8)
  '/life': ['/life/first-30-days', '/life/first-year', '/life/tax', '/life/keeping-your-green-card',
    '/life/visiting-the-uk', '/life/citizenship', '/life/community'],
};

test('every moved anchor lands on its new page and has left the overview', () => {
  for (const [parent, map] of Object.entries(MOVED)) {
    const overview = ids(read(fileOf(parent)));
    for (const [id, to] of Object.entries(map)) {
      // A target with its own #anchor keeps it; otherwise the old id comes along.
      const [url, target = id] = to.split('#');
      assert.ok(ids(read(fileOf(url))).has(target), `${url} has #${target}`);
      assert.ok(!overview.has(id), `${parent} no longer has #${id}`);
    }
  }
});

test('the overviews load the redirect before the page draws', () => {
  for (const parent of Object.keys(MOVED)) {
    const html = read(fileOf(parent));
    const at = html.indexOf('/js/moved-anchors.js');
    assert.ok(at > 0 && at < html.indexOf('</head>'), parent);
  }
});

test('each overview lists its child pages in order', () => {
  for (const [parent, kids] of Object.entries(CHILDREN)) {
    const list = read(fileOf(parent)).match(/<section class="stage-pages"[\s\S]*?<\/section>/);
    assert.ok(list, `${parent}: stage-pages list`);
    assert.deepEqual([...list[0].matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]), kids);
  }
});

test('child pages are in the sitemap, the section menu and related tools', () => {
  const sitemap = read('sitemap.xml');
  const { SECTIONS, RELATED_TOOLS } = require('../public/js/section-nav.js');
  const menu = JSON.stringify(SECTIONS);
  for (const kid of Object.values(CHILDREN).flat()) {
    assert.ok(fs.existsSync(path.join(PUBLIC, fileOf(kid))), kid);
    assert.ok(sitemap.includes(`https://www.americanvisaguide.com${kid}<`), `${kid}: sitemap`);
    assert.ok(menu.includes(`"${kid}"`), `${kid}: section menu`);
    assert.ok((RELATED_TOOLS[kid] || []).length, `${kid}: related tools`);
  }
});

test('no page links to a section at its old address', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return e.name === 'pagefind' ? [] : walk(p);
    return /\.(html|js)$/.test(e.name) && e.name !== 'moved-anchors.js' ? [p] : [];
  });
  for (const f of walk(PUBLIC)) {
    const text = fs.readFileSync(f, 'utf8');
    for (const [parent, map] of Object.entries(MOVED)) {
      for (const m of text.matchAll(new RegExp(`${parent.replace(/\//g, '\\/')}(?:\\.html)?#([\\w-]+)`, 'g'))) {
        assert.ok(!(m[1] in map), `${path.relative(PUBLIC, f)} links ${m[0]}`);
      }
    }
  }
});

test('child pages: every same-page link has a target, and footnotes pair up', () => {
  for (const kid of Object.values(CHILDREN).flat()) {
    const html = read(fileOf(kid));
    const here = ids(html);
    for (const m of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(here.has(m[1]), `${kid}: #${m[1]}`);
    const refs = [...html.matchAll(/id="fnref-(\d+)"/g)].map((m) => Number(m[1]));
    const notes = [...html.matchAll(/<li id="fn-(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(notes, [...new Set(refs)].sort((a, b) => a - b), `${kid}: notes match references`);
    assert.deepEqual(notes, notes.map((_, i) => i + 1), `${kid}: notes numbered from 1`);
  }
});

// Guards for the five style decisions in SITE_CONSISTENCY_TASKS.md (D1 to
// D5, agreed 8 December 2026). D1 (which sections take the right rail) is
// tested by section-nav.test.js as each section moves.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const { SECTIONS } = require('../public/js/section-nav.js');

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ['pagefind', '_design-preview'].includes(e.name) ? [] : pages(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}
const urlOf = (file) => ('/' + path.relative(PUBLIC, file).split(path.sep).join('/'))
  .replace(/\.html$/, '').replace(/\/index$/, '') || '/';
const ALL = pages(PUBLIC).map((f) => ({ url: urlOf(f), html: fs.readFileSync(f, 'utf8') }));
const read = (rel) => fs.readFileSync(path.join(PUBLIC, rel), 'utf8');
const strip = (s) => s.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');

// D2: one name per stage on the homepage, /guide, the sidebar and the H1.
const STAGES = [
  ['/guide/i130', 'USCIS / I-130'],
  ['/guide/nvc', 'National Visa Center (NVC)'],
  ['/guide/waiting', 'Waiting for the interview letter'],
  ['/guide/interview-letter', 'Interview letter (IL) received'],
  ['/guide/medical', 'Medical exam'],
  ['/guide/interview', 'Embassy interview'],
  ['/guide/after-interview', 'After the interview'],
  ['/guide/before-you-leave', 'Before you leave the UK'],
  ['/guide/us-entry', 'US entry'],
];

test('D2: each stage has one name on the homepage, /guide, the sidebar and its H1', () => {
  const home = read('index.html');
  const hub = read('guide.html');
  const sidebar = SECTIONS.guide.groups.find((g) => g.heading === 'Stages').links;
  STAGES.forEach(([href, name], i) => {
    const n = i + 1;
    assert.ok(home.includes(`href="${href}"><span class="sr-only">Stage ${n}: </span>${name}</a>`), `home: ${name}`);
    assert.ok(hub.includes(`href="${href}">${name}</a>`), `/guide: ${name}`);
    assert.equal(sidebar.find((l) => l.href === href).text, `${n}: ${name}`, `sidebar: ${name}`);
    const page = read(href.slice(1) + '.html');
    assert.ok(page.includes(`<h1><span class="stage-h1-prefix">Stage ${n}: </span>${name}</h1>`), `H1: ${name}`);
  });
});

// D3: the London notice shows once, on Stages 3, 4, 6 and 7. (The /interview
// hub carried it too until the hub closed on 9 December 2026. Erin took it
// off the medical page, Stage 5, on 20 December 2026.)
test('D3: the live notice mounts once, only on Stages 3, 4, 6 and 7', () => {
  const allowed = ['/guide/waiting', '/guide/interview-letter',
    '/guide/interview', '/guide/after-interview'];
  for (const { url, html } of ALL) {
    const mounts = (html.match(/<div data-live-notice=/g) || []).length;
    if (allowed.includes(url)) {
      assert.equal(mounts, 1, `${url}: one notice`);
      assert.match(html, /\/js\/live-notice\.js\?v=/, `${url}: loads live-notice.js`);
    } else {
      assert.equal(mounts, 0, `${url}: no notice`);
      assert.doesNotMatch(html, /\/js\/live-notice\.js/, `${url}: no unused live-notice.js`);
    }
  }
});

// D4: the survey banner loads on the homepage and /news only.
test('D4: nav.js loads the survey on / and /news only', () => {
  const nav = read('js/nav.js');
  assert.match(nav, /const SURVEY_PAGES = \['\/', '\/index', '\/news'\];/);
  assert.match(nav, /SURVEY_BANNER_SRC && surveyHere &&/);
});

// D5: no em dashes in page text. Data tables may still use one as an
// empty-cell placeholder inside their scripts.
test('D5: no em dashes in page text', () => {
  for (const { url, html } of ALL) {
    const text = strip(html).replace(/<!--[\s\S]*?-->/g, '');
    assert.ok(!/—|&mdash;|&#8212;/.test(text), `${url}: em dash in page text`);
  }
  for (const f of fs.readdirSync(path.join(PUBLIC, 'js'))) {
    if (!f.endsWith('.js')) continue;
    const code = fs.readFileSync(path.join(PUBLIC, 'js', f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.ok(!/['"`][^'"`\n]*—[^'"`\n]*['"`]/.test(code), `js/${f}: em dash in a string`);
  }
});

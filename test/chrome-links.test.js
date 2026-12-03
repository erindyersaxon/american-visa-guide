// Every internal link in the shared site chrome (nav, identity strip and
// footer, all built by public/js/nav.js) must reach a real page. These links
// appear on every page, so one broken href breaks the whole site's footer.
// Vercel serves public/ with cleanUrls: /about/funding is
// public/about/funding.html or public/about/funding/index.html.
// A link with #fragment must also find that id on the target page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const NAV = fs.readFileSync(path.join(PUBLIC, 'js', 'nav.js'), 'utf8');

function internalHrefs(src) {
  const out = new Set();
  for (const m of src.matchAll(/href="(\/[^"]*)"/g)) out.add(m[1]);
  return [...out];
}

function pageFile(urlPath) {
  const clean = urlPath.replace(/\/$/, '') || '/';
  const candidates = clean === '/'
    ? ['index.html']
    : [clean.slice(1), clean.slice(1) + '.html', clean.slice(1) + '/index.html'];
  return candidates
    .map((c) => path.join(PUBLIC, c))
    .find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
}

test('nav.js has internal links to check', () => {
  assert.ok(internalHrefs(NAV).length >= 10);
  for (const href of ['/about/editorial-policy', '/about/corrections', '/about/funding', '/privacy']) {
    assert.ok(internalHrefs(NAV).includes(href), `footer should link ${href}`);
  }
});

for (const href of internalHrefs(NAV)) {
  test(`site chrome link ${href} resolves`, () => {
    const [urlPath, fragment] = href.split('#');
    const file = pageFile(urlPath);
    assert.ok(file, `${urlPath} has no file in public/`);
    if (fragment) {
      const html = fs.readFileSync(file, 'utf8');
      assert.match(html, new RegExp(`id="${fragment}"`), `${path.relative(PUBLIC, file)} has no id="${fragment}"`);
    }
  });
}

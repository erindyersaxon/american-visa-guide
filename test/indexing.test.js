// Search Console coverage checks (added 20 December 2026). A wrong canonical
// tag sends Google to a URL that serves the homepage, and a sitemap entry that
// redirects or carries noindex shows up as "Page with redirect" or
// "Excluded by 'noindex' tag".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const ORIGIN = 'https://www.americanvisaguide.com';
const NOINDEX_OK = new Set(['/404', '/search']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'pagefind') walk(p, out); }
    else if (p.endsWith('.html')) out.push(p);
  }
  return out;
}
const urlOf = (f) => ('/' + path.relative(PUBLIC, f).split(path.sep).join('/').replace(/\.html$/, '')).replace(/\/index$/, '') || '/';
const pages = new Map(walk(PUBLIC).map((f) => [urlOf(f), fs.readFileSync(f, 'utf8')]));
const isNoindex = (h) => /<meta[^>]+name=["']robots["'][^>]*noindex/i.test(h);
const canonicalOf = (h) => (h.match(/<link[^>]+rel=["']canonical["'][^>]*>/i) || [''])[0].match(/href=["']([^"']+)/i)?.[1];
const redirects = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).redirects.map((r) => r.source));
const sitemap = [...fs.readFileSync(path.join(PUBLIC, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => new URL(m[1]).pathname.replace(/(.)\/$/, '$1'));

test('every indexable page has a self-referencing canonical tag', () => {
  for (const [url, html] of pages) {
    if (isNoindex(html) || redirects.has(url)) continue;
    assert.equal(canonicalOf(html), ORIGIN + url, `canonical on ${url}`);
  }
});

test('every sitemap URL is a real, indexable, non-redirecting page', () => {
  for (const url of sitemap) {
    assert.ok(!redirects.has(url), `${url} redirects`);
    assert.ok(pages.has(url), `${url} has no page`);
    assert.ok(!isNoindex(pages.get(url)), `${url} is noindex`);
  }
});

test('every indexable page is in the sitemap', () => {
  const listed = new Set(sitemap);
  for (const [url, html] of pages) {
    if (isNoindex(html) || NOINDEX_OK.has(url) || redirects.has(url)) continue;
    assert.ok(listed.has(url), `${url} missing from sitemap.xml`);
  }
});

// Readers often arrive from a Reddit or Facebook link. Without these tags the
// link shows no picture and a title the other site guesses (added 29 December 2026).
test('every indexable page has a share preview that matches its URL', () => {
  const meta = (h, key) => (h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'i')) || [''])[0].match(/content="([^"]*)"/i)?.[1];
  for (const [url, html] of pages) {
    if (isNoindex(html) || NOINDEX_OK.has(url) || redirects.has(url)) continue;
    for (const key of ['og:title', 'og:description', 'og:type', 'twitter:card', 'twitter:image']) assert.ok(meta(html, key), `${key} missing on ${url}`);
    assert.equal(meta(html, 'og:url'), ORIGIN + url, `og:url on ${url}`);
    const img = meta(html, 'og:image');
    assert.ok(img?.startsWith(ORIGIN + '/'), `og:image on ${url}`);
    assert.ok(fs.existsSync(path.join(PUBLIC, new URL(img).pathname)), `og:image file missing for ${url}`);
  }
});

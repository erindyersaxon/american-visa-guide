// Checks that a screen reader can name every form field and picture, and that
// links known to be dead do not come back. Tags are read one at a time, so
// markup built inside a page's own scripts is checked too.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const pages = fs.readdirSync(PUBLIC, { recursive: true })
  .filter((f) => f.endsWith('.html') && !f.startsWith('pagefind'))
  .map((f) => ({ rel: f, html: fs.readFileSync(path.join(PUBLIC, f), 'utf8') }));

const TAG = /<(\/?)([a-z][a-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
const attr = (attrs, name) => (attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`, 'i')) || [])[1];
const named = (attrs) => Boolean(attr(attrs, 'aria-label') || attr(attrs, 'aria-labelledby'));

// Fields with no name: no aria name, no enclosing label, no label for their id.
function unnamedFields(html) {
  const tags = [...html.matchAll(TAG)];
  const labelled = new Set(tags.filter((t) => t[2].toLowerCase() === 'label' && !t[1]).map((t) => attr(t[3], 'for')).filter(Boolean));
  const bad = [];
  let inLabel = 0;
  for (const [whole, closing, rawName, attrs] of tags) {
    const name = rawName.toLowerCase();
    if (name === 'label') inLabel = Math.max(0, inLabel + (closing ? -1 : 1));
    if (closing || !['input', 'select', 'textarea'].includes(name)) continue;
    if (/^(hidden|submit|button|reset)$/.test(attr(attrs, 'type') || '')) continue;
    if (!inLabel && !named(attrs) && !labelled.has(attr(attrs, 'id'))) bad.push(whole.slice(0, 120));
  }
  return bad;
}

const unnamedImages = (html) => [...html.matchAll(TAG)]
  .filter(([, closing, name, attrs]) => !closing && name.toLowerCase() === 'svg' && attr(attrs, 'role') === 'img' && !named(attrs))
  .map(([whole]) => whole.slice(0, 120));

test('the checks catch what they are for', () => {
  assert.equal(unnamedFields('<label>Name</label><input type="text">').length, 1);
  assert.equal(unnamedFields('<label for="n">Name</label><input id="n" type="text">').length, 0);
  assert.equal(unnamedFields('<label><input type="radio"> Yes</label><select></select>').length, 1);
  assert.equal(unnamedFields('<input type="text" placeholder="City">').length, 1);
  assert.equal(unnamedImages('<svg role="img" viewBox="0 0 1 1">').length, 1);
  assert.equal(unnamedImages('<svg role="img" aria-label="Chart">').length, 0);
});

test('every form field has a name', () => {
  const bad = pages.flatMap((p) => unnamedFields(p.html).map((f) => `${p.rel}: ${f}`));
  assert.deepEqual(bad, []);
});

test('every drawing marked as an image has a name', () => {
  const bad = pages.flatMap((p) => unnamedImages(p.html).map((f) => `${p.rel}: ${f}`));
  assert.deepEqual(bad, []);
});

// Addresses that returned 404 on 22 December 2026, after the site moved them.
const GONE = [
  'uscode.house.gov/view.xhtml', // use www.govinfo.gov/link/uscode/<title>/<section>
  'www.aila.org/find-an-immigration-lawyer', // use ailalawyer.com
  'www.uscis.gov/accommodations"', // use /about-us/disability-accommodations-for-the-public
  'www.uscis.gov/feeschedule', // use /g-1055
  'www.uscis.gov/n-445"',
  'www.uscis.gov/new-us-citizens',
  'www.uscis.gov/scams-fraud-and-misconduct/avoid-scams', // use /avoid-scams
];

test('no page links to an address known to be dead', () => {
  const bad = pages.flatMap((p) => GONE.filter((u) => p.html.includes(`href="https://${u}`)).map((u) => `${p.rel}: ${u}`));
  assert.deepEqual(bad, []);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Every guide, public charge and naturalization page says when it
// last changed, and when it was last checked against sources if it has been.
const PUB = path.join(__dirname, '..', 'public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});
const SECTIONS = ['guide', 'public-charge', 'naturalization']; // /interview closed 9 December 2026
const pages = SECTIONS.flatMap((s) => [path.join(PUB, `${s}.html`), ...walk(path.join(PUB, s))]);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dmy = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

for (const f of pages) {
  const rel = path.relative(PUB, f);
  test(`${rel} carries its dates under the h1`, () => {
    const html = fs.readFileSync(f, 'utf8');
    const line = html.match(/<\/h1>\s*<p class="page-dates">([\s\S]*?)<\/p>/);
    assert.ok(line, 'a page-dates line straight after the h1');
    const updated = line[1].match(/Last updated <time datetime="(\d{4}-\d{2}-\d{2})">([^<]+)<\/time>/);
    assert.ok(updated, 'Last updated with a machine-readable date');
    assert.equal(updated[2], dmy(updated[1]));
    const reviewed = line[1].match(/Last reviewed <time datetime="(\d{4}-\d{2}-\d{2})">([^<]+)<\/time>/);
    if (reviewed) {
      assert.equal(reviewed[2], dmy(reviewed[1]));
      assert.ok(reviewed[1] <= updated[1], 'reviewed on or before the last update');
    }
    if (/What changed/.test(line[1])) assert.match(html, /id="page-history"/, 'What changed points at the page history');
  });
}

test('every page-dates line says it is not legal advice', () => {
  for (const f of walk(PUB)) {
    const line = fs.readFileSync(f, 'utf8').match(/<p class="page-dates">([\s\S]*?)<\/p>/);
    if (line) assert.match(line[1], /General information, not legal advice$/, path.relative(PUB, f));
  }
});

test('every source badge names its kind in words', () => {
  const KINDS = ['Official', 'Community', 'Press', 'Organization', 'My analysis'];
  for (const f of walk(PUB)) {
    const html = fs.readFileSync(f, 'utf8');
    for (const m of html.matchAll(/<span class="src__kind[^"]*">([^<]*)<\/span>/g))
      assert.ok(KINDS.includes(m[1]), `${path.relative(PUB, f)}: ${m[1]}`);
    assert.doesNotMatch(html, /<a [^>]*>\[[^\]<]{2,120}\]<\/a>/, `${path.relative(PUB, f)}: bracketed citation left`);
  }
});

// A label above the h1 belongs only on numbered stage pages ("Stage 2 of 9"),
// the 404 page, and the relationship-evidence examples, which say they are examples.
test('no label sits above an article heading', () => {
  for (const f of walk(PUB)) {
    const rel = path.relative(PUB, f);
    if (/^pagefind\//.test(rel) || rel === '404.html' || /relationship-evidence\/.*example/.test(rel)) continue;
    const html = fs.readFileSync(f, 'utf8');
    const m = html.match(/<(p|div) class="([^"]*eyebrow[^"]*)"[^>]*>[^<]*<\/\1>\s*<h1/);
    if (m) assert.match(m[2], /^stage-eyebrow$/, `${rel}: ${m[2]}`);
  }
});

test('every page history is one closed fold', () => {
  for (const f of walk(PUB)) {
    const html = fs.readFileSync(f, 'utf8'), rel = path.relative(PUB, f);
    const folds = [...html.matchAll(/<details class="page-history[^"]*" id="(?:page|overview|evidence|sponsors|template|parents|questions)-history">\s*<summary[^>]*>Page history<\/summary>/g)];
    assert.ok(folds.length <= 1, `${rel} has one history`);
    if (/id="(?:page|overview|evidence|sponsors|template|parents|questions)-history"/.test(html)) assert.equal(folds.length, 1, `${rel} folds its history`);
    assert.doesNotMatch(html, /<p\b[^>]*>\s*Page history:/, `${rel} has a history outside the fold`);
  }
});

// One paragraph for each dated entry. A date inside a citation, such as
// "(D.D.C. 7 December 2026)", is not an entry.
const ENTRY = /[.!?)>\u201d;]\s+(?:(?:Later on|Updated|On|Also on|Corrected|Reviewed|Reviewed again|Earlier on|Added) )?\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d\b/;
test('each dated entry in a page history has its own line', () => {
  for (const f of walk(PUB)) {
    const fold = fs.readFileSync(f, 'utf8').match(/<details class="page-history[\s\S]*?<\/details>/);
    if (!fold) continue;
    for (const [, body] of fold[0].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      const hit = body.replace(/\([^)]*\)/g, '()').match(ENTRY);
      assert.equal(hit, null, `${path.relative(PUB, f)}: "${hit && hit[0]}" starts a second entry in one paragraph`);
    }
  }
});

test('page history entries run newest first', () => {
  for (const f of walk(PUB)) {
    const fold = fs.readFileSync(f, 'utf8').match(/<details class="page-history[\s\S]*?<\/details>/);
    if (!fold) continue;
    let last = Infinity;
    for (const [, body] of fold[0].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      const day = body.slice(0, 70).match(/\d{1,2} [A-Z][a-z]+ 20\d\d/);
      if (!day) continue; // a subheading, such as "Earlier changes to the overview"
      const time = Date.parse(`${day[0]} UTC`);
      assert.ok(time <= last, `${path.relative(PUB, f)}: the entry for ${day[0]} sits under an older one`);
      last = time;
    }
  }
});

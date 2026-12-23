// Each naturalization PDF must show the same review and update dates as its web page.
// If this fails, rerun scripts/build-naturalization-printables.js and commit the PDFs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const PAIRS = [
  ['naturalization/checklist.html', 'naturalization-checklist.pdf'],
  ['naturalization/test.html', 'naturalization-civics-flashcards.pdf'],
  ['naturalization/english-test.html', 'naturalization-english-flashcards.pdf'],
];

for (const [page, pdf] of PAIRS) {
  test(`${pdf} shows the dates on ${page}`, () => {
    const html = fs.readFileSync(path.join(PUBLIC, page), 'utf8');
    const date = label => {
      const m = html.match(new RegExp(label + ' <time datetime="[^"]+">([^<]+)</time>'));
      assert.ok(m, `${label} date not found in ${page}`);
      return m[1];
    };
    // The build script puts both dates in the PDF title, which is stored as plain text.
    const raw = fs.readFileSync(path.join(PUBLIC, 'downloads', pdf), 'latin1');
    const want = `Last reviewed ${date('Last reviewed')}, Last updated ${date('Last updated')}`;
    assert.ok(raw.includes(want), `${pdf} should say "${want}". Rerun scripts/build-naturalization-printables.js`);
  });
}

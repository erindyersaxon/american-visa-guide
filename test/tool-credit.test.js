// Every checklist and worksheet names the site and Ko-fi in words, so the
// credit survives printing, PDFs and saved copies where links don't work.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const PAGES = ['master-checklist', 'checklist-i130', 'checklist-nvc', 'checklist-medical', 'checklist-interview',
  'checklist-binder', 'worksheet-ds260', 'worksheet-i864', 'process-summary'];

for (const p of PAGES) {
  test(`${p} carries its credit on screen and on paper`, () => {
    const html = read(`tools/${p}.html`);
    const credit = html.match(/<p class="tool-credit[^"]*">.*?<\/p>/)[0];
    const support = html.match(/<p class="tool-support[^"]*">.*?<\/p>/)[0];
    assert.ok(credit.includes(`>americanvisaguide.com/tools/${p}</a>`));
    assert.ok(support.includes('>ko-fi.com/erinsaidwhat</a>'));
    for (const line of [credit, support]) assert.doesNotMatch(line.match(/^<p[^>]*>/)[0], /no-print/);
  });
}

test('the copy buttons add the credit', () => {
  for (const f of ['js/checklist.js', 'tools/worksheet-ds260.html', 'tools/worksheet-i864.html']) {
    const js = read(f);
    assert.match(js, /From American Visa Guide: americanvisaguide\.com/, f);
    assert.match(js, /chip in on Ko-fi: ko-fi\.com\/erinsaidwhat/, f);
  }
});

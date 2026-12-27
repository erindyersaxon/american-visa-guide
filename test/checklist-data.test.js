// Guard for the master checklist data (public/js/checklist-data.js): the one
// list of documents behind the master checklist, the stage checklists and the
// master workbook (docs/superpowers/specs/2026-11-16-master-workbook-design.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const { AVG_DOCS, needOf } = require('../public/js/checklist-data.js');

const STAGES = [['i130', 'I-130'], ['nvc', 'NVC'], ['medical', 'Medical'], ['interview', 'Interview'], ['move', 'Move']];

test('stages lists the five stages in order', () => {
  assert.deepEqual(AVG_DOCS.stages, STAGES);
});

test('needOf treats a missing stage as no', () => {
  assert.equal(needOf({ need: { i130: 'yes' } }, 'move'), 'no');
  assert.equal(needOf({ need: { move: 'cond' } }, 'move'), 'cond');
});

test("every doc's need uses known stages and values", () => {
  const keys = new Set(STAGES.map(s => s[0]));
  for (const d of AVG_DOCS.docs) {
    for (const [stage, value] of Object.entries(d.need)) {
      assert.ok(keys.has(stage), `${d.key}: unknown stage ${stage}`);
      assert.ok(['yes', 'cond', 'no'].includes(value), `${d.key}: ${stage}=${value}`);
    }
  }
});

test('the master checklist labels every stage on phones', () => {
  // The rules moved from the page into css/master-checklist.css on 10 December 2026 (T7).
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public/css/master-checklist.css'), 'utf8');
  AVG_DOCS.stages.forEach(([, label], i) => {
    assert.match(html, new RegExp(`td:nth-child\\(${i + 2}\\)::before \\{ content: "${label}"; \\}`), label);
  });
  assert.match(html, new RegExp(`grid-template-columns: repeat\\(${AVG_DOCS.stages.length}, 1fr\\)`));
});

const MOVING = ['move-immigrant-fee', 'move-dog-receipt', 'move-driving-record', 'move-prescriptions',
  'move-records', 'move-school-records', 'move-inventory'];

test('moving group has the seven moving documents', () => {
  assert.ok(AVG_DOCS.groups.some(g => g.key === 'moving'), 'group moving');
  for (const key of MOVING) {
    const d = AVG_DOCS.docs.find(x => x.key === key);
    assert.ok(d, key);
    assert.equal(d.group, 'moving', key);
    assert.notEqual(needOf(d, 'move'), 'no', key);
  }
});

test('every stage checklist checkbox sits in its own checklist item', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dir = path.join(__dirname, '..', 'public/tools');
  for (const f of fs.readdirSync(dir).filter(n => /^checklist-.*\.html$/.test(n))) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    const ids = [...html.matchAll(/<input type="checkbox" id="([^"]+)"/g)].map(m => m[1]);
    for (const id of ids) {
      const re = new RegExp(`<div class="(?:checklist|content)-item"(?: data-doc-item="${id}")? data-item-id="${id}">\\s*<input type="checkbox" id="${id}"`);
      assert.match(html, re, `${f}: ${id}`);
    }
  }
});

// The rows used to be empty until checklist-data.js filled them, which pushed
// the page down while people were reading (26 December 2026).
const STAGE_LISTS = ['binder', 'i130', 'interview', 'medical', 'nvc'];
const readTool = name => require('node:fs').readFileSync(
  require('node:path').join(__dirname, '..', 'public/tools', `checklist-${name}.html`), 'utf8');

test('document rows are in the page and match the master list', async () => {
  const { fillRows } = await import('../scripts/fill-checklists.mjs');
  for (const name of STAGE_LISTS) {
    const html = readTool(name);
    assert.ok(html.includes('data-doc-item='), name);
    assert.doesNotMatch(html, /<div[^>]*data-doc-item="[^"]*"[^>]*><\/div>/, `${name}: empty row`);
    assert.ok(fillRows(html) === html, `${name}: rows differ from checklist-data.js, run npm run build:checklists`);
  }
});

test('fillRows updates a changed label and rejects an unknown document', async () => {
  const { fillRows } = await import('../scripts/fill-checklists.mjs');
  const html = readTool('nvc');
  const label = /(<label for="nvc-8">)[\s\S]*?(<\/label>)/;
  assert.match(html, label);
  assert.ok(fillRows(html.replace(label, '$1old wording$2')) === html);
  assert.throws(() => fillRows('<div class="checklist-item" data-doc-item="nope"></div>'), /nope/);
});

test('stage checklists do not load the script that fills the master checklist', () => {
  for (const name of STAGE_LISTS) assert.doesNotMatch(readTool(name), /checklist-data\.js/, name);
});

test('a click anywhere on a checklist row reaches its label', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public/css/checklists.css'), 'utf8');
  assert.match(css, /:is\(\.checklist-item, \.content-item\) > label::before \{[^}]*position: absolute;[^}]*inset: 0;[^}]*z-index: -1;/);
});

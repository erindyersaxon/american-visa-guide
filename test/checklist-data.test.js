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
      const re = new RegExp(`<div class="checklist-item" data-item-id="${id}">\\s*<input type="checkbox" id="${id}"`);
      assert.match(html, re, `${f}: ${id}`);
    }
  }
});

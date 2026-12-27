// Writes the document rows of the five stage checklists from the master
// document list (public/js/checklist-data.js), so they are in the page when it
// loads. Run `npm run build:checklists` after changing a document there.
// test/checklist-data.test.js fails if a page and the list differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { AVG_DOCS } = createRequire(import.meta.url)('../public/js/checklist-data.js');
const labels = new Map(AVG_DOCS.docs.flatMap(d => d.items.map(it => [it.id, it.label])));

const ROW = /^([ \t]*)<div class="((?:checklist|content)-item)" data-doc-item="([^"]+)"[^>]*>[\s\S]*?<\/div>/gm;

export function fillRows(html) {
  return html.replace(ROW, (_, indent, cls, id) => {
    const label = labels.get(id);
    if (label === undefined) throw new Error(`No master document item for ${id}`);
    if (/<\/?div/.test(label)) throw new Error(`${id}: a label cannot contain a div`);
    return `${indent}<div class="${cls}" data-doc-item="${id}" data-item-id="${id}">\n` +
      `${indent}  <input type="checkbox" id="${id}" />\n` +
      `${indent}  <label for="${id}">${label}</label>\n` +
      `${indent}</div>`;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of ['binder', 'i130', 'interview', 'medical', 'nvc']) {
    const file = fileURLToPath(new URL(`../public/tools/checklist-${name}.html`, import.meta.url));
    const before = readFileSync(file, 'utf8');
    const after = fillRows(before);
    if (after !== before) writeFileSync(file, after);
    console.log(`checklist-${name}: ${after === before ? 'already up to date' : 'updated'}`);
  }
}

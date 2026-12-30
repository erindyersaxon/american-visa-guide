// Writes the glossary into public/glossary.html and the tables of the master
// checklist into public/tools/master-checklist.html, so they are in the page
// when it loads. The words and the markup both come from public/js/glossary.js
// and public/js/checklist-data.js. Run `npm run build:lists` after changing
// either; test/lists-in-page.test.js fails if a page and its list differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const file = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const run = (js, document) => vm.runInNewContext(js, { document, window: { location: { hash: '' } }, NodeFilter: {} }, { timeout: 5000 });

function between(html, name, content) {
  const rx = new RegExp(`(<!-- ${name}: [^>]*-->)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!rx.test(html)) throw new Error(`The "${name}" markers are missing`);
  return html.replace(rx, (_, a, b) => `${a}\n${content}\n${b}`);
}

// Each script draws into a stand-in page that keeps what it is given.
export function fillGlossary(html, js) {
  const style = {};
  const list = { getAttribute: () => 'all' };
  run(js, {
    readyState: 'complete', body: {}, getElementById: () => null,
    querySelector: () => ({ textContent: '' }), querySelectorAll: () => [list],
    createElement: () => style, head: { appendChild() {} },
    createTreeWalker: () => ({ nextNode: () => false }),
  });
  const out = between(html, 'glossary style', `<style id="${style.id}">${style.textContent}</style>`);
  return between(out, 'glossary list', list.outerHTML.replace(/<li /g, '\n<li '));
}

export function fillMaster(html, js) {
  const box = {};
  run(js, { getElementById: (id) => (id === 'master-docs' ? box : null) });
  return between(html, 'master list', box.innerHTML.replace(/<(h2|table|tr)\b/g, '\n<$1').trim());
}

export const LISTS = [
  ['glossary.html', 'js/glossary.js', fillGlossary],
  ['tools/master-checklist.html', 'js/checklist-data.js', fillMaster],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [page, js, fill] of LISTS) {
    const before = readFileSync(file(page), 'utf8');
    const after = fill(before, readFileSync(file(js), 'utf8'));
    if (after !== before) writeFileSync(file(page), after);
    console.log(`${page}: ${after === before ? 'already up to date' : 'updated'}`);
  }
}

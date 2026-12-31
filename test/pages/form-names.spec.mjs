// Form names such as I-130 stay on one line on every page. nav.js marks them.
import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));
const PAGES = readdirSync(PUBLIC, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('pagefind'))
  .map((f) => `/${f.replace(/(^|\/)index\.html$|\.html$/, '$1')}`).sort();
const PARTS = 6;

let site;
test.beforeAll(async () => { site = await startServer(); });
test.afterAll(async () => { await site.close(); });

const localOnly = (page) => page.route('**/*', (r) => (r.request().url().startsWith(site.url) ? r.continue() : r.abort()));

for (let part = 0; part < PARTS; part++) {
  test(`no form name can split, pages ${part + 1} of ${PARTS}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'phone', 'The rule is the same at every width');
    test.setTimeout(90_000);
    await localOnly(page);
    const canSplit = [];
    for (const path of PAGES.filter((_, i) => i % PARTS === part)) {
      await page.goto(site.url + path);
      canSplit.push(...await page.evaluate((at) => {
        const found = new Set();
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node; (node = walk.nextNode());) {
          const el = node.parentElement;
          if (!/\b[A-Z]{1,3}-\d/.test(node.data) || el.closest('script, style, noscript, template, textarea, select, svg, code, pre')) continue;
          if (getComputedStyle(el).whiteSpace !== 'nowrap') found.add(`${at}: ${node.data.trim().slice(0, 60)}`);
        }
        return [...found];
      }, path));
    }
    expect(canSplit).toEqual([]);
  });
}

test('text a script adds later is covered, and the words stay the same', async ({ page }) => {
  await localOnly(page);
  await page.goto(`${site.url}/guide`);
  const result = await page.evaluate(async () => {
    const add = (style, html) => { const el = document.createElement('p'); el.style.cssText = style; el.innerHTML = html; document.querySelector('main').append(el); return el; };
    const text = add('', 'File the I-130 and I-130A, not the I-864EZ, then the DS-260.');
    const row = add('display: flex; gap: 40px', 'Read the I-864 page');
    await new Promise((r) => setTimeout(r, 50));
    return { text: text.textContent, forms: [...text.children].map((e) => e.textContent), parts: row.childNodes.length };
  });
  expect(result.text).toBe('File the I-130 and I-130A, not the I-864EZ, then the DS-260.');
  expect(result.forms).toEqual(['I-130', 'I-130A', 'I-864EZ', 'DS-260']);
  // In a flex row each child is spaced apart, so the sentence must stay one child.
  expect(result.parts).toBe(1);
});

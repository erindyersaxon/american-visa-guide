// The section menu that section-nav.js draws: a rail on wide screens, a fold on phones.
import { test, expect } from '@playwright/test';
import { startServer } from './server.mjs';

let site;
test.beforeAll(async () => { site = await startServer(); });
test.afterAll(async () => { await site.close(); });

for (const path of ['/guide/nvc', '/naturalization/checklist', '/tools/checklist-i130', '/public-charge/sponsors', '/data/2026-review']) {
  test(`${path}: a form name in the menu never splits across two lines`, async ({ page }) => {
    await page.route('**/*', (r) => (r.request().url().startsWith(site.url) ? r.continue() : r.abort()));
    await page.goto(site.url + path);
    await expect(page.locator('.snav-fold')).toContainText(/[IN]-\d{3}/);
    const canSplit = await page.locator('.snav-rail, .snav-fold').evaluateAll((menus) => menus.flatMap((menu) => {
      const found = [];
      const walk = document.createTreeWalker(menu, NodeFilter.SHOW_TEXT);
      for (let node; (node = walk.nextNode());) {
        if (/\b[A-Z]{1,3}-\d/.test(node.data) && getComputedStyle(node.parentElement).whiteSpace !== 'nowrap') found.push(node.data);
      }
      return found;
    }));
    expect(canSplit).toEqual([]);
  });
}

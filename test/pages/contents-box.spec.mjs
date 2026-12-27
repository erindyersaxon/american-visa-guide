// The "On this page" boxes written into the pages by scripts/fill-contents.mjs
// have to match what section-nav.js would draw from the page's headings.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PAGES, drawnBox, fileOf, withBox } from '../../scripts/fill-contents.mjs';
import { startServer } from './server.mjs';

let server;
test.beforeAll(async () => { server = await startServer(); });
test.afterAll(async () => { await server.close(); });

for (const path of PAGES) {
  test(`${path} has the current contents box`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'the box shows on phones');
    const html = readFileSync(fileOf(path), 'utf8');
    expect(withBox(html, await drawnBox(page, server.url, path)) === html, 'run npm run build:contents').toBe(true);
    await page.unrouteAll();
    await page.goto(server.url + path);
    await expect(page.locator('.contents-fab')).toBeAttached();
    await expect(page.locator('main nav.toc')).toHaveCount(1);
    const links = await page.locator('nav.toc--auto a').evaluateAll((as) => as.filter((a) => !document.getElementById(a.hash.slice(1))).map((a) => a.hash));
    expect(links).toEqual([]);
  });
}

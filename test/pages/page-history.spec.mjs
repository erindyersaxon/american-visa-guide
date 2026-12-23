// The page history starts closed, and "What changed" under the title opens it.
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

for (const path of ['/guide/nvc', '/data/interviews', '/tools/interview-dates']) {
  test(`${path} opens its history from "What changed"`, async ({ page, site }) => {
    await page.route((url) => url.origin !== site, (route) => route.abort());
    await page.addInitScript(() => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt: new Date().toISOString() })));
    await page.goto(site + path);
    const history = page.locator('details.page-history');
    await expect(history).not.toHaveAttribute('open');
    for (let i = 0; i < 2; i += 1) { // the second click has the same address, so no hashchange
      await page.getByRole('link', { name: 'What changed' }).click();
      await expect(history).toHaveAttribute('open');
      await expect(history.locator('p').first()).toBeInViewport();
      await history.evaluate((el) => { el.open = false; });
    }
  });
}

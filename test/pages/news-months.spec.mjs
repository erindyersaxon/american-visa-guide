import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

test.beforeEach(async ({ page, site }) => {
  await page.route((url) => url.origin !== site, (route) => route.abort());
});

// /news keeps the ten newest stories. Links people saved to older ones, and to
// a month, must still open the story.
for (const [from, to] of [
  ['/news#clinic-vacated', /\/news\/2026-08#clinic-vacated$/],
  ['/news#hiring-freeze-2025-01', /\/news\/earlier#hiring-freeze-2025-01$/],
  ['/news#month-2026-11', /\/news\/2026-11#month-2026-11$/],
]) {
  test(`${from} opens the story on its month page`, async ({ page, site }) => {
    await page.goto(site + from);
    await expect(page).toHaveURL(to);
    await expect(page.locator(`[id="${from.split('#')[1]}"]`)).toBeInViewport();
  });
}

test('other links on /news stay on /news', async ({ page, site }) => {
  for (const hash of ['#page-history', '#no-such-story', '#month-2020-01']) {
    await page.goto(`${site}/news${hash}`);
    await page.waitForLoadState('load');
    expect(new URL(page.url()).pathname).toBe('/news');
  }
});

test('the filters work on a month page', async ({ page, site }) => {
  await page.goto(site + '/news/2026-12');
  const shown = page.locator('.news-item:visible');
  const all = await shown.count();
  await page.getByRole('button', { name: 'Community' }).click();
  expect(await shown.count()).toBeLessThan(all);
  await expect(shown.first()).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every month is one link away', async ({ page, site }) => {
    await page.goto(site + '/news');
    await page.locator('#news-by-month a', { hasText: 'August 2026' }).click();
    await expect(page.locator('h1')).toHaveText('Embassy and visa news, August 2026');
  });
});

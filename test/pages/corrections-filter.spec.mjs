// The corrections log has well over a hundred entries. A reader can keep only
// the ones about one part of the site, or the ones with a word in them.
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

test.beforeEach(async ({ page, site }) => {
  await page.route((url) => url.origin !== site, (route) => route.abort());
  await page.addInitScript(() => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt: new Date().toISOString() })));
  await page.goto(site + '/about/corrections');
});

const shown = (page) => page.locator('.correction:visible');

test('every correction shows until a reader filters', async ({ page }) => {
  const all = await page.locator('.correction').count();
  await expect(shown(page)).toHaveCount(all);
  await expect(page.getByRole('status')).toHaveText(`Showing all ${all} corrections.`);
});

test('a section keeps only the corrections to its pages', async ({ page }) => {
  await page.getByLabel('Part of the site').selectOption({ label: 'Naturalization' });
  const n = await shown(page).count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(await page.locator('.correction').count());
  for (const meta of await shown(page).locator('.correction__meta').all()) expect(await meta.innerHTML()).toContain('href="/naturalization');
  await expect(page.getByRole('status')).toContainText(`Showing ${n} of`);
});

test('a correction to pages in two sections shows under both', async ({ page }) => {
  const entry = page.locator('#c-2026-12-29-isa-joint-return');
  for (const label of ['Guide', 'Life in the USA']) {
    await page.getByLabel('Part of the site').selectOption({ label });
    await expect(entry).toBeVisible();
  }
});

test('a search finds words in any order, whatever their capitals', async ({ page }) => {
  await page.getByLabel('Search corrections').fill('police ACRO');
  await expect(page.locator('#c-2026-12-30-acro-post')).toBeVisible();
  await expect(page.locator('#c-2026-12-29-voluntary-ni')).toBeHidden();
  await page.getByLabel('Search corrections').fill('zzzz');
  await expect(shown(page)).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('No corrections match. Try another word, or choose all sections.');
});

test('a link to one correction works even when the filter hides it', async ({ page }) => {
  await page.getByLabel('Search corrections').fill('zzzz');
  await page.evaluate(() => { location.hash = '#c-2026-12-30-acro-post'; });
  await expect(page.locator('#c-2026-12-30-acro-post')).toBeInViewport();
});

test('every correction names a page, so no section misses one', async ({ page }) => {
  const labels = await page.getByLabel('Part of the site').locator('option').allTextContents();
  const seen = new Set();
  for (const label of labels.slice(1)) {
    await page.getByLabel('Part of the site').selectOption({ label });
    for (const id of await page.locator('.correction').evaluateAll((all) => all.filter((e) => !e.hidden).map((e) => e.id))) seen.add(id);
  }
  expect(seen.size).toBe(await page.locator('.correction').count());
});

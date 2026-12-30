// The cookie banner once covered 44% of a phone screen (now under 24%), and "Check my dates"
// did nothing visible (both fixed 29 December 2026).
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

test.beforeEach(async ({ page, site }) => {
  await page.route((url) => url.origin !== site, (route) => route.abort());
});

test('the cookie banner leaves most of the screen free', async ({ page, site }) => {
  await page.goto(site + '/');
  const banner = page.locator('.avg-consent');
  await expect(banner).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // On a desktop screen the banner is a small box, so only phones have a limit.
  const { width, height } = page.viewportSize();
  if (width <= 600) expect((await banner.boundingBox()).height / height, 'share of the screen the banner covers').toBeLessThan(0.24);
  // Saying no has to be as easy as saying yes.
  const [no, yes] = await Promise.all(['No thanks', "Yes, that's fine"].map((name) => page.getByRole('button', { name }).boundingBox()));
  expect(Math.abs(no.width - yes.width)).toBeLessThan(2);
  expect(no.y).toBe(yes.y);
  expect(no.height).toBeGreaterThanOrEqual(44);
});

test('"Check my dates" asks for a missing date, then shows the results', async ({ page, site }) => {
  await page.addInitScript(() => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt: new Date().toISOString() })));
  await page.goto(site + '/tools/interview-dates');
  const button = page.getByRole('button', { name: 'Check my dates' });
  const interview = page.getByLabel('Interview date');
  const error = page.locator('#d-interview-error');

  await expect(error).toBeHidden();
  await button.click();
  await expect(error).toBeVisible();
  await expect(interview).toBeFocused();
  await expect(interview).toHaveAttribute('aria-invalid', 'true');

  await interview.fill('2027-02-10');
  await expect(error).toBeHidden();
  await button.click();
  await expect(page.locator('#results-title')).toBeFocused();
  await expect(page.locator('#d-results')).toContainText('Public charge statement');
  await expect(page.locator('#d-results li').first()).toBeInViewport();

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(error).toBeHidden();
  // The 221(g) deadline can be checked without an interview date.
  await page.getByLabel(/221\(g\) sheet/).fill('2026-12-01');
  await button.click();
  await expect(error).toBeHidden();
  await expect(page.locator('#results-title')).toBeFocused();
});

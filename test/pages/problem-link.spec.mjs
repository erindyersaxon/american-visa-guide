// "Something wrong on this page?" at the foot of a page opens an email that already names the page.
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});
const open = async (page, site, path) => {
  await page.route((url) => url.origin !== site, (route) => route.abort());
  await page.addInitScript(() => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt: new Date().toISOString() })));
  await page.goto(site + path);
  await expect(page.locator('.avg-footer')).toBeAttached();
};

for (const [path, name, address] of [
  ['/guide/waiting?case=LND123#il-drops', 'Stage 3: Waiting for the interview letter', '/guide/waiting'],
  ['/', 'Homepage', '/'],
  ['/public-charge/questions', 'Questions to rehearse', '/public-charge/questions'], // no page history, has previous and next links
  ['/tools/green-sheet', 'What does my green sheet need?', '/tools/green-sheet'],
  ['/tools/i864-household', 'Who counts in your household? What income do you need?', '/tools/i864-household'],
]) {
  test(`${path} offers an email that names the page`, async ({ page, site }) => {
    await open(page, site, path);
    const fold = page.locator('main details.page-problem');
    await expect(fold).toHaveCount(1);
    await expect(fold).not.toHaveAttribute('open');
    await fold.locator('summary').click();
    const link = fold.getByRole('link', { name: 'Email me about this page' });
    await expect(link).toBeVisible();

    const href = await link.getAttribute('href');
    expect(href).toMatch(/^mailto:AmericanVisaGuideInfo@gmail\.com\?subject=/);
    expect(href).not.toContain('+'); // mail apps show a plus sign, not a space
    const part = (key) => decodeURIComponent(href.match(new RegExp(`[?&]${key}=([^&]*)`))[1]);
    expect(part('subject')).toBe(`Something wrong: ${name}`);
    expect(part('body').split('\r\n')[0]).toBe(`Page: https://www.americanvisaguide.com${address}`); // no search or case details
    expect(part('body')).toContain('What looks wrong:');

    await page.emulateMedia({ media: 'print' });
    await expect(fold).toBeHidden();
  });
}

test('it follows the page history, and stays above previous and next', async ({ page, site }) => {
  await open(page, site, '/guide/waiting');
  await expect(page.locator('details.page-history + details.page-problem')).toHaveCount(1);
  await open(page, site, '/public-charge/questions');
  await expect(page.locator('details.page-problem ~ .stage-prevnext')).toHaveCount(1);
});

for (const path of ['/search', '/404']) {
  test(`${path} has no problem link`, async ({ page, site }) => {
    await open(page, site, path);
    await expect(page.locator('details.page-problem')).toHaveCount(0);
  });
}

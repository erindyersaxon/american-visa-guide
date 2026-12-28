// The Copy credit buttons and download links on /data/2026-review.
import { test, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const CREDIT = 'Chart: American Visa Guide, https://www.americanvisaguide.com/data/2026-review (CC BY 4.0)';
let site;
test.beforeAll(async () => { site = await startServer(); });
test.afterAll(async () => { await site.close(); });

async function open(page, path = '/data/2026-review') {
  await page.addInitScript(() => localStorage.setItem('avg-consent', 'rejected'));
  await page.route('**/*', (r) => (r.request().url().startsWith(site.url) ? r.continue() : r.abort()));
  await page.goto(site.url + path);
}

test('Copy credit puts the credit on the clipboard and says so', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: site.url });
  await open(page);
  const chart = page.locator('#chart-timeline');
  await chart.getByRole('button', { name: /^Copy credit/ }).click();
  await expect(chart.getByRole('status')).toHaveText('Credit copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(CREDIT);
});

test('if the browser refuses to copy, the credit is shown and selected', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }); });
  await open(page);
  const chart = page.locator('#chart-timeline');
  await chart.getByRole('button', { name: /^Copy credit/ }).click();
  await expect(chart.getByRole('status')).toContainText('Copy this credit');
  await expect(chart.getByText(CREDIT)).toBeVisible();
  expect(await page.evaluate(() => getSelection().toString())).toBe(CREDIT);
});

test('without JavaScript every chart and download still shows, and no dead button does', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.route('**/*', (r) => (r.request().url().startsWith(site.url) ? r.continue() : r.abort()));
  await page.goto(`${site.url}/data/2026-review`);
  await expect(page.locator('figure .rd-plot')).toHaveCount(6);
  for (const plot of await page.locator('figure .rd-plot').all()) await expect(plot).toBeVisible();
  for (const link of await page.locator('figure a[download]').all()) await expect(link).toBeVisible();
  await expect(page.locator('figure a[download]')).toHaveCount(6);
  await expect(page.locator('[data-credit]:visible')).toHaveCount(0);
  await context.close();
});

test('no table column is cut off', async ({ page }) => {
  await open(page);
  const cut = await page.locator('.roundup .table-card').evaluateAll((els) => els.filter((e) => {
    const box = e.getBoundingClientRect();
    return e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll('th, td')].some((c) => c.getBoundingClientRect().right > box.right + 1);
  }).length);
  expect(cut).toBe(0);
});

// The terms box and /glossary are both written by glossary.js. This checks that
// no form name can wrap, so it holds at every screen width. The section menu
// (.snav-fold) is the site's own and is left out.
for (const path of ['/data/2026-review', '/glossary']) {
  test(`${path}: a form name like I-130 never splits across two lines`, async ({ page }) => {
    await open(page, path);
    await expect(page.locator('main .glossary')).toContainText('DS-260');
    const canSplit = await page.locator('main').evaluate((main) => {
      const found = [];
      const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let node; (node = walk.nextNode());) {
        if (node.parentElement.closest('.snav-fold')) continue;
        if (/\b[A-Z]{1,3}-\d/.test(node.data) && getComputedStyle(node.parentElement).whiteSpace !== 'nowrap') found.push(node.data.trim().slice(0, 60));
      }
      return found;
    });
    expect(canSplit).toEqual([]);
  });
}

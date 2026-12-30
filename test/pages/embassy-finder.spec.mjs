// Uses the embassy finder on /guide/other-embassies in a real browser: the
// answers, what it does when it can't be trusted, and the printed worksheet.
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const TODAY = '2026-12-27T12:00:00Z';
const POST = 'https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

// Opens the page with everything off the local server blocked. Returns what went wrong.
async function open(page, site, { now = TODAY, block } = {}) {
  const errors = [];
  await page.route((url) => url.origin !== site || (block && url.pathname.endsWith(block)), (route) => route.abort());
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date(now));
  await page.addInitScript((savedAt) => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt })), now);
  const response = await page.goto(`${site}/guide/other-embassies`, { waitUntil: 'load' });
  expect(response.status(), 'the page loads').toBe(200);
  return errors;
}

async function ask(page, live, nat = '') {
  await page.locator('#f-live').selectOption(live);
  await page.locator('#f-nat').selectOption(nat);
  await page.locator('#finder-form button').click();
  return page.locator('#f-out');
}

test('names the embassy for where they live, then for nationality', async ({ page, site }) => {
  await open(page, site);
  const out = await ask(page, 'Zambia', 'Ukraine');
  await expect(out.locator('strong')).toHaveText(['Johannesburg, South Africa', 'Kyiv, Ukraine']);
  await expect(out.locator('li a').nth(0)).toHaveAttribute('href', `${POST}JHN-Johannesburg.html`);
  await expect(out.locator('li a').nth(1)).toHaveAttribute('href', `${POST}KEV-Kyiv.html`);
});

test('sends the UK to this guide', async ({ page, site }) => {
  await open(page, site);
  await expect((await ask(page, 'United Kingdom')).locator('li a')).toHaveAttribute('href', '/guide');
});

test('shows an embassy notice, through residence or nationality', async ({ page, site }) => {
  await open(page, site);
  let out = await ask(page, 'Yemen');
  await expect(out).toContainText('US Mission to Saudi Arabia listed only emergency services');
  await expect(out.locator('a[href^="https://sa.usembassy.gov/"]')).toBeVisible();
  out = await ask(page, 'Belgium', 'Republic of the Congo');
  await expect(out).toContainText('Kinshasa paused all visa services on 18 May 2026');
});

test('flags a nationality under the travel ban above the embassy', async ({ page, site }) => {
  await open(page, site);
  const out = await ask(page, 'United Kingdom', 'Nigeria');
  const flag = page.locator('#f-flag');
  await expect(flag.locator('h3')).toHaveText('This nationality is affected by the travel ban');
  await expect(flag.locator('a[href*="2025-23570"]')).toBeVisible();
  expect((await flag.boundingBox()).y).toBeLessThan((await out.boundingBox()).y);
});

test('every answer ends with what to check next', async ({ page, site }) => {
  await open(page, site);
  for (const [live, nat] of [['France', ''], ['France', 'Nigeria'], ['?', ''], ['Palestinian territories', '?'], ['United Kingdom', '']]) {
    const out = await ask(page, live, nat);
    await expect(out.locator('a[href="https://www.usembassy.gov/"]')).toBeVisible();
    await expect(out).toContainText('embassies are restarting unevenly');
    await expect(out).toContainText('US holidays and local ones');
    await expect(out.locator('a[href="#nationality"]')).toBeVisible();
  }
});

test('writes "the Republic of the Congo" in a sentence', async ({ page, site }) => {
  await open(page, site);
  await ask(page, 'France', 'Republic of the Congo');
  await expect(page.locator('#f-flag')).toContainText('nationals of the Republic of the Congo, including');
  await ask(page, 'Republic of the Congo', 'France');
  await expect(page.locator('#f-flag')).toContainText('nationals of the Republic of the Congo. It goes');
});

test('asks for a country when none is chosen', async ({ page, site }) => {
  await open(page, site);
  await expect(await ask(page, '')).toHaveText('Choose where they live first.');
});

test('changing either menu clears the old answer', async ({ page, site }) => {
  await open(page, site);
  for (const menu of ['#f-live', '#f-nat']) {
    await ask(page, 'United Kingdom', 'Nigeria');
    await expect(page.locator('#f-flag')).not.toBeEmpty();
    await page.locator(menu).selectOption('France');
    await expect(page.locator('#f-flag')).toBeEmpty();
    await expect(page.locator('#f-out')).toBeEmpty();
  }
});

test('works from the keyboard', async ({ page, site }) => {
  await open(page, site);
  await page.locator('#f-live').focus();
  await page.keyboard.type('Zambia');
  await page.keyboard.press('Tab');
  await expect(page.locator('#f-nat')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-out')).toContainText('Johannesburg, South Africa');
});

test('says when it was last checked', async ({ page, site }) => {
  await open(page, site);
  await expect(page.locator('#f-checked')).toHaveText('26 December 2026');
});

test('hides once the checks are out of date, contents list included', async ({ page, site }) => {
  await open(page, site, { now: '2027-03-05T12:00:00Z' });
  await expect(page.locator('#finder')).toBeHidden();
  await expect(page.locator('#ask')).toBeVisible();
  await expect(page.locator('a[href="#ask"]')).not.toHaveCount(0);
  await expect(page.locator('a[href="#find"]').filter({ visible: true })).toHaveCount(0);
});

test('stays hidden when its data does not load', async ({ page, site }) => {
  const errors = await open(page, site, { block: 'embassy-data.js' });
  await expect(page.locator('#finder')).toBeHidden();
  await expect(page.locator('#ask')).toBeVisible();
  expect(errors).toEqual([]);
});

test('keeps and sends nothing', async ({ page, site }) => {
  await open(page, site);
  const state = () => page.evaluate(() => [location.href, JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie]);
  const before = await state();
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await ask(page, 'United Kingdom', 'Nigeria');
  await expect(page.locator('#f-out')).not.toBeEmpty();
  expect(await state()).toEqual(before);
  expect(requests).toEqual([]);
});

test('prints a one-page worksheet without the answer', async ({ page, site }) => {
  await open(page, site);
  await ask(page, 'United Kingdom', 'Nigeria');
  const pdf = (await page.pdf({ format: 'Letter' })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.emulateMedia({ media: 'print' });
  for (const hidden of ['#finder', '#print-worksheet', '#faster', '#sources']) await expect(page.locator(hidden)).toBeHidden();
  await expect(page.locator('#ask')).toBeVisible();
  await expect(page.getByText('My embassy or consulate')).toBeVisible();
});

test('the print button prints', async ({ page, site }) => {
  await page.addInitScript(() => { window.print = () => { window.printed = true; }; });
  await open(page, site);
  await page.locator('#print-worksheet').click();
  expect(await page.evaluate(() => window.printed)).toBe(true);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows the questions, and no button that cannot work', async ({ page, site }) => {
    await page.route((url) => url.origin !== site, (route) => route.abort());
    await page.goto(`${site}/guide/other-embassies`);
    await expect(page.locator('#ask')).toBeVisible();
    await expect(page.locator('#finder')).toBeHidden();
    await expect(page.locator('#print-worksheet')).toBeHidden();
  });
});

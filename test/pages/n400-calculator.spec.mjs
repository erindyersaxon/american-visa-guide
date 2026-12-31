// Uses the filing date calculator on /naturalization/when-can-i-apply in a real
// browser: the dates, and the notes that depend on age. Added 30 December 2026.
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const NOW = '2026-12-30T12:00:00Z';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

async function calculate(page, site, { cat, resident, born, married, citizen }) {
  await page.route((url) => url.origin !== site, (route) => route.abort());
  await page.clock.setFixedTime(new Date(NOW));
  await page.addInitScript((savedAt) => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt })), NOW);
  await page.goto(`${site}/naturalization/when-can-i-apply`, { waitUntil: 'load' });
  await page.locator('#c-cat').selectOption(cat);
  await page.locator('#c-lpr').fill(resident);
  await page.locator('#c-dob').fill(born);
  if (married) {
    await page.locator('#c-married').selectOption('yes');
    await page.locator('#c-mdate').fill(married);
    await page.locator('#c-sdate').fill(citizen);
  }
  await page.locator('#calc button[type="submit"]').click();
  return page.locator('#c-result');
}

test('the 90-day date matches the example in the USCIS Policy Manual', async ({ page, site }) => {
  const out = await calculate(page, site, { cat: 'F4', resident: '2005-06-10', born: '1980-01-01' });
  await expect(out.locator('.result-date')).toHaveText('Eligible to file since 12 March 2010');
});

test('3 years of marriage has no early filing', async ({ page, site }) => {
  const out = await calculate(page, site, { cat: 'IR1', resident: '2025-01-01', born: '1990-01-01', married: '2024-12-15', citizen: '1985-01-01' });
  await expect(out.locator('.result-date')).toHaveText('15 December 2027');
});

test('the English exemption goes by today once you can file', async ({ page, site }) => {
  const out = await calculate(page, site, { cat: 'IR5', resident: '2005-06-10', born: '1950-01-01' });
  await expect(out).toContainText('If you file today, you are 76 and have been a permanent resident for 21 years');
  await expect(out).not.toContainText('most IR5 parents take the English test');
});

test('the Selective Service note starts with births in 1960', async ({ page, site }) => {
  const older = await calculate(page, site, { cat: 'F4', resident: '1978-06-01', born: '1959-12-31' });
  await expect(older).not.toContainText('Selective Service (men)');
  const younger = await calculate(page, site, { cat: 'F4', resident: '1980-06-01', born: '1960-01-01' });
  await expect(younger).toContainText('Selective Service (men)');
});

test('anyone with a green card before 18 is told they may already be a citizen', async ({ page, site }) => {
  const child = await calculate(page, site, { cat: 'F4', resident: '2025-01-01', born: '2014-01-01' });
  await expect(child).toContainText('Check you are not already a citizen');
  const adult = await calculate(page, site, { cat: 'F4', resident: '2025-01-01', born: '1990-01-01' });
  await expect(adult).not.toContainText('Check you are not already a citizen');
});

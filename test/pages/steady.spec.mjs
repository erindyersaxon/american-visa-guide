// Opens every page at a tablet's size with its scripts held back a moment, and
// fails if a script pushes the page down as it loads.
import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const PAGES = readdirSync(PUBLIC, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('pagefind'))
  .map((f) => '/' + f.replace(/\.html$/, '').replace(/(^|\/)index$/, ''));
const SIZE = { width: 768, height: 1100 };

test('no page jumps as it opens on a tablet', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one run is enough');
  test.setTimeout(120_000);
  expect(PAGES.length).toBeGreaterThan(100);
  const server = await startServer();
  const left = [...PAGES];
  const moved = [];
  try {
    await Promise.all(Array.from({ length: 4 }, async () => {
      const context = await browser.newContext({ viewport: SIZE });
      await context.addInitScript(() => {
        localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt: new Date().toISOString() }));
        window.shift = 0;
        new PerformanceObserver((list) => { for (const e of list.getEntries()) window.shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      await context.route((url) => url.origin !== server.url, (route) => route.abort());
      await context.route(/\.js(\?|$)|\/api\//, async (route) => { await new Promise((r) => setTimeout(r, 150)); await route.continue(); });
      for (let path; (path = left.shift());) {
        const page = await context.newPage();
        await page.goto(server.url + path);
        await page.waitForTimeout(400);
        const found = await page.evaluate(() => {
          const box = document.querySelector('nav.toc--auto[aria-labelledby="otp-auto-hd"]');
          return { shift: window.shift, late: !!box && box.offsetHeight > 0 && box.getBoundingClientRect().top < innerHeight };
        });
        // Google counts a page as steady up to 0.1.
        if (found.shift > 0.1) moved.push(`${path}: moved by ${found.shift.toFixed(3)}`);
        if (found.late) moved.push(`${path}: a script adds its contents box, add the page to scripts/fill-contents.mjs`);
        await page.close();
      }
      await context.close();
    }));
  } finally { await server.close(); }
  expect(moved).toEqual([]);
});

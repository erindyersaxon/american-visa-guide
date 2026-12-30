// A wide table scrolls sideways inside its box on a small phone. Someone using
// a keyboard can only scroll it if the box, or something in it, takes focus.
import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect } from '@playwright/test';
import { startServer } from './server.mjs';

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});
const PUBLIC = path.join(import.meta.dirname, '..', '..', 'public');
const ALL = fs.readdirSync(PUBLIC, { recursive: true }).filter((f) => f.endsWith('.html') && !/^(pagefind|downloads)\//.test(f)).sort();
const PARTS = 4;

for (let part = 0; part < PARTS; part += 1) {
  test(`the keyboard reaches every table that scrolls (part ${part + 1} of ${PARTS})`, async ({ page, site }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'wide tables only scroll on phones');
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.route((url) => url.origin !== site, (route) => route.abort());
    const stuck = [];
    for (const file of ALL.filter((_, i) => i % PARTS === part)) {
      await page.goto(`${site}/${file.replace(/(index)?\.html$/, '')}`);
      await page.evaluate(() => document.fonts.ready);
      stuck.push(...(await page.evaluate(() => [...document.querySelectorAll('main div:has(> table)')]
        .filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth - e.clientWidth > 1 && e.tabIndex < 0
          && !e.querySelector('a[href], button, input, select, textarea, [tabindex="0"]'))
        .map((e) => e.innerText.slice(0, 50).replace(/\s+/g, ' ')))).map((t) => `${file}: ${t}`));
    }
    expect(stuck, 'Add tabindex="0" role="region" and an aria-label to these').toEqual([]);
  });
}

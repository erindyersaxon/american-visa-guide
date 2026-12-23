// Prints the data pages from a desktop window: every chart and table has to fit the paper.
// Resize events are blocked, because a browser doesn't send one when it prints. Sizes are read
// twice: with the charts as drawn for the screen, and after the redraw for paper.
import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { installHelpers, unfinishedCharts } from './checks.mjs';
import { NOW } from './fixture-data.mjs';
import { startServer } from './server.mjs';

const D3_FILE = createRequire(import.meta.url).resolve('d3').replace(/src\/index\.js$|dist\/.*$/, 'dist/d3.min.js');
const PAPER = 717; // A4 with 1 cm margins, in CSS pixels. US Letter is wider.
const DIR = new URL('../../public/data/', import.meta.url);
const PAGES = fs.readdirSync(DIR).filter((f) => f.endsWith('.html')).map((f) => `/data/${f.replace('.html', '')}`);

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

const setPaper = async (page) => { await page.emulateMedia({ media: 'print' }); await page.setViewportSize({ width: PAPER, height: 900 }); };
const setScreen = async (page) => { await page.emulateMedia({ media: 'screen' }); await page.setViewportSize({ width: 1366, height: 900 }); };
const tell = (page, name) => page.evaluate((n) => { window.dispatchEvent(new Event(n)); }, name);

// Charts and tables that run past the right edge of the paper.
function tooWide(paper) {
  // A drawing can run past its own frame, so measure what is in it.
  const right = (el) => Math.max(...[el, ...(el.tagName === 'svg' ? el.children : [])].map((e) => e.getBoundingClientRect().right));
  return [...document.querySelectorAll('main [data-draw] > svg, main table')]
    .filter((el) => el.getBoundingClientRect().width > 1 && !el.closest('.sr-only'))
    .filter((el) => right(el) > paper + 1 || (el.tagName === 'TABLE' && el.parentElement.scrollWidth > el.parentElement.clientWidth + 1))
    .map((el) => `${el.closest('[data-draw]')?.dataset.draw || 'table'} ends at ${Math.round(right(el))}`);
}

// Charts whose drawing isn't the width of the space it has.
const wrongSize = () => [...document.querySelectorAll('main [data-draw] > svg')]
  .filter((svg) => +svg.getAttribute('width') !== svg.parentElement.clientWidth || svg.parentElement.style.width)
  .map((svg) => `${svg.parentElement.dataset.draw} ${svg.getAttribute('width')} in ${svg.parentElement.clientWidth}`);

for (const path of PAGES) {
  test(`${path} fits the paper`, async ({ page, site }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'phones draw narrow charts');
    await page.route((url) => url.origin !== site, (route) => (route.request().url().includes('/d3/') ? route.fulfill({ path: D3_FILE }) : route.abort()));
    await page.clock.setFixedTime(new Date(NOW));
    await page.addInitScript(installHelpers);
    await page.addInitScript(() => window.addEventListener('resize', (e) => e.stopImmediatePropagation(), true));
    await page.goto(site + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.evaluate(unfinishedCharts), { timeout: 5000 }).toEqual([]);
    await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => { d.open = true; }));

    await setPaper(page);
    await expect.poll(() => page.evaluate(tooWide, PAPER), { message: 'as drawn for the screen', timeout: 3000 }).toEqual([]);
    await setScreen(page);
    await tell(page, 'beforeprint');
    await setPaper(page);
    await expect.poll(() => page.evaluate(tooWide, PAPER), { message: 'after the redraw for paper', timeout: 3000 }).toEqual([]);
    const widths = await page.evaluate(() => [...document.querySelectorAll('main [data-draw] > svg')].map((svg) => +svg.getAttribute('width')));
    expect(Math.max(0, ...widths), 'widest drawing').toBeLessThanOrEqual(768);
    await setScreen(page);
    await tell(page, 'afterprint');
    await expect.poll(() => page.evaluate(wrongSize), { message: 'back on the screen', timeout: 3000 }).toEqual([]);
  });
}

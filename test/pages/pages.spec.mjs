// Opens the site's main pages in a real browser, at a phone and a desktop width,
// and looks for problems `npm test` can't see because it only reads files.
// Run with: npm run test:pages
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { chartLabels, clippedText, installHelpers, sidewaysScroll, textSizes, unfinishedCharts } from './checks.mjs';
import { NOW } from './fixture-data.mjs';
import { KNOWN_ISSUES, matches } from './known-issues.mjs';
import { startServer } from './server.mjs';

const PAGES = ['/', '/guide', '/guide/nvc/financial', '/guide/medical', '/public-charge', '/guide/other-embassies',
  '/data/dashboard', '/data/wait-times', '/data/interview-letters', '/data/2026-review', '/tools', '/news', '/news/2026-11', '/about/up-to-date',
  '/about/corrections', '/data/how-long', '/public-charge/statement'];
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

// The charts load D3 from this address. It is served from node_modules instead;
// package.json pins the same version.
const D3_URL = 'https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js';
const D3_FILE = createRequire(import.meta.url).resolve('d3').replace(/src\/index\.js$|dist\/.*$/, 'dist/d3.min.js');

const test = base.extend({
  site: [async ({}, use) => { const server = await startServer(); await use(server.url); await server.close(); }, { scope: 'worker' }],
});

for (const path of PAGES) {
  test(path, async ({ page, site }, testInfo) => {
    const width = testInfo.project.name;
    const findings = [];

    // Only the local server answers. Everything else is blocked, analytics included.
    await page.route((url) => url.origin !== site, (route) => (route.request().url() === D3_URL ? route.fulfill({ path: D3_FILE }) : route.abort()));
    page.on('pageerror', (e) => findings.push({ check: 'script-error', where: 'page', detail: e.message }));
    page.on('response', (r) => { if (r.status() >= 400) findings.push({ check: 'missing-file', where: new URL(r.url()).pathname, detail: `returned ${r.status()}` }); });
    // Dates on the pages count from the same day as the made-up data.
    await page.clock.setFixedTime(new Date(NOW));
    await page.addInitScript(installHelpers);
    // A returning visitor who said no to cookies, so the banner doesn't cover the page.
    await page.addInitScript((savedAt) => localStorage.setItem('avg-consent', JSON.stringify({ choice: 'rejected', version: 2, savedAt })), NOW);

    const response = await page.goto(site + path, { waitUntil: 'load' });
    expect(response.status(), `${path} loads`).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    // Charts get 5 seconds to draw. Whatever is unfinished after that is a finding.
    await expect.poll(() => page.evaluate(unfinishedCharts), { timeout: 5000 }).toEqual([]).catch(() => {});

    for (const check of [unfinishedCharts, sidewaysScroll, clippedText, chartLabels, textSizes]) findings.push(...await page.evaluate(check));
    const axe = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
    for (const rule of axe.violations) {
      for (const node of rule.nodes) findings.push({ check: `axe:${rule.id}`, where: node.target.flat().join(' '), detail: `${rule.help}: ${node.html.slice(0, node.html.indexOf('>') + 1)}` });
    }

    const known = KNOWN_ISSUES.filter((k) => k.page === path && (!k.width || k.width === width));
    // Only a warning: text is a hair wider on some systems, so a borderline problem
    // can show on a Mac and not on GitHub.
    for (const k of known) if (!findings.some((f) => matches(k, path, width, f))) console.warn(`Known issue not found on ${path} (${width}), delete it if it is fixed: ${k.check}, ${k.where}`);
    const fresh = findings.filter((f) => !known.some((k) => matches(k, path, width, f)));
    expect(fresh, `${path} at ${width} width:\n${fresh.map((f) => `- ${f.check} at ${f.where}: ${f.detail}`).join('\n')}\n`).toHaveLength(0);
  });
}

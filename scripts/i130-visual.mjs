// Redraws public/I-130_Visual.png from scripts/i130-visual-source.html.
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(new URL('i130-visual-source.html', import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: at('../public/I-130_Visual.png'), fullPage: true });
await browser.close();

// Writes the "On this page" box into the pages listed here, so it is there
// when the page loads and the text doesn't move. The box is the one
// section-nav.js draws: this opens each page in a browser without its box and
// copies what the script adds. After changing a heading on one of these
// pages, run `npm run build:contents`; test/pages/contents-box.spec.mjs fails
// if a box and its page differ. Needs Playwright, so deploys don't run it.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PAGES = [
  '/guide/i130/before-you-file',
  '/life/citizenship', '/life/community', '/life/first-year', '/life/keeping-your-green-card', '/life/tax', '/life/visiting-the-uk',
  '/public-charge/children-and-parents', '/public-charge/evidence', '/public-charge/questions', '/public-charge/sponsors',
];

const BOX = /\n<!-- contents box: [^>]*-->\n[\s\S]*?\n<!-- \/contents box -->/;
const NOTE = '<!-- contents box: written by scripts/fill-contents.mjs, do not edit -->';

export const fileOf = (page) => fileURLToPath(new URL(`../public${page}.html`, import.meta.url));
const setClass = (html, on) => html.replace(/<body class="([^"]*)"/, (_, c) =>
  `<body class="${c.split(' ').filter((x) => x !== 'has-auto-toc').concat(on ? 'has-auto-toc' : []).join(' ')}"`);

// The page as it was before the box: section-nav.js then draws its own.
export const withoutBox = (html) => setClass(html.replace(BOX, ''), false);

// The box goes straight after the page's header, where the script puts it.
export function withBox(html, box) {
  const bare = withoutBox(html);
  const end = bare.indexOf('</header>', bare.indexOf('<main')) + '</header>'.length;
  if (end < '</header>'.length || !bare.includes('<main')) throw new Error('No <header> inside <main>');
  return setClass(`${bare.slice(0, end)}\n${NOTE}\n${box}\n<!-- /contents box -->${bare.slice(end)}`, true);
}

// The box section-nav.js draws on a page that has none.
export async function drawnBox(page, site, path) {
  await page.route(site + path, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: withoutBox(readFileSync(fileOf(path), 'utf8')) }));
  await page.goto(site + path);
  const box = page.locator('nav.toc--auto');
  await box.waitFor({ state: 'attached' });
  return box.evaluate((el) => {
    if (el.previousElementSibling?.tagName !== 'HEADER') throw new Error('The box is not straight after the header');
    // Named by a label, so no id is the same on two pages. The script gives
    // the box its id for the "Contents" button.
    ['id', 'tabindex', 'aria-labelledby'].forEach((a) => el.removeAttribute(a));
    el.setAttribute('aria-label', 'On this page');
    el.querySelector('.otp__hd').removeAttribute('id');
    // nav.js marks form names when a page opens, so they are saved as plain text.
    el.querySelectorAll('avg-form').forEach((form) => form.replaceWith(form.textContent));
    return el.outerHTML.replace(/<(li|\/ol)>/g, '\n<$1>');
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = await import('@playwright/test');
  const { startServer } = await import('../test/pages/server.mjs');
  const [browser, server] = [await chromium.launch(), await startServer()];
  try {
    for (const path of PAGES) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const before = readFileSync(fileOf(path), 'utf8');
      const after = withBox(before, await drawnBox(page, server.url, path));
      if (after !== before) writeFileSync(fileOf(path), after);
      console.log(`${path}: ${after === before ? 'already up to date' : 'updated'}`);
      await page.close();
    }
  } finally { await browser.close(); await server.close(); }
}

// Writes the "On this page" box into the pages listed here, so it is there
// when the page loads and the text doesn't move. The box is the one
// section-nav.js draws: this opens each page in a browser without its box and
// copies what the script adds. After changing a heading on one of these
// pages, run `npm run build:contents`; test/pages/contents-box.spec.mjs fails
// if a box and its page differ. Needs Playwright, so deploys don't run it.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PAGES = [
  '/2026-timeline',
  '/data', '/data/2026-review', '/data/dashboard', '/data/family-visas', '/data/how-long', '/data/i130-us', '/data/interview-letters', '/data/interviews',
  '/data/methodology', '/data/tracker-vs-uscis', '/data/uk-born', '/data/wait-times',
  '/guide', '/guide/after-interview', '/guide/crba', '/guide/domicile', '/guide/i130', '/guide/i130/before-you-file',
  '/guide/i130/evidence', '/guide/i130/filing', '/guide/i130/mistakes-and-denials', '/guide/i130/petitioner-interview',
  '/guide/i130/while-you-wait', '/guide/interview-letter', '/guide/interview/experiences', '/guide/interview/on-the-day',
  '/guide/interview/prepare', '/guide/interview/questions', '/guide/medical', '/guide/nvc/documents', '/guide/nvc/dq',
  '/guide/nvc/financial', '/guide/other-embassies', '/guide/us-entry', '/guide/waiting',
  '/life', '/life/citizenship', '/life/community', '/life/first-30-days', '/life/first-year', '/life/keeping-your-green-card', '/life/tax', '/life/visiting-the-uk',
  '/naturalization/after-citizenship', '/naturalization/arrests-and-selective-service', '/naturalization/biometrics', '/naturalization/checklist',
  '/naturalization/delays-and-denials', '/naturalization/eligibility', '/naturalization/file-n400', '/naturalization/good-moral-character',
  '/naturalization/interview', '/naturalization/oath', '/naturalization/paths', '/naturalization/test',
  '/public-charge/children-and-parents', '/public-charge/evidence', '/public-charge/questions', '/public-charge/refused', '/public-charge/sponsors', '/public-charge/statement',
];

const BOX = /\n<!-- contents box: [^>]*-->\n[\s\S]*?\n<!-- \/contents box -->/;
const NOTE = '<!-- contents box: written by scripts/fill-contents.mjs, do not edit -->';

export const fileOf = (page) => fileURLToPath(new URL(`../public${page}.html`, import.meta.url));
const setClass = (html, on) => html.replace(/<body class="([^"]*)"/, (_, c) =>
  `<body class="${c.split(' ').filter((x) => x !== 'has-auto-toc').concat(on ? 'has-auto-toc' : []).join(' ')}"`);

// The page as it was before the box: section-nav.js then draws its own.
export const withoutBox = (html) => setClass(html.replace(BOX, ''), false);

// Where the script puts the box: after the line that counts the tasks, or the
// page's header, or on a data page the section that holds the title.
function boxPlace(html) {
  const main = html.indexOf('<main');
  const jump = html.indexOf('<p class="action-jump"', main);
  const [start, tag] = jump > 0 ? [jump, '</p>'] : html.includes('</header>', main) ? [main, '</header>'] : [html.indexOf('<section class="hero-section', main), '</section>'];
  const end = html.indexOf(tag, start);
  if (main < 0 || start < 0 || end < 0) throw new Error('No header inside <main>');
  return end + tag.length;
}

// The embassy finder is hidden until its script runs, so its line is too.
const hideLines = (html, box) => box.replace(/<li>(<a href="#([^"]+)")/g, (all, link, id) => {
  const section = html.slice(html.lastIndexOf('<section', html.indexOf(` id="${id}"`)));
  return /^<section[^>]* hidden>/.test(section) ? `<li hidden>${link}` : all;
});

export function withBox(html, drawn) {
  const bare = withoutBox(html);
  const box = hideLines(bare, drawn);
  const end = boxPlace(bare);
  // Only a page with the stage rail hides its box on wide screens.
  return setClass(`${bare.slice(0, end)}\n${NOTE}\n${box}\n<!-- /contents box -->${bare.slice(end)}`, /<body class="[^"]*\bhas-srail\b/.test(bare));
}

// section-nav.js gives a heading without an id one made from its words. With
// the box in the page it no longer does, so write the same ids in.
export function withIds(html, box) {
  const missing = [...box.matchAll(/href="#(sec-[^"]+)"/g)].map((m) => m[1]).filter((id) => !html.includes(` id="${id}"`));
  // The text between a heading's tags
  const words = (inner) => [...inner.matchAll(/(?:^|>)([^<]*)/g)].map((m) => m[1]).join('');
  const slug = (text) => 'sec-' + words(text).replace(/&[#\w]+;/g, ' ').replace(/['\u2019]/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  return html.replace(/<(h[23])\b([^>]*)>([\s\S]*?)<\/\1>/g, (all, tag, attrs, text) => {
    const at = / id="/.test(attrs) ? -1 : missing.indexOf(slug(text));
    return at < 0 ? all : `<${tag} id="${missing.splice(at, 1)[0]}"${attrs}>${text}</${tag}>`;
  });
}

// The box section-nav.js draws on a page that has none.
export async function drawnBox(page, site, path) {
  await page.route(site + path, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: withoutBox(readFileSync(fileOf(path), 'utf8')) }));
  await page.goto(site + path);
  const box = page.locator('nav.toc--auto');
  await box.waitFor({ state: 'attached' });
  return box.evaluate((el) => {
    if (!el.previousElementSibling?.matches('header, p.action-jump, section.hero-section')) throw new Error('The box is not straight after the header');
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
    const left = [...PAGES];
    await Promise.all(Array.from({ length: 6 }, async () => { for (let path; (path = left.shift());) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const before = readFileSync(fileOf(path), 'utf8');
      const box = await drawnBox(page, server.url, path);
      const after = withIds(withBox(before, box), box);
      if (after !== before) writeFileSync(fileOf(path), after);
      console.log(`${path}: ${after === before ? 'already up to date' : 'updated'}`);
      await page.close();
    } }));
  } finally { await browser.close(); await server.close(); }
}

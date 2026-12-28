// Writes the charts into public/data/2026-review.html, so they are in the page
// when it loads. The figures come from data/roundup-2026.json. Run
// `npm run build:roundup` after changing either; test/roundup.test.js fails if
// the page and the data differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHARTS, chart, longDate, words } from './charts.mjs';

const DISCORD = 'https://discord.com/servers/i-130-consular-visa-server-1132065004380762122';
const SITE = 'https://www.americanvisaguide.com';
const PAGE = `${SITE}/data/2026-review`;
const LICENSE = 'https://creativecommons.org/licenses/by/4.0/';
export const CREDIT = `Chart: American Visa Guide, ${PAGE} (CC BY 4.0)`;
// What each chart is called in its download link and button.
const NAMES = {
  timeline: 'timeline of 2026', approvals: 'USCIS approvals', pause: 'visa pause refusals',
  visas: 'family visas issued', london: 'London interview letters', greencards: 'green card wait',
};
const out = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

// The images print an address where the page can link to it.
const linked = (s) => s
  .replace('Track My Visa Discord (trackmyvisa.com)', `${out('https://trackmyvisa.com/', 'Track My Visa')} ${out(DISCORD, 'Discord')}`)
  .replace('Track My Visa (trackmyvisa.com)', out('https://trackmyvisa.com/', 'Track My Visa'))
  .replace('read by American Visa Guide', 'read by me');

// Keeps a form name such as I-130 on one line, in text only, never in an attribute.
const keepForms = (html) => html.replace(/>[^<]+/g, (t) => t.replace(/\b[A-Z]{1,3}-\d+[A-Z]?s?\b/g, '<span class="nowrap">$&</span>'));

function figureHtml(name, data, images) {
  const w = words(name, data);
  return keepForms(`<figcaption>${w.caption}</figcaption>
${chart(name, data)}
<p class="roundup-src"><span class="roundup-kind">${data[name].label}.</span> ${linked(w.source)} As of ${longDate(data[name].as_of)}.</p>
<p class="roundup-share"><a href="${images[name].file}" download>Download image<span class="sr-only">: ${NAMES[name]}</span></a> <button type="button" class="roundup-copy" data-credit="${CREDIT}" hidden>Copy credit<span class="sr-only">: ${NAMES[name]}</span></button> <span class="roundup-status" role="status"></span></p>`);
}

// The link preview, and the license details search engines read for each image.
function headHtml(data, images) {
  const preview = `${SITE}${images.preview.file}`;
  const who = { '@type': 'Organization', name: 'American Visa Guide', url: SITE };
  const graph = CHARTS.map((name) => ({
    '@type': 'ImageObject', contentUrl: `${SITE}${images[name].file}`, name: words(name, data).title, description: words(name, data).alt,
    width: images[name].width, height: images[name].height,
    creator: who, creditText: 'American Visa Guide', copyrightNotice: 'American Visa Guide', license: LICENSE, acquireLicensePage: `${PAGE}#share`,
  }));
  return `<meta property="og:image" content="${preview}">
<meta name="twitter:image" content="${preview}">
<script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c')}
</script>`;
}

function between(html, name, content) {
  const rx = new RegExp(`(<!-- roundup ${name}: [^>]*-->)[\\s\\S]*?(<!-- /roundup ${name} -->)`);
  if (!rx.test(html)) throw new Error(`The "roundup ${name}" markers are missing`);
  return html.replace(rx, (_, start, end) => `${start}\n${content}\n${end}`);
}

export function fillPage(html, data, images) {
  return CHARTS.reduce((page, name) => between(page, name, figureHtml(name, data, images)), between(html, 'head', headHtml(data, images)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = (f) => fileURLToPath(new URL(`../../${f}`, import.meta.url));
  const page = file('public/data/2026-review.html');
  const before = readFileSync(page, 'utf8');
  const json = (f) => JSON.parse(readFileSync(file(f), 'utf8'));
  const after = fillPage(before, json('data/roundup-2026.json'), json('data/roundup-2026-images.json'));
  if (after !== before) writeFileSync(page, after);
  console.log(`2026-review.html: ${after === before ? 'already up to date' : 'updated'}`);
}

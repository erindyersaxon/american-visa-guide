// Writes the charts into public/data/2026-review.html, so they are in the page
// when it loads. The figures come from data/roundup-2026.json. Run
// `npm run build:roundup` after changing either; test/roundup.test.js fails if
// the page and the data differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHARTS, chart, longDate, words } from './charts.mjs';

const DISCORD = 'https://discord.com/servers/i-130-consular-visa-server-1132065004380762122';
const out = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

// The images print an address where the page can link to it.
const linked = (s) => s
  .replace('Track My Visa Discord (trackmyvisa.com)', `${out('https://trackmyvisa.com/', 'Track My Visa')} ${out(DISCORD, 'Discord')}`)
  .replace('Track My Visa (trackmyvisa.com)', out('https://trackmyvisa.com/', 'Track My Visa'))
  .replace('read by American Visa Guide', 'read by me');

function figureHtml(name, data) {
  const w = words(name, data);
  return `<figcaption>${w.caption}</figcaption>
${chart(name, data)}
<p class="roundup-src"><span class="roundup-kind">${data[name].label}.</span> ${linked(w.source)} As of ${longDate(data[name].as_of)}.</p>`;
}

export function fillPage(html, data) {
  return CHARTS.reduce((page, name) => {
    const rx = new RegExp(`(<!-- roundup ${name}: [^>]*-->)[\\s\\S]*?(<!-- /roundup ${name} -->)`);
    if (!rx.test(page)) throw new Error(`The "roundup ${name}" markers are missing`);
    return page.replace(rx, (_, a, b) => `${a}\n${figureHtml(name, data)}\n${b}`);
  }, html);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = (f) => fileURLToPath(new URL(`../../${f}`, import.meta.url));
  const page = file('public/data/2026-review.html');
  const before = readFileSync(page, 'utf8');
  const after = fillPage(before, JSON.parse(readFileSync(file('data/roundup-2026.json'), 'utf8')));
  if (after !== before) writeFileSync(page, after);
  console.log(`2026-review.html: ${after === before ? 'already up to date' : 'updated'}`);
}

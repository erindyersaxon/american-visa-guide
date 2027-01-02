// Writes /about/up-to-date: when each fee, figure and page was last checked.
// Every date comes from where it is already recorded, so nobody edits the
// lists. Every deploy runs this. To see the page with today's dates, run
// `npm run build:freshness`. A missing date stops the build and is named.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { longDate, money } from '../facts/values.mjs';

const PAGE = 'public/about/up-to-date.html';
const URL_PATH = '/about/up-to-date';
const CHECK_EVERY = 60; // days, from docs/style-guide.md

const SECTIONS = [['guide', 'Guide'], ['public-charge', 'Public charge'], ['tools', 'Tools'], ['data', 'Data'],
  ['life', 'Life in the USA'], ['naturalization', 'Naturalization'], ['', 'About and other pages']];
// These hold no advice to check, or say what was reported on their day.
const SKIP = /^(404|search|news|news\/.*|pagefind\/.*|downloads\/.*)\.html$/;

// The members' figures, and the page that holds each set
const MEMBERS = [['Wait times', 'wait-times'], ['Interview letters', 'interview-letters'],
  ['I-130 approvals and escalations', 'escalations'], ['Interviews and passports', 'interviews']];

const monthYear = (ym) => longDate(`${ym}-01`).slice(2);
const quarter = (end) => {
  const last = new Date(`1 ${end} UTC`);
  const name = (d) => d.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  return `${name(new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - 2, 1)))} to ${name(last)} ${last.getUTCFullYear()}`;
};
// Official figures: name, the record it comes from, the newest period in its
// last row, and a page that shows it
const OFFICIAL = [
  ['NVC waits', 'nvc_timeframes', (r) => longDate(r[1]), 'wait-times'],
  ['All I-130s, by month', 'i130_monthly_all', (r) => monthYear(r[0]), 'escalations'],
  ['I-130s for spouses, parents and children, by quarter', 'ir_quarterly', (r) => quarter(r[2]), 'i130-us'],
  ['Visas issued in London, by month', 'london_issuances', (r) => monthYear(r[0]), 'family-visas'],
  ['New green card holders and citizens born in the UK, by year', 'ohss_uk_born_by_year', (r) => `September ${r[0]}`, 'uk-born'],
];

const link = (href, text) => `<a href="${href}">${text}</a>`;
const time = (iso) => `<time datetime="${iso}">${longDate(iso)}</time>`;
// On the narrowest phones a table can scroll sideways, so the keyboard can reach it.
const table = (name, heads, rows) => `<div class="table-card" tabindex="0" role="region" aria-label="${name}"><table class="article-table">
    <thead><tr>${heads.map((h) => `<th scope="col" style="white-space: normal">${h}</th>`).join('')}</tr></thead>
    <tbody>
${rows.map((r) => `      <tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}
    </tbody>
  </table></div>`;
const later = (iso, days) => new Date(Date.parse(iso) + days * 864e5).toISOString().slice(0, 10);

// Every page that has to be checked against its sources, oldest first. The
// Friday review uses this list too, so the two always agree.
export function reviewedPages(root) {
  return readdirSync(join(root, 'public'), { recursive: true }).map((f) => f.replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.html') && !SKIP.test(f)).sort().map((f) => {
      const html = readFileSync(join(root, 'public', f), 'utf8');
      const date = html.match(/Last reviewed <time datetime="(\d{4}-\d{2}-\d{2})"/);
      if (!date) throw new Error(`public/${f}: no "Last reviewed" date under the title`);
      const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
      const title = f === 'index.html' ? 'Homepage' : h1[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const first = f.split('/')[0].replace('.html', '');
      return { title, date: date[1], file: `public/${f}`, href: `/${f.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`, section: SECTIONS.some(([s]) => s === first) ? first : '' };
    }).sort((a, b) => a.date.localeCompare(b.date));
}

export function build(root) {
  const read = (f) => readFileSync(join(root, f), 'utf8');

  const fees = Object.values(JSON.parse(read('data/facts.json'))).filter((f) => !f.sum);
  for (const f of fees) if (!f.checked) throw new Error(`${f.label}: no "checked" date in data/facts.json`);
  const checked = fees.map((f) => f.checked).sort();

  const official = OFFICIAL.map(([name, file, period, page]) => {
    const row = read(`data/official-stats/${file}.csv`).trim().split(/\r?\n/).at(-1).split(',');
    return { name, period: period(row), page, row };
  });
  const nvc = official[0].row[1];

  const members = MEMBERS.map(([name, page]) => {
    const asOf = read(`public/data/${page}.html`).match(/id="av-snapshot"[^>]*>\s*\{\s*"as_of":\s*"(\d{4}-\d{2}-\d{2})"/);
    if (!asOf) throw new Error(`public/data/${page}.html: no date on its snapshot of members' figures`);
    return { name, page, date: asOf[1] };
  });

  const pages = reviewedPages(root);
  const sections = SECTIONS.map(([key, name]) => ({ name, all: pages.filter((p) => p.section === key) })).filter((s) => s.all.length);

  const body = `
  <h2 id="glance">At a glance</h2>
  <ul>
    <li><strong>Fees:</strong> all ${fees.length} checked ${checked[0] === checked.at(-1) ? 'on' : 'since'} ${time(checked[0])}.</li>
    <li><strong>NVC waits:</strong> as of ${time(nvc)}.</li>
    <li><strong>Members&rsquo; wait times:</strong> as of ${time(members[0].date)}.</li>
    <li><strong>Pages:</strong> the oldest check is ${time(pages[0].date)}.</li>
  </ul>

  <h2 id="fees">Fees</h2>
  <p>The day I last compared each fee with its official source.</p>
  ${table('Fees', ['Fee', 'Amount', 'Last checked'], fees.map((f) => [link(f.source, f.label[0].toUpperCase() + f.label.slice(1)), money(f.amount, f.currency), time(f.checked)]))}

  <h2 id="figures">Official figures</h2>
  <p>The latest period each figure covers. The government publishes most of them weeks or months later.</p>
  ${table('Official figures', ['Figure', 'Covers up to'], official.map((o) => [link(`/data/${o.page}`, o.name), o.period]))}

  <h2 id="members">Members&rsquo; figures</h2>
  <p>The day I last updated the figures members report. <a href="/data/methodology">How the data works</a> explains where they come from.</p>
  ${table('Members&rsquo; figures', ['Figure', 'Updated'], members.map((m) => [link(`/data/${m.page}`, m.name), time(m.date)]))}

  <h2 id="pages">Pages</h2>
  <p>I aim to check every page against its sources at least every ${CHECK_EVERY} days. Each page shows its own date under the title. The monthly news pages aren&rsquo;t listed, because they record what was reported at the time.</p>
  ${table('Pages by section', ['Section', 'Oldest check', 'Next check by'], sections.map((s) => [`${s.name}<br> <span class="text-small text-muted">${s.all.length} ${s.all.length === 1 ? 'page' : 'pages'}</span>`, time(s.all[0].date), time(later(s.all[0].date, CHECK_EVERY))]))}

  <h3 id="next">Next to be checked</h3>
  <ul>
${pages.slice(0, 10).map((p) => `    <li>${link(p.href, p.title)}, last checked ${time(p.date)}</li>`).join('\n')}
  </ul>
`;
  const newest = [checked.at(-1), nvc, ...members.map((m) => m.date), pages.at(-1).date].sort().at(-1);
  const swap = (text, pattern, to, what) => {
    if (!pattern.test(text)) throw new Error(`Can't find ${what}`);
    return text.replace(pattern, (all, a, b) => a + to + b);
  };
  let html = swap(read(PAGE), /(<!-- freshness: [^>]*-->)[\s\S]*?(\s*<!-- \/freshness -->)/, body.trimEnd(), `the freshness markers in ${PAGE}`);
  html = swap(html, /(Last updated )<time datetime="[^"]*">[^<]*<\/time>()/, time(newest), `"Last updated" in ${PAGE}`);
  const sitemap = swap(read('public/sitemap.xml'), new RegExp(`(<loc>https://www\\.americanvisaguide\\.com${URL_PATH}</loc>\\s*<lastmod>)[^<]*()`), newest, `${URL_PATH} in public/sitemap.xml`);
  return { html, sitemap };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const { html, sitemap } = build(root);
  writeFileSync(join(root, PAGE), html);
  writeFileSync(join(root, 'public/sitemap.xml'), sitemap);
  console.log(`Wrote ${PAGE}`);
}

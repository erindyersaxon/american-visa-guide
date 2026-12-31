// Writes the newest stories into public/news.html and the newest headlines into
// public/index.html, so they are in the page when it loads; a page for each
// month into public/news/, with its sitemap entry; and the Atom feed people
// follow into public/news.xml. The items and the markup all come from
// public/js/news.js. `npm run news:review` and every
// deploy run this. After editing news.js by hand, run `npm run build:news`;
// test/news-in-page.test.js and test/news-feed.test.js fail if they differ.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escText(s).replace(/"/g, '&quot;');

// Just enough of a document for build() in news.js: create, set, append.
class El {
  constructor(tag) { this.tag = tag; this.attrs = []; this.kids = []; }
  setAttribute(k, v) { this.attrs.push([k, String(v)]); }
  append(...kids) { this.kids.push(...kids); }
  set textContent(s) { this.kids = [String(s)]; }
  get textContent() { return this.kids.map((k) => (typeof k === 'string' ? k : k.textContent)).join(''); }
  toString() {
    const attrs = this.attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
    const html = `<${this.tag}${attrs}>${this.kids.map((k) => (typeof k === 'string' ? escText(k) : k)).join('')}</${this.tag}>`;
    // One item, month or date to a line, so a change is easy to review.
    return /^(li|section|nav|h3)$/.test(this.tag) ? `\n${html}` : html;
  }
}

export function loadNews(js) {
  const window = {};
  const document = { readyState: 'loading', addEventListener() {}, createElement: (t) => new El(t), createTextNode: String };
  vm.runInNewContext(js, { window, document }, { timeout: 5000 });
  return window.AVG_NEWS;
}

function between(html, name, content) {
  const rx = new RegExp(`(<!-- ${name}: [^>]*-->)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!rx.test(html)) throw new Error(`The "${name}" markers are missing`);
  return html.replace(rx, (_, a, b) => `${a}${content}\n${b}`);
}

export function fillNews(html, js) {
  const mount = html.match(/<div data-news\b([^>]*)>/);
  if (!mount) throw new Error('No <div data-news> in the page');
  const limit = Number(mount[1].match(/data-news-limit="(\d+)"/)?.[1] || 0);
  const slug = mount[1].match(/data-news-page="([^"]+)"/)?.[1];
  const { list, rail } = loadNews(js).build(limit, /data-news-compact/.test(mount[1]), slug);
  const out = between(html, 'news list', `\n${list.join('\n')}`);
  return limit ? out : between(out, 'news dates', `\n${rail || ''}`);
}

const SITE = 'https://www.americanvisaguide.com';
const FEED_SIZE = 30;
const attr = (node, k) => node.attrs.find(([name]) => name === k)?.[1];

// Markup for an email or a feed reader: no classes, and full addresses.
function plain(node) {
  if (typeof node === 'string') return escText(node);
  const href = attr(node, 'href');
  const open = href ? `<a href="${escAttr(new URL(href, SITE).href)}">` : `<${node.tag}>`;
  return `${open}${node.kids.map(plain).join('')}</${node.tag}>`;
}

// The Atom feed. An entry is dated by when it was added here, because feed
// readers skip entries that look old; the source's own date is in the text.
// Its id never changes, so rewording a story does not send it again.
export function buildFeed(js) {
  const { items, itemNode } = loadNews(js);
  const published = (i) => i.added || `${i.date}T12:00:00Z`;
  const updated = (i) => i.updated || published(i);
  const newest = [...items].sort((a, b) => published(b).localeCompare(published(a)) || b.date.localeCompare(a.date)).slice(0, FEED_SIZE);

  const entry = (i) => {
    const [meta, , ...body] = itemNode(i, false).kids;
    const label = meta.kids[0];
    const time = meta.kids.find((k) => k.tag === 'time');
    const source = meta.kids.at(-1);
    const html = [
      `<p><strong>${escText(label.textContent)}</strong> (${escText(attr(label, 'title'))}). ${plain(source)}, ${escText(time.textContent)}.</p>`,
      ...body.map(plain),
      ...(i.url ? [`<p><a href="${escAttr(new URL(i.url, SITE).href)}">Read the original</a></p>`] : []),
    ].join('\n');
    return `  <entry>
    <id>tag:americanvisaguide.com,2026:news/${escText(i.id)}</id>
    <title>${escText(i.title)}</title>
    <link href="${escAttr(`${SITE}/news#${i.id}`)}"/>
    <published>${published(i)}</published>
    <updated>${updated(i)}</updated>
    <content type="html">${escText(html)}</content>
  </entry>`;
  };

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en-US">
  <id>${SITE}/news</id>
  <title>American Visa Guide: embassy and visa news</title>
  <subtitle>News about US Embassy London and family immigrant visas. General information, not legal advice.</subtitle>
  <link href="${SITE}/news"/>
  <link rel="self" type="application/atom+xml" href="${SITE}/news.xml"/>
  <author><name>Erin, American Visa Guide</name></author>
  <updated>${newest.map(updated).sort().at(-1)}</updated>
${newest.map(entry).join('\n')}
</feed>
`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const timeTag = (iso) => `<time datetime="${iso}">${longDate(iso)}</time>`;
// "added" and "updated" are in UTC; the site's dates are Erin's, in Massachusetts.
const localDay = (utc) => new Date(utc).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const latest = (...days) => days.sort().at(-1);
const MONTH_PAGES_BEGAN = '2026-12-29';

// The month pages: { name, html, updated }. Each copies the head and scripts of
// news.html, so stylesheets and version numbers never drift apart.
export function monthPages(news, js) {
  const { pages } = loadNews(js);
  const swap = (html, from, to) => {
    if (!html.includes(from)) throw new Error(`news.html has no "${from}"`);
    return html.replaceAll(from, to);
  };
  const reviewedNews = news.match(/Last reviewed <time datetime="([^"]+)"/)[1];
  const newsText = news.match(/<meta name="description" content="([^"]+)"/)[1];
  const scriptText = news.match(/description: '([^']+)'/)[1];

  return pages().map(({ slug, label, items }) => {
    const added = items.map((i) => localDay(i.added || `${i.date}T12:00:00Z`));
    const firstAdded = [...added].sort()[0];
    const opened = latest(MONTH_PAGES_BEGAN, firstAdded);
    const updated = latest(opened, ...added, ...items.filter((i) => i.updated).map((i) => localDay(i.updated)));
    // Each story is checked before it goes on, so the page was checked by then.
    const reviewed = latest(reviewedNews, firstAdded);
    const title = `Embassy and visa news, ${label}`;
    const text = `Every story from ${label} about US Embassy London and family immigrant visas, with a note on what each one means for you.`;

    let html = news;
    html = swap(html, newsText, text);
    html = swap(html, scriptText, text);
    html = swap(html, 'Embassy and visa news | American Visa Guide', `${title} | American Visa Guide`);
    html = swap(html, "title: 'Embassy and visa news'", `title: '${title}'`);
    html = swap(html, `${SITE}/news"`, `${SITE}/news/${slug}"`);
    const main = `<main data-pagefind-body id="main">
      <div class="container">
        <div class="pg-container">
          <nav class="avg-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/news">Embassy and visa news</a></li><li aria-current="page">${label}</li></ol></nav>
          <header class="pg-header">
            <h1 class="pg-title">${title}</h1>
            <p class="page-dates">Last reviewed ${timeTag(reviewed)} <span aria-hidden="true">·</span> Last updated ${timeTag(updated)} <span aria-hidden="true">·</span> <a href="#page-history">What changed</a> <span aria-hidden="true">·</span> General information, not legal advice</p>
            <div class="pg-intro">
              <p>Every story from ${label}, newest first. Rules and court orders may have changed since. For the latest, see <a href="/news">Embassy and visa news</a>.</p>
              <p><strong>Official</strong> items come from a US government source. <strong>Press</strong> items come from news outlets. <strong>Community</strong> items are what applicants have reported; the embassy has not confirmed them. <strong>The Guide</strong> items are my own summaries, from both kinds of source.</p>
            </div>
          </header>

          <div data-news data-news-page="${slug}"><!-- news list: written by npm run build:news --><!-- /news list --></div>

          <details class="page-history" id="page-history">
            <summary>Page history</summary>
            <p class="text-small text-muted">Changes to these stories are listed in the <a href="/news#page-history">page history of the main news page</a>.</p>
            <p class="text-small text-muted">${longDate(opened)}: this page is new.${opened === MONTH_PAGES_BEGAN ? ' Its stories moved here from the main news page, unchanged.' : ''}</p>
          </details>
        </div>
      </div>
    </main>`;
    html = html.replace(/<main\b[\s\S]*<\/main>/, () => main);
    return { name: `news/${slug}.html`, html: fillNews(html, js), updated };
  });
}

// One sitemap entry for each month page, after the entry for /news.
export function fillSitemap(xml, months) {
  const rest = xml.replace(/ *<url>\s*<loc>[^<]*\/news\/[^<]*<\/loc>[\s\S]*?<\/url>\n/g, '');
  const at = rest.indexOf(`<loc>${SITE}/news</loc>`);
  if (at < 0) throw new Error('The sitemap has no entry for /news');
  const end = rest.indexOf('</url>\n', at) + '</url>\n'.length;
  const entries = months.map(({ name, updated }) =>
    `  <url>\n    <loc>${SITE}/${name.replace('.html', '')}</loc>\n    <lastmod>${updated}</lastmod>\n  </url>\n`).join('');
  return rest.slice(0, end) + entries + rest.slice(end);
}

export function writePages() {
  const file = (f) => fileURLToPath(new URL(`../../public/${f}`, import.meta.url));
  const js = readFileSync(file('js/news.js'), 'utf8');
  const text = (name) => (existsSync(file(name)) ? readFileSync(file(name), 'utf8') : '');
  const news = fillNews(text('news.html'), js);
  const months = monthPages(news, js);
  mkdirSync(file('news'), { recursive: true });
  return [
    ['news.html', news],
    ['index.html', fillNews(text('index.html'), js)],
    ...months.map(({ name, html }) => [name, html]),
    ['news.xml', buildFeed(js)],
    ['sitemap.xml', fillSitemap(text('sitemap.xml'), months)],
  ].map(([name, after]) => {
    const before = text(name);
    if (after !== before) writeFileSync(file(name), after);
    return `${name}: ${after === before ? 'already up to date' : before ? 'updated' : 'new page'}`;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(writePages().join('\n'));

// Writes the news list into public/news.html and the newest headlines into
// public/index.html, so they are in the page when it loads, and the Atom feed
// people follow into public/news.xml. The items and the markup all come from
// public/js/news.js. `npm run news:review` and every
// deploy run this. After editing news.js by hand, run `npm run build:news`;
// test/news-in-page.test.js and test/news-feed.test.js fail if they differ.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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

function loadNews(js) {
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
  const { list, rail } = loadNews(js).build(limit, /data-news-compact/.test(mount[1]));
  const out = between(html, 'news list', `\n${list.join('\n')}`);
  return limit ? out : between(out, 'news dates', `\n${rail || ''}`);
}

const SITE = 'https://www.americanvisaguide.com';
const FEED_SIZE = 30;
const attr = (node, k) => node.attrs.find(([name]) => name === k)?.[1];

function findItems(node, found = new Map()) {
  if (typeof node === 'string') return found;
  if (attr(node, 'class') === 'news-item') found.set(attr(node, 'id'), node);
  else node.kids.forEach((k) => findItems(k, found));
  return found;
}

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
  const { items, build } = loadNews(js);
  const nodes = new Map(build(0, false).list.flatMap((n) => [...findItems(n)]));
  const published = (i) => i.added || `${i.date}T12:00:00Z`;
  const updated = (i) => i.updated || published(i);
  const newest = [...items].sort((a, b) => published(b).localeCompare(published(a)) || b.date.localeCompare(a.date)).slice(0, FEED_SIZE);

  const entry = (i) => {
    const [meta, , ...body] = nodes.get(i.id).kids;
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

export function writePages() {
  const file = (f) => fileURLToPath(new URL(`../../public/${f}`, import.meta.url));
  const js = readFileSync(file('js/news.js'), 'utf8');
  return ['news.html', 'index.html', 'news.xml'].map((name) => {
    const before = existsSync(file(name)) ? readFileSync(file(name), 'utf8') : '';
    const after = name === 'news.xml' ? buildFeed(js) : fillNews(before, js);
    if (after !== before) writeFileSync(file(name), after);
    return `${name}: ${after === before ? 'already up to date' : 'updated'}`;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(writePages().join('\n'));

// Writes the news list into public/news.html and the newest headlines into
// public/index.html, so they are in the page when it loads. The items and the
// markup both come from public/js/news.js. `npm run news:review` and every
// deploy run this. After editing news.js by hand, run `npm run build:news`;
// test/news-in-page.test.js fails if a page and the list differ.
import { readFileSync, writeFileSync } from 'node:fs';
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

function loadBuild(js) {
  const window = {};
  const document = { readyState: 'loading', addEventListener() {}, createElement: (t) => new El(t), createTextNode: String };
  vm.runInNewContext(js, { window, document }, { timeout: 5000 });
  return window.AVG_NEWS.build;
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
  const { list, rail } = loadBuild(js)(limit, /data-news-compact/.test(mount[1]));
  const out = between(html, 'news list', `\n${list.join('\n')}`);
  return limit ? out : between(out, 'news dates', `\n${rail || ''}`);
}

export function writePages() {
  const file = (f) => fileURLToPath(new URL(`../../public/${f}`, import.meta.url));
  const js = readFileSync(file('js/news.js'), 'utf8');
  return ['news.html', 'index.html'].map((name) => {
    const before = readFileSync(file(name), 'utf8');
    const after = fillNews(before, js);
    if (after !== before) writeFileSync(file(name), after);
    return `${name}: ${after === before ? 'already up to date' : 'updated'}`;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(writePages().join('\n'));

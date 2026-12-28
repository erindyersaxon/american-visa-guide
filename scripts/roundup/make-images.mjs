// Makes the share images for /data/2026-review: one PNG for each chart, and the
// picture shown when someone posts a link to the page. The figures come from
// data/roundup-2026.json and the charts from charts.mjs, so an image can't show
// a different figure from the page.
//
// Run `npm run build:roundup-images` after changing either, or either chart style.
// Browsers keep /images/ for a year, so an image that is already on the live
// site gets a new address (-v2) when it changes. Old versions stay: people may
// have linked to them.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';
import { CHARTS, chart, longDate, words } from './charts.mjs';

const file = (f) => fileURLToPath(new URL(`../../${f}`, import.meta.url));
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const DIR = '/images/roundup-2026';
const RECORD = 'data/roundup-2026-images.json';
const size = (name) => (name === 'preview' ? { width: 1200, height: 630 } : { width: 1080, height: 1350 });

// A line some images have room for, which the page says in its text.
const NOTES = {
  pause: 'A federal court struck the pause down on 21 August 2026.',
  greencards: 'USCIS still says to allow up to 90 days.',
};

const LAYOUT = `
* { box-sizing: border-box; margin: 0; min-width: 0; }
body { font: 32px/1.35 "Rethink Sans"; color: var(--color-ink); background: var(--color-card); display: flex; flex-direction: column; overflow: hidden; }
header, .src, footer { flex: none; }
header { background: var(--color-brand-blue); color: var(--color-card); padding: 44px 64px 46px; }
header p { font-size: 28px; font-weight: 600; margin-bottom: 20px; }
h1 { font-size: 62px; line-height: 1.08; font-weight: 700; text-wrap: balance; }
main { flex: 1; min-height: 0; padding: 24px 64px 0; display: flex; flex-direction: column; justify-content: center; }
h2 { font-size: 32px; line-height: 1.25; margin-bottom: 22px; }
.note { margin-top: 26px; }
.src { padding: 14px 64px 24px; font-size: 25px; line-height: 1.35; color: var(--color-ink-muted); }
footer { background: var(--color-brand-blue); color: var(--color-card); padding: 26px 64px 28px; display: flex; justify-content: space-between; align-items: center; gap: 30px; }
footer b { font-size: 48px; line-height: 1.1; letter-spacing: -0.01em; }
footer span { font-size: 25px; line-height: 1.25; text-align: right; white-space: nowrap; }

.rd { --rd-text: 30px; --rd-bar: 50px; --rd-lane: 32px; --rd-gap: 8px; --rd-value: 170px; }
.rd .cr { font-size: 24px; font-weight: 600; color: var(--color-brand-blue); margin-top: 16px; }
.rd-h { margin: 18px 0 8px; }
.rd-row { grid-template-columns: 86px minmax(0, 1fr); gap: 14px; }
.rd-row__track { gap: 14px; }
.rd-row__n--mark { font-size: 42px; font-weight: 800; line-height: 1.1; }
.rd-bar { border-radius: 0 7px 7px 0; }
.rd--visas, .rd--greencards { --rd-bar: 78px; }
.rd--visas .rd-row + .rd-h, .rd--greencards .rd-row + .rd-h { margin-top: 42px; }
.rd-grid { gap: 9px; }
.rd-sq, .rd-sw { border-radius: 6px; }
.rd-sq--wait, .rd-sw--wait { background: repeating-linear-gradient(45deg, var(--rd-4) 0 5px, var(--color-card) 5px 10px); box-shadow: inset 0 0 0 2.5px var(--rd-4); }
.rd-key { margin-top: 20px; }
.rd--timeline { --rd-text: 27px; }
.rd--timeline .rd-lane { padding: 7px 0 9px; border-bottom-width: 2px; }
.rd--timeline .rd-lane__name { flex-wrap: nowrap; }
.rd--timeline .rd-lane__name span, .rd--timeline .rd-key, .rd-months { font-size: 25px; }
.rd--timeline .rd-lane__track { background-image: linear-gradient(90deg, var(--rd-line) 2px, transparent 2px); margin-top: 6px; }
.rd--timeline .rd-lane .rd-bar { border-radius: 6px; }
.rd--timeline .cr, .rd--timeline .rd-key { margin-top: 12px; }

.preview header { padding: 26px 48px 28px; }
.preview header p { font-size: 24px; margin-bottom: 8px; }
.preview h1 { font-size: 46px; text-wrap: wrap; }
.preview main { padding: 12px 48px; }
.preview footer { padding: 16px 48px 18px; }
.preview footer b { font-size: 38px; }
.preview footer span { font-size: 24px; }
.preview .rd-key { display: none; }
.preview .rd-months { margin-left: 412px; font-size: 22px; }
.preview .rd-lane { display: grid; grid-template-columns: 400px minmax(0, 1fr); gap: 12px; align-items: center; padding: 5px 0; }
.preview .rd-lane__name span { display: none; }
.preview .rd-lane__track { height: 28px; margin: 0; }
.preview .rd--timeline { --rd-text: 25px; }
`;

// The chart styles, the image's own layout, and the site colors they use.
export function cardCss() {
  const css = readFileSync(file('public/css/roundup-charts.css'), 'utf8') + LAYOUT;
  const tokens = readFileSync(file('public/css/tokens.css'), 'utf8');
  const used = [...new Set(css.match(/--color-[\w-]+/g))].sort().map((name) => {
    const value = tokens.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]+)`));
    if (!value) throw new Error(`tokens.css has no color called ${name}`);
    return `${name}: ${value[1]};`;
  });
  return `:root { ${used.join(' ')} }\n${css}`;
}

export function cardHtml(name, data) {
  const preview = name === 'preview';
  const of = preview ? 'timeline' : name;
  const w = words(of, data);
  const middle = preview ? chart(of, data)
    : `${of === 'timeline' ? '' : `<h2>${w.caption}</h2>`}${chart(of, data, { credit: true })}${NOTES[of] ? `<p class="note">${NOTES[of]}</p>` : ''}`;
  const { width, height } = size(name);
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="utf-8"><title>${w.title}</title></head>
<body class="${preview ? 'preview' : 'card'}" style="width:${width}px;height:${height}px">
<header><p>American Visa Guide · 2026 roundup</p><h1>${w.title}</h1></header>
<main><div>${middle}</div></main>
${preview ? '' : `<p class="src">${data[of].label}. ${w.source} As of ${longDate(data[of].as_of)}.</p>`}
<footer><b>americanvisaguide.com</b><span>${preview ? '' : 'Free to share with this credit<br>'}CC BY 4.0</span></footer>
</body></html>`;
}

export const fingerprint = (html, css) => sha256(`${html}\n${css}`);

export function nextVersion(old, print, published) {
  if (!old) return 1;
  return old.fingerprint !== print && published ? old.version + 1 : old.version;
}

// Written into the file itself, so the credit survives a crop.
function withDetails(png, title) {
  const chunk = (key, value) => {
    const body = Buffer.from(`tEXt${key}\0${value}`, 'latin1');
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(body.length - 4, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const start = 33; // after the signature (8 bytes) and the header chunk (25)
  return Buffer.concat([png.subarray(0, start),
    chunk('Title', title), chunk('Author', 'American Visa Guide'),
    chunk('Source', 'https://www.americanvisaguide.com/data/2026-review'),
    chunk('Copyright', 'American Visa Guide, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/'),
    png.subarray(start)]);
}

// Runs in the browser. Lists anything that runs past the image or its own box.
function overruns() {
  const found = [], W = innerWidth, H = innerHeight, main = document.querySelector('main').getBoundingClientRect();
  const say = (el, why) => found.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 40)}" ${why}`);
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.checkVisibility()) continue;
    const r = el.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) say(el, 'runs off the image');
    else if (el.closest('main') && (r.top < main.top - 1 || r.bottom > main.bottom + 1)) say(el, 'runs over the title or source');
    else if (el.tagName === 'text') {
      const s = el.closest('svg').getBoundingClientRect();
      if (r.left < s.left - 2 || r.right > s.right + 2 || r.top < s.top - 2 || r.bottom > s.bottom + 2) say(el, 'runs off the chart');
    } else if (getComputedStyle(el).display !== 'inline' && !(el instanceof SVGElement) && el.scrollWidth > el.clientWidth + 1) say(el, 'is wider than its box');
  }
  return found;
}

// The images on the live site, from origin/main. Throws if that can't be read:
// guessing "not published" would let a new image replace one people have seen.
export function publishedRecord(git) {
  return git('ls-tree', 'origin/main', '--', RECORD) ? JSON.parse(git('show', `origin/main:${RECORD}`)) : {};
}

export function changedInPlace(live, now) {
  return Object.keys(live).filter((name) => now[name]?.file === live[name].file && now[name].sha256 !== live[name].sha256);
}

function readPublished() {
  const git = (...args) => execFileSync('git', args, { cwd: file('.'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    git('fetch', '--quiet', 'origin', 'main:refs/remotes/origin/main');
    return publishedRecord(git);
  } catch (e) {
    throw new Error(`Can't tell which images are already published, so none was saved. Check the connection and try again.\n  ${e.message}`);
  }
}

async function main() {
  const data = JSON.parse(readFileSync(file('data/roundup-2026.json'), 'utf8'));
  const record = existsSync(file(RECORD)) ? JSON.parse(readFileSync(file(RECORD), 'utf8')) : {};
  const css = cardCss();
  const todo = [];
  for (const name of [...CHARTS, 'preview']) {
    const html = cardHtml(name, data), print = fingerprint(html, css), old = record[name];
    const kept = old && old.fingerprint === print && existsSync(file(`public${old.file}`)) && sha256(readFileSync(file(`public${old.file}`))) === old.sha256;
    if (kept) console.log(`${name}: already up to date`);
    else todo.push({ name, html, print, old });
  }
  if (!todo.length) return;
  const live = readPublished();

  const { chromium } = await import('@playwright/test');
  const font = readFileSync(file('public/fonts/rethink-sans-latin-wght-normal.woff2')).toString('base64');
  const browser = await chromium.launch();
  const made = [];
  try {
    for (const { name, html, print, old } of todo) {
      const page = await browser.newPage({ viewport: size(name) });
      await page.setContent(html);
      await page.addStyleTag({ content: `@font-face { font-family: "Rethink Sans"; font-weight: 400 800; src: url(data:font/woff2;base64,${font}); }\n${css}` });
      const ready = await page.evaluate(async () => {
        const faces = await document.fonts.load('700 62px "Rethink Sans"');
        await document.fonts.ready;
        return faces.length > 0 && document.fonts.check('700 62px "Rethink Sans"');
      });
      if (!ready) throw new Error(`${name}: the site font didn't load, so no image was saved`);
      const over = await page.evaluate(overruns);
      if (over.length) throw new Error(`${name}: text doesn't fit, so no image was saved\n  ${over.slice(0, 5).join('\n  ')}`);
      const title = words(name === 'preview' ? 'timeline' : name, data).title;
      const png = withDetails(await page.screenshot(), title);
      const version = nextVersion(old, print, live[name]?.file === old?.file);
      made.push({ name, png, entry: { file: `${DIR}/americanvisaguide-com-2026-${name}-v${version}.png`, version, fingerprint: print, sha256: sha256(png), ...size(name) } });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  // Saved only once every image is right, so a failure leaves the old set whole.
  mkdirSync(file(`public${DIR}`), { recursive: true });
  for (const { name, png, entry } of made) {
    writeFileSync(file(`public${entry.file}`), png);
    record[name] = entry;
    console.log(`${name}: made ${entry.file}`);
  }
  writeFileSync(file(RECORD), `${JSON.stringify(record, null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}

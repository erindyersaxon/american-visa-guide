// The Calm style: one stylesheet on every page, and one short list of sizes and gaps.
// The size values are the --main-* list in tokens.css.
// Specs: docs/superpowers/specs/2026-12-22-calm-style-design.md (the style) and
// docs/superpowers/specs/2026-12-23-calm-rollout-design.md (the rollout)
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const SIZES = [16, 18, 19, 20, 23, 25, 30, 32, 44];
const GAPS = [0, 8, 12, 20, 24, 40, 64];

const css = () => fs.readFileSync(path.join(PUBLIC, 'css', 'calm.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const pages = fs.readdirSync(PUBLIC, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));

// Split a selector list on its outer commas, not the ones inside :is() or :not()
function splitList(sel) {
  const out = [''];
  let depth = 0;
  for (const c of sel) {
    if (c === '(') depth += 1;
    if (c === ')') depth -= 1;
    if (c === ',' && depth === 0) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}

test('every page loads calm.css after every other stylesheet', () => {
  const versions = new Set();
  for (const f of pages) {
    const html = fs.readFileSync(path.join(PUBLIC, f), 'utf8');
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)];
    const last = links.at(-1);
    assert.ok(last && last[1].startsWith('/css/calm.css'), `${f}: calm.css loads last`);
    versions.add(last[1]);
    // Tools pages print in their older style
    const tools = /<body class="[^"]*\bcalm-tools\b/.test(html);
    assert.equal(last[0].includes('media="screen"'), tools, `${f}: calm-tools and media="screen" go together`);
  }
  assert.equal(versions.size, 1, `every page loads the same version: ${[...versions].join(', ')}`);
});

test('every calm.css rule outranks the older stylesheets the same way', () => {
  for (const m of css().matchAll(/([^{}]+)\{/g)) {
    const sel = m[1].trim();
    if (sel.startsWith('@')) continue;
    for (const s of splitList(sel)) assert.match(s.trim(), /^(:root body[ .]|body\.calm-tools )/, `unscoped: ${s.trim()}`);
  }
});

test('calm.css, home.css and the --main sizes use only the listed sizes and gaps', () => {
  const text = (f) => fs.readFileSync(path.join(PUBLIC, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const main = [...text('tokens.css').matchAll(/--main-(text-[\w-]+: [^;]+;)/g)].map((m) => `--${m[1]}`);
  assert.ok(main.length >= 9, 'the --main sizes are in tokens.css');
  for (const m of (css() + text('home.css') + main.join('\n')).matchAll(/([\w-]+)\s*:\s*([^;{}]+);/g)) {
    const [, prop, value] = m;
    const size = /^font-size$|^--text-/.test(prop);
    const gap = /^(margin|padding|gap|row-gap|column-gap)/.test(prop) || /^--(cds-)?(gap|pad)-/.test(prop);
    if (!size && !gap) continue;
    assert.doesNotMatch(value, /\d(rem|em|vw|ch|%)/, `${prop}: ${value}`);
    for (const n of value.matchAll(/(-?[\d.]+)px/g)) {
      assert.ok((size ? SIZES : GAPS).includes(Number(n[1])), `${prop}: ${n[0]} is not on the list`);
    }
  }
});

// Where the div that starts at `from` ends; comments are skipped, not read as tags
function divEnd(html, from) {
  let depth = 0;
  for (const m of html.slice(from).matchAll(/<!--[\s\S]*?-->|<(\/?)div\b[^>]*>/g)) {
    if (m[1] === undefined) continue;
    depth += m[1] ? -1 : 1;
    if (depth === 0) return from + m.index + m[0].length;
  }
  return html.length;
}

// What follows position `at`, past any spaces and comments
function nextTag(html, at) {
  let rest = html.slice(at).trimStart();
  while (rest.startsWith('<!--')) rest = rest.slice(rest.indexOf('-->') + 3).trimStart();
  return rest.slice(0, rest.indexOf('>') + 1);
}

// The line number of each warning that has another warning straight after it
// The tools have their own warning boxes. A banner marked --note reads as normal text.
const WARNING = String.raw`\b(?:callout-(?:warn|alert)|info-card warning|warning-box|privacy-warning|warning-banner(?!--note| warning-banner--note)|cdr-box--warn|callout-panel assets (?:warning|caution))\b`;
function backToBack(html) {
  return [...html.matchAll(new RegExp(`<div\\b[^>]*class="[^"]*${WARNING}[^>]*>`, 'g'))]
    .filter((m) => new RegExp(`^<div\\b.*${WARNING}`).test(nextTag(html, divEnd(html, m.index))))
    .map((m) => html.slice(0, m.index).split('\n').length);
}

test('no page puts two warnings back to back', () => {
  const box = (kind) => `<div class="callout callout-${kind}"><div>Text</div></div>`;
  assert.equal(backToBack(`${box('warn')}<!-- x -->\n${box('alert')}`).length, 1);
  assert.equal(backToBack(`${box('warn')}<p>Text</p>${box('warn')}${box('info')}`).length, 0);
  const card = '<div class="info-card warning"><p>Text</p></div>';
  assert.equal(backToBack(card + box('warn')).length, 1);
  const banner = (c) => `<div class="${c}">Text</div>`;
  assert.equal(backToBack(banner('warning-box') + banner('warning-box')).length, 1);
  assert.equal(backToBack(banner('warning-banner') + banner('warning-banner')).length, 1);
  assert.equal(backToBack(banner('warning-banner warning-banner--note') + banner('warning-banner')).length, 0);
  const found = pages
    .flatMap((f) => backToBack(fs.readFileSync(path.join(PUBLIC, f), 'utf8')).map((line) => `${f}:${line}`));
  assert.equal(found.length, 0, `Keep the one that can cost the reader most as a warning\n  ${found.join('\n  ')}`);
});

// Copy rules from docs/style-guide.md and CLAUDE.md that hold in body copy.
// Change histories and the corrections log are left out: they quote old
// wording on purpose.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUB = path.join(__dirname, '..', 'public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) return ['pagefind', '_design-preview'].includes(e.name) ? [] : walk(p);
  return p.endsWith('.html') ? [p] : [];
});

const HIDDEN = ['script', 'style', 'svg', 'template'];
const BREAKS = ['p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th', 'div'];
const decode = (s) => s.replace(/&rsquo;|&#8217;|’/g, "'").replace(/&nbsp;/g, ' ');

// Reads the page once, front to back, and collects the text a reader sees as
// body copy. It skips comments, scripts and the change history, and link text
// too when `links` is false.
function readText(html, links) {
  let out = '';
  let skip = null; // the element being skipped, and how many of its kind are open
  let i = Math.max(0, html.indexOf('<body'));
  while (i < html.length) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i);
      i = end < 0 ? html.length : end + 3;
      continue;
    }
    const tag = html[i] === '<' && /^<(\/?)([a-z][a-z0-9]*)\b[^>]*>/i.exec(html.slice(i, i + 5000));
    if (!tag) {
      if (!skip) out += html[i];
      i += 1;
      continue;
    }
    i += tag[0].length;
    const name = tag[2].toLowerCase();
    const closing = tag[1] === '/';
    if (skip) {
      if (name === skip.name) skip.open += closing ? -1 : 1;
      if (skip.open === 0) skip = null;
    } else if (!closing && (HIDDEN.includes(name) || tag[0].includes('id="page-history"') || (name === 'a' && !links))) {
      skip = { name, open: 1 };
      out += ' ';
    } else if (closing && BREAKS.includes(name)) {
      out += '\n';
    }
  }
  return decode(out).replace(/[^\S\n]+/g, ' ');
}
const text = (html) => readText(html, true);

const PAGES = walk(PUB)
  .map((f) => ({ rel: path.relative(PUB, f).split(path.sep).join('/'), html: fs.readFileSync(f, 'utf8') }))
  .filter((p) => p.rel !== 'about/corrections.html');

// Every match on every page, so one run lists all there is to fix.
function finds(pages, pattern, toText = text) {
  return pages.flatMap(({ rel, html }) => {
    const t = toText(html);
    return [...t.matchAll(pattern)].map((m) =>
      `${rel}: "${t.slice(Math.max(0, m.index - 45), m.index + m[0].length + 45).replace(/\s+/g, ' ').trim()}"`);
  });
}
const none = (found, rule) => assert.equal(found.length, 0, `${rule}\n  ${found.join('\n  ')}`);

// A name inside another link (a Discord channel, a source title) cannot hold a second link.
const outsideLinks = (html) => readText(html, false);
const TMV = /Track\s+My\s+Visa/g;
const COMMUNITY_AVERAGE = /\b(?:community|member|members'|our|my) averages?\b|\baverage (?:member|community)\b|\b(?:DQ|IL|letter|interview)-to-\w+ averages?\b/gi;
// "Driving licence" is the official name of the UK document, so it stays.
const UK_SPELLING = /\b(?:colours?|coloured|favours?|favourites?|favourable|behaviours?|organis(?:e|es|ed|ing|ations?)|recognis(?:e|es|ed|ing)|apologis(?:e|es|ed|ing)|(?<!driving )licences?|cheques?|judgement|whilst|enrolment)\b/gi;

test('every Track My Visa mention in body copy is a link', () => {
  none(finds(PAGES, TMV, outsideLinks), 'Link each mention to trackmyvisa.com');
});

test('every Track My Visa mention in a news note is a link', () => {
  const notes = [...fs.readFileSync(path.join(PUB, 'js', 'news.js'), 'utf8').matchAll(/"note": "((?:[^"\\]|\\.)*)"/g)];
  assert.ok(notes.length > 0, 'found the news notes');
  const bare = notes.map((m) => m[1].replace(/\[[^\]]*\]\([^)]*\)/g, '')).filter((n) => /Track My Visa/.test(n));
  none(bare.map((n) => n.slice(0, 120)), 'Link each mention to trackmyvisa.com');
});

// Proves the checks can fail, so a broken pattern cannot pass quietly.
test('the copy checks catch bad copy and leave good copy alone', () => {
  const page = (html) => [{ rel: 'x.html', html }];
  const link = '<a href="https://trackmyvisa.com/">Track My Visa</a>';
  assert.equal(finds(page(`<p>${link} says. Track My Visa adds.</p>`), TMV, outsideLinks).length, 1);
  assert.equal(finds(page(`<p>${link}</p>`), TMV, outsideLinks).length, 0);
  assert.equal(finds(page('<p>See community averages.</p>'), COMMUNITY_AVERAGE).length, 1);
  assert.equal(finds(page('<p>Current DQ-to-IL averages.</p>'), COMMUNITY_AVERAGE).length, 1);
  assert.equal(finds(page('<p>The GAO found an average of 75 days.</p>'), COMMUNITY_AVERAGE).length, 0);
  assert.equal(finds(page('<p>The colour of your licence.</p>'), UK_SPELLING).length, 2);
  assert.equal(finds(page('<!-- colour --><script>"colour"</script><p id="page-history">colour</p><p>color</p>'), UK_SPELLING).length, 0);
  assert.equal(finds(page('<p id="page-history">old</p><p>colour</p>'), UK_SPELLING).length, 1);
  assert.equal(finds(page('<p>The color of your UK driving licence.</p>'), UK_SPELLING).length, 0);
});

test('member figures are called medians, not averages', () => {
  none(finds(PAGES, COMMUNITY_AVERAGE), 'Say "median" for member figures');
});

test('body copy uses American spelling', () => {
  none(finds(PAGES, UK_SPELLING), 'Use American spelling');
});

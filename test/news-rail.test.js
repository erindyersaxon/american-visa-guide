const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// /news follows the article layout used on the stage pages: text on
// the left, a "News by date" rail on the right at 1100px and wider, and a
// "Jump to a month" row on narrower screens. The homepage keeps headlines only.

const PUB = path.join(__dirname, '..', 'public');
const js = fs.readFileSync(path.join(PUB, 'js', 'news.js'), 'utf8');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');

test('news.js groups the full list by month and builds the date rail', () => {
  assert.match(js, /class: 'news-month', id: 'month-' \+ m\.key/);
  assert.match(js, /'News by date'/);
  assert.match(js, /'Jump to a month'/);
  const css = read('css/news.css');
  assert.match(css, /\.news-rail \{\s*display:block; position:fixed/);
  assert.match(css, /@media \(min-width:1100px\)/, 'rail breakpoint matches the stage-page rail');
});

test('the homepage list stays compact, with no rail', () => {
  // The limit branch returns before the month sections and the rail are built.
  const limitBranch = js.slice(js.indexOf('if (limit) {'), js.indexOf('const months = [];'));
  assert.match(limitBranch, /return \{ list: \[list, more\], rail: null \};/);
  assert.doesNotMatch(limitBranch, /buildRail/);
});

test('month links are named by the word they show, plus the year', () => {
  assert.match(js, /a\.setAttribute\('aria-label', `\$\{a\.textContent\} \$\{m\.key\.slice\(0, 4\)\}`\)/);
});

test('/news and / load the same news.js version', () => {
  const v = (html) => (html.match(/\/js\/news\.js\?v=([\w.-]+)/) || [])[1];
  assert.ok(v(read('news.html')), 'news.html loads news.js');
  assert.equal(v(read('news.html')), v(read('index.html')));
});

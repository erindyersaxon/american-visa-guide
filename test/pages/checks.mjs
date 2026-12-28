// What the page checks look for. Each function runs inside the page (Playwright
// sends its source to the browser), so it can't use anything outside itself.
// Each returns a list of findings: { check, where, detail }. `where` is a short
// CSS path to the element; known-issues.mjs matches on it.
//
// The checks compare boxes with each other, never with a set size, so changing a
// font size, a gap or a colour doesn't fail them. Only lost or colliding text does.

// Adds window.pageCheck: helpers the checks share. Run before each page's scripts.
export function installHelpers() {
  const where = (el) => {
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 5; e = e.parentElement) {
      const cls = [...e.classList].slice(0, 2).map((c) => `.${c}`).join('');
      const draw = e.dataset?.draw ? `[data-draw="${e.dataset.draw}"]` : '';
      parts.unshift(e.tagName.toLowerCase() + (e.id ? `#${e.id}` : cls) + draw);
      if (e.id || draw) break;
    }
    return parts.join(' > ');
  };
  // Shown to sighted readers: drawn, not transparent, and not text kept for screen
  // readers only (clipped to nothing, or a box of 1px or less that hides the rest).
  const visible = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      if (s.clip === 'rect(0px, 0px, 0px, 0px)' || ((r.width <= 1 || r.height <= 1) && s.overflow !== 'visible')) return false;
    }
    return true;
  };
  const quote = (s) => `"${s.replace(/\s+/g, ' ').trim().slice(0, 60)}"`;
  window.pageCheck = { where, visible, quote };
}

// The page must not scroll sideways, and no text may sit past its left or right edge.
export function sidewaysScroll() {
  const { where, visible } = window.pageCheck;
  const root = document.scrollingElement, width = root.clientWidth;
  // 1px allows for widths that round up.
  if (root.scrollWidth <= width + 1) return [];
  const wide = [...document.body.querySelectorAll('*')].filter((e) => visible(e) && e.getBoundingClientRect().right > width + 1);
  // Name the innermost wide elements: they cause the scroll, their parents only stretch.
  const causes = wide.filter((e) => !wide.some((o) => o !== e && e.contains(o))).slice(0, 5);
  return (causes.length ? causes : [document.body]).map((e) => ({
    check: 'sideways-scroll', where: where(e), detail: `the page is ${root.scrollWidth}px wide in a ${width}px window` }));
}

// Text cut off by a box that hides what doesn't fit, or running past its container.
export function clippedText() {
  const { where, visible, quote } = window.pageCheck;
  // Sideways, 2px allows for rounding and for letters that lean past their advance width.
  const SIDE = 2;
  // Up and down, a line's box is taller than its letters: a font keeps room for accents
  // and tails. A third of the font size can be lost there before a letter is cut.
  const above = (fontSize) => fontSize / 3;
  const found = new Map();
  const report = (el, text, detail) => { const key = where(el) + text + detail; if (!found.has(key)) found.set(key, { check: 'clipped-text', where: where(el), detail: `${quote(text)} ${detail}` }); };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('svg, script, style, noscript, template, option') || !visible(el)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter((r) => r.width > 0);
    if (!lines.length) continue;
    const t = { left: Math.min(...lines.map((r) => r.left)), right: Math.max(...lines.map((r) => r.right)), top: Math.min(...lines.map((r) => r.top)), bottom: Math.max(...lines.map((r) => r.bottom)) };
    // Parked outside the page on purpose until it is needed, like the skip link.
    if (t.right + scrollX <= 0 || t.bottom + scrollY <= 0) continue;
    const high = above(parseFloat(getComputedStyle(el).fontSize));

    let scrolls = false, container = null;
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      const s = getComputedStyle(box);
      if (s.display === 'inline' || s.display === 'contents') continue;
      const b = box.getBoundingClientRect();
      // Its container is the nearest box that isn't inline.
      if (!container) {
        container = box;
        if (s.overflowX === 'visible' && (t.right > b.right + SIDE || t.left < b.left - SIDE)) report(el, node.data, 'runs outside its container sideways');
      }
      // A panel is a box the reader can see the edge of: a border or a background colour.
      const panel = parseFloat(s.borderBottomWidth) > 0 && parseFloat(s.borderTopWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor);
      if (panel && s.overflowY === 'visible' && t.bottom > b.bottom + high && s.position !== 'absolute') { report(el, node.data, `runs out of the bottom of ${where(box)}`); break; }
      // A reader can reach text in a scrolling box, so stop there.
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) { scrolls = true; break; }
      if (/hidden|clip/.test(s.overflowX) && (t.right > b.right + SIDE || t.left < b.left - SIDE)) { report(el, node.data, `is cut off at the side by ${where(box)}`); break; }
      // A title shortened to a set number of lines ends in "…" on purpose.
      if (s.webkitLineClamp !== 'none') break;
      if (/hidden|clip/.test(s.overflowY) && (t.bottom > b.bottom + high || t.top < b.top - high)) { report(el, node.data, `is cut off at the top or bottom by ${where(box)}`); break; }
      if (s.position === 'fixed') break;
    }
    // overflow hidden on the page itself stops the scroll but still loses the text.
    if (!scrolls && t.right > document.scrollingElement.clientWidth + SIDE) report(el, node.data, 'runs off the right of the page');
  }
  return [...found.values()];
}

// Chart labels: none past the edge of the drawing, and no two on top of each other.
export function chartLabels() {
  const { where, visible, quote } = window.pageCheck;
  const found = [];
  for (const svg of document.querySelectorAll('svg')) {
    if (!visible(svg)) continue;
    const labels = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim() && visible(t)).map((el) => {
      const r = el.getBoundingClientRect();
      // Take a fifth off the top and bottom: the box includes room for accents and
      // tails, so two stacked lines can share that strip and still read clearly.
      const trim = r.height / 5;
      return { text: el.textContent, left: r.left, right: r.right, top: r.top + trim, bottom: r.bottom - trim };
    });
    const place = where(svg.closest('[data-draw], [id], figure') || svg);
    // The drawing's own edge counts even where CSS lets text spill over it (overflow:
    // visible): past the edge, a label runs into the page beside it.
    const s = svg.getBoundingClientRect();
    for (const l of labels) {
      // 2px for rounding and for letters that lean past their advance width.
      const past = Math.max(s.left - l.left, l.right - s.right, s.top - l.top, l.bottom - s.bottom);
      if (past > 2) found.push({ check: 'clipped-label', where: place, detail: `${quote(l.text)} runs ${Math.round(past)}px past the edge of the chart` });
    }
    labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => {
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left), down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      // More than 1px both ways: labels that only touch are crowded, not unreadable.
      if (across > 1 && down > 1) found.push({ check: 'overlapping-labels', where: place, detail: `${quote(a.text)} and ${quote(b.text)} overlap by ${Math.round(across)} by ${Math.round(down)}px` });
    }));
  }
  return found;
}

// Charts and live figures that never got their data. Until av-charts.js draws, an
// element says "Loading…" or has the class dash-skeleton, which shows as a grey
// block on any chart and on an empty figure. On a failure av-charts.js writes an
// .av-err line or the element's data-unavailable text.
export function unfinishedCharts() {
  const { where, visible } = window.pageCheck;
  const found = [];
  for (const el of document.querySelectorAll('[data-draw], .dash-skeleton, .av-err')) {
    const text = el.textContent.trim();
    const problem = el.matches('.av-err') ? `shows an error: ${text}`
      : (el.classList.contains('dash-skeleton') && (el.classList.contains('av-chart') || !el.childNodes.length)) || /^Loading(…|\.\.\.)$/.test(text) ? 'is still loading'
      : el.dataset.unavailable && text === el.dataset.unavailable ? `shows its fallback text: ${text}`
      : el.classList.contains('av-chart') && visible(el) && !el.childElementCount ? 'is empty'
      : null;
    if (problem) found.push({ check: 'unfinished-chart', where: where(el), detail: problem });
  }
  return found;
}

// Text in the main area uses only the Calm style's sizes (test/calm.test.js
// checks the stylesheet; this checks what the page shows, folded parts included).
// Leaves out chart drawings, the homepage wordmark and the small raised numbers that link to footnotes.
export function textSizes() {
  const { where, visible, quote } = window.pageCheck;
  const SIZES = [16, 18, 19, 20, 23, 25, 30, 32, 44];
  const folded = [...document.querySelectorAll('main details:not([open])')];
  for (const d of folded) d.open = true;
  const found = new Map();
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('svg, .tg-title, sup, script, style, noscript, template, option') || !visible(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (SIZES.some((s) => Math.abs(s - size) < 0.1)) continue;
    const key = where(el) + size;
    if (!found.has(key)) found.set(key, { check: 'text-size', where: where(el), detail: `${quote(node.data)} is ${size}px, which is not a Calm size` });
  }
  for (const d of folded) d.open = false;
  return [...found.values()];
}

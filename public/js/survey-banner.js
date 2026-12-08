/*
   Reader survey banner: a one-line, dismissible invitation to the
   "paid London tier" reader survey on Fillout.

   It shows on the homepage and /news only: /js/nav.js loads this file
   there (see SURVEY_BANNER_SRC and SURVEY_PAGES). Bump the ?v= in nav.js when this changes.

   - Placed at <div data-survey-banner> when a page has one (the
     homepage), else under the breadcrumb (and the "Part of ..." line),
     else at the top of <main>.
   - Closing it, or clicking through to the survey, stores
     `avg-survey-dismissed` in localStorage so it never comes back.
     That note stays on the visitor's device (see /privacy.html).
   - It stops showing on its own after END_DATE, so it can't linger.
   - The link carries ?source=site&page=<path> so site responses can be
     told apart from Discord ones. Fillout only keeps those values if
     the form has hidden fields named `source` and `page`.
 */
(function () {
  'use strict';

  const SURVEY_URL = 'https://forms.fillout.com/t/i4gG2NKMryus';
  const STORAGE_KEY = 'avg-survey-dismissed';
  const SURVEY_ID = 'london-tier-2026-12';
  // First day the banner no longer shows (UTC midnight).
  const END_DATE = '2027-01-01T00:00:00Z';

  function dismissed() {
    try { return localStorage.getItem(STORAGE_KEY) === SURVEY_ID; }
    catch (e) { return false; }
  }

  function remember() {
    try { localStorage.setItem(STORAGE_KEY, SURVEY_ID); } catch (e) { /* private mode: just hide */ }
  }

  function shouldShow() {
    if (Date.now() >= Date.parse(END_DATE)) return false;
    if (dismissed()) return false;
    if (document.getElementById('avg-survey')) return false;
    return true;
  }

  const CSS = `
.avg-survey {
  display: flex; align-items: flex-start; gap: 0.75rem;
  margin: 0 0 1.25rem; padding: 0.6rem 0.6rem 0.6rem 0.9rem;
  border: 1px solid var(--color-border-mid, #cbd5e1);
  border-left: 3px solid var(--color-brand-blue, #2e4a7d);
  border-radius: 4px;
  background: var(--color-card, #ffffff);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  color: var(--color-ink, #0f172a);
  font-family: var(--font-body, inherit);
  line-height: 1.5; max-width: none;
}
.avg-survey__body { flex: 1 1 auto; }
.avg-survey__title { margin: 0 0 0.15rem; font-weight: 700; color: var(--color-ink, #0f172a); }
.avg-survey__text { margin: 0; }
.avg-survey__text a { color: var(--color-brand-blue, #2e4a7d); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
.avg-survey__close {
  flex: none; min-width: 32px; min-height: 32px; margin: -0.15rem 0;
  border: 0; border-radius: 4px; background: transparent;
  color: var(--color-ink-muted, #475569); font-size: 1.25rem; line-height: 1; cursor: pointer;
}
.avg-survey__close:hover { background: var(--color-tint-strong, #e2e8f0); color: var(--color-ink, #0f172a); }
.avg-survey__close:focus-visible { outline: 2px solid var(--color-focus, #2e4a7d); outline-offset: 2px; }
/* pages whose <main> has no padding of its own */
.avg-survey-wrap { max-width: 1200px; margin: 0 auto 1rem; padding: 1.5rem 24px 0; box-sizing: border-box; }
.avg-survey-wrap .avg-survey { margin-bottom: 0; }
@media (max-width: 640px) { .avg-survey-wrap { padding-inline: 16px; } }
/* homepage: no breadcrumb above it, so give it room under the nav */
.home-survey { padding-top: 1.5rem; }
.home-survey .avg-survey { margin-bottom: 0; }
@media print { .avg-survey, .home-survey, .avg-survey-wrap { display: none; } }`;

  function surveyHref() {
    const page = location.pathname.replace(/\.html$/, '') || '/';
    return `${SURVEY_URL}?source=site&page=${encodeURIComponent(page)}`;
  }

  function build() {
    const box = document.createElement('aside');
    box.id = 'avg-survey';
    box.className = 'avg-survey';
    box.setAttribute('aria-label', 'Reader survey');
    box.setAttribute('data-pagefind-ignore', '');
    box.innerHTML = `
      <div class="avg-survey__body">
      <p class="avg-survey__title">Survey: please help!</p>
      <p class="avg-survey__text">I'm thinking about a paid London add-on, with the guide and the data staying free.
      <a href="${surveyHref()}" target="_blank" rel="noopener">Help shape it in a 3-minute survey</a>.</p>
      </div>
      <button type="button" class="avg-survey__close" aria-label="Close the survey invitation">&times;</button>`;
    const close = () => {
      remember();
      const wrap = box.parentElement;
      box.remove();
      if (wrap && (wrap.classList.contains('home-survey') || wrap.classList.contains('avg-survey-wrap'))) wrap.hidden = true;
    };
    box.querySelector('a').addEventListener('click', close);
    box.querySelector('button').addEventListener('click', close);
    return box;
  }

  // A page can say exactly where it goes with <div data-survey-banner>
  // (the homepage does). Otherwise: under the breadcrumb, and under the
  // "Part of ..." line when there is one.
  function anchor() {
    const mount = document.querySelector('[data-survey-banner]');
    if (mount) return { mount };
    const main = document.querySelector('main');
    if (!main) return null;
    let after = main.querySelector('.avg-crumbs');
    if (after && after.nextElementSibling && after.nextElementSibling.classList.contains('avg-partof')) {
      after = after.nextElementSibling;
    }
    return { main, after };
  }

  function render() {
    if (!shouldShow()) return;
    const a = anchor();
    if (!a) return;
    if (a.mount && a.mount.parentElement) a.mount.parentElement.removeAttribute('hidden');
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    const box = build();
    if (a.mount) a.mount.replaceWith(box);
    else if (a.after) a.after.insertAdjacentElement('afterend', box);
    else if (parseFloat(getComputedStyle(a.main).paddingLeft) >= 8) a.main.insertAdjacentElement('afterbegin', box);
    else {
      // <main> with no padding of its own (About, Privacy, 404): give the
      // banner the same centred width and breathing room as the content.
      const wrap = document.createElement('div');
      wrap.className = 'avg-survey-wrap';
      // Line it up with the page's heading, which sets the text column.
      const h1 = a.main.querySelector('h1');
      const w = h1 ? Math.round(h1.getBoundingClientRect().width) : 0;
      if (w > 320) wrap.style.maxWidth = `calc(${w}px + 48px)`;
      wrap.appendChild(box);
      a.main.insertAdjacentElement('afterbegin', wrap);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();

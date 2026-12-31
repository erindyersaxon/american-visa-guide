/*
   American Visa Guide: Shared site chrome (nav + footer)
   Single source of truth for nav and footer markup on every page.
   Styles live in /css/nav.css.

   Mounts into <div id="nav-placeholder"> if present, otherwise
   replaces the page's first <nav> element.
 */

(function () {
  'use strict';

  /* Sitewide policy banner. Flip BANNER_ENABLED to true to show it, and
     update BANNER_HTML for the notice of the day. Styles: .site-banner
     in /css/nav.css. */
  const BANNER_ENABLED = false;

  const BANNER_HTML = `
<div class="site-banner" role="region" aria-label="Site policy notice">
  <div class="site-banner-inner">
    <span class="site-banner-label">Interviews rescheduled</span>
    <p>Canceled September interviews are being rescheduled by email, sometimes for the next day. First interview, new date, or called back after a 221(g)? <a href="/guide/interview">Start here &rarr;</a></p>
  </div>
</div>
`;

  /* Top nav: five sections plus one call to action. Labels follow
     docs/site-labels.md. About, Glossary, Privacy and Support live in the
     footer; the wordmark is the home link. */
  const NAV_HTML = `
<nav class="site-nav" role="navigation" aria-label="Main navigation">
  <div class="nav-container">

    <a href="/" class="nav-brand" aria-label="The American Visa Guide: home">
      <span class="wordmark" aria-hidden="true">
        <svg class="wm-sparkles" viewBox="26 8 174 160" aria-hidden="true" focusable="false"><path class="a" d="M132 32C157.4 74.6 157.4 74.6 200 100C157.4 125.4 157.4 125.4 132 168C106.6 125.4 106.6 125.4 64 100C106.6 74.6 106.6 74.6 132 32Z"/><path class="b" d="M54 8C64.5 25.5 64.5 25.5 82 36C64.5 46.5 64.5 46.5 54 64C43.5 46.5 43.5 46.5 26 36C43.5 25.5 43.5 25.5 54 8Z"/><path class="a" d="M48 135C53.6 144.4 53.6 144.4 63 150C53.6 155.6 53.6 155.6 48 165C42.4 155.6 42.4 155.6 33 150C42.4 144.4 42.4 144.4 48 135Z"/></svg>
        <span>The</span> <span class="wm-caret"><svg viewBox="0 0 20 28" preserveAspectRatio="none" focusable="false"><polyline points="1,27 10,1 19,27"/></svg><span class="wm-note">American Visa</span></span> <span class="wm-last">Guide</span>
      </span>
    </a>

    <button class="nav-toggle" aria-expanded="false" aria-controls="nav-menu" aria-label="Toggle navigation menu">
      <span class="nav-toggle-bar"></span>
      <span class="nav-toggle-bar"></span>
      <span class="nav-toggle-bar"></span>
    </button>

    <ul class="nav-menu" id="nav-menu" role="list">
      <li class="nav-item--group">
        <button type="button" class="nav-link nav-group-toggle" data-navpage="guide" aria-expanded="false" aria-controls="nav-guide-menu">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/>
          </svg>
          Guide
          <svg class="nav-caret" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <ul class="nav-submenu" id="nav-guide-menu" role="list">
          <li>
            <a href="/guide" class="nav-sublink" data-navsub="guide">
              <span class="nav-sublink-title">Visa guide</span>
              <span class="nav-sublink-desc">Every stage and tool, I-130 to interview to US entry</span>
            </a>
          </li>
          <li>
            <a href="/life" class="nav-sublink" data-navsub="life">
              <span class="nav-sublink-title">Life in the USA</span>
              <span class="nav-sublink-desc">Your first weeks and first year after landing</span>
            </a>
          </li>
          <li>
            <a href="/naturalization" class="nav-sublink" data-navsub="naturalization">
              <span class="nav-sublink-title">Naturalization</span>
              <span class="nav-sublink-desc">Becoming a US citizen, step by step</span>
            </a>
          </li>
        </ul>
      </li>
      <li>
        <a href="/data" class="nav-link" data-navpage="data">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
          Data
        </a>
      </li>
      <li>
        <a href="/news" class="nav-link" data-navpage="news">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9h4"/><line x1="10" y1="7" x2="18" y2="7"/><line x1="10" y1="11" x2="18" y2="11"/><line x1="10" y1="15" x2="15" y2="15"/>
          </svg>
          News
        </a>
      </li>
      <li>
        <a href="/tools" class="nav-link" data-navpage="tools">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
          </svg>
          Tools
        </a>
      </li>
      <li class="nav-item--search">
        <a href="/search" class="nav-link nav-link--search" data-navpage="search">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          Search
        </a>
      </li>
      <li class="nav-item--cta">
        <a href="https://forms.fillout.com/t/dTRqnkx9uxus" class="nav-link nav-link--cta" target="_blank" rel="noopener noreferrer" data-navpage="submit">
          Submit your timeline
          <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          <span class="visually-hidden-nav">(opens in a new tab)</span>
        </a>
      </li>
    </ul>
    <span class="route-line nav-route" aria-hidden="true"><i></i><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b><i></i></span>
  </div>
</nav>`;


  const FOOTER_HTML = `
<footer class="avg-footer" role="contentinfo">
  <div class="avg-footer__container">
    <div class="avg-footer__note">
      <p class="avg-footer__note-hd"><strong>Not legal advice</strong></p>
      <p>I'm Erin, and I'm not a lawyer. This is an independent guide, informed by members who have been through it. It is not affiliated with the US Embassy London, the US Department of State or USCIS.</p>
      <p>Everything here is general information. Rules, fees and wait times change, so check the official source, <a href="https://travel.state.gov/content/travel/en/us-visas/immigrate.html" rel="noopener">travel.state.gov</a>, before you act. If your case is complicated, talk to an immigration lawyer, through the <a href="https://www.aila.org/" target="_blank" rel="noopener noreferrer">American Immigration Lawyers Association (AILA)</a>, or an <a href="https://www.justice.gov/eoir/recognition-accreditation-roster-reports" target="_blank" rel="noopener noreferrer">accredited representative</a>.</p>
    </div>
    <div class="avg-footer__cols">
      <div>
        <p class="avg-footer__hd">Contact</p>
        <a href="mailto:AmericanVisaGuideInfo@gmail.com">AmericanVisaGuideInfo<wbr>@gmail.com</a>
      </div>
      <div>
        <p class="avg-footer__hd">About</p>
        <a href="/about">About this site</a><br>
        <a href="/about/editorial-policy">Editorial policy</a><br>
        <a href="/about/corrections">Corrections</a><br>
        <a href="/about/up-to-date">How up to date is this site?</a><br>
        <a href="/glossary">Glossary</a>
      </div>
      <div>
        <p class="avg-footer__hd">Legal</p>
        <a href="/privacy">Privacy policy</a>
        <button type="button" class="avg-footer__linkbtn" data-consent-open>Cookie settings</button>
      </div>
      <div>
        <p class="avg-footer__hd">Support</p>
        <a href="https://ko-fi.com/erinsaidwhat" class="avg-footer__kofi" target="_blank" rel="noopener noreferrer">&#9749; Buy me a coffee</a><br>
        <a href="/about/funding">How this site is funded</a>
      </div>
    </div>
    <p class="avg-footer__copyright">&copy; American Visa Guide &middot; Text and data under <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a> &middot; <a href="/data/methodology#reuse-hd">How to cite</a></p>
  </div>
</footer>`;

  /* "Something wrong on this page?", one closed line under the page history.
     mountProblem gives the email link the page's name and address. */
  const CONTACT = 'AmericanVisaGuideInfo@gmail.com';
  const PROBLEM_HTML = `
<details class="page-problem">
  <summary>Something wrong on this page?</summary>
  <p>Tell me what looks wrong. A link to a source helps, but you don&rsquo;t need one. Leave out case numbers and personal details.</p>
  <p><strong><a data-problem-email>Email me about this page</a></strong></p>
  <p>The email opens with this page&rsquo;s name and address filled in. If nothing opens, write to <a href="mailto:${CONTACT}">${CONTACT}</a>. When a page got a fact wrong, I fix it and add it to the <a href="/about/corrections">corrections log</a>.</p>
</details>`;

  /* Which nav item lights up, by the first part of the address: every page
     lives under its section (/tools/green-sheet, /tools/workbook,
     /naturalization/oath). Addresses not listed (home, about, privacy) light
     nothing. 'guide', 'life' and 'naturalization' light the Guide button and
     the matching item in its menu. The embassy interview is Stage 6 of the
     guide, so /guide/interview and /public-charge light Visa guide. */
  const ACTIVE_MAP = {
    'guide': 'guide',
    'glossary': 'guide',
    'life': 'life',
    'naturalization': 'naturalization',
    'public-charge': 'guide',
    'data': 'data',
    'news': 'news',
    'tools': 'tools',
    'search': 'search',
  };

  const GUIDE_SECTIONS = { guide: 1, life: 1, naturalization: 1 };

  function mount() {
    const target = document.getElementById('nav-placeholder') || document.querySelector('nav');
    if (!target) return;

    const tpl = document.createElement('template');
    tpl.innerHTML = NAV_HTML.trim();
    const nav = tpl.content.firstElementChild;
    target.replaceWith(nav);

    // Skip link: inject one only if the page doesn't already have its own
    if (!document.querySelector('.skip-link')) {
      const main = document.querySelector('main[id]');
      if (main) {
        const skip = document.createElement('a');
        skip.href = '#' + main.id;
        skip.className = 'skip-link';
        skip.textContent = 'Skip to main content';
        document.body.insertBefore(skip, document.body.firstChild);
      }
    }

    mountBanner(nav);
    watchMasthead(nav);
    markActive(nav);
    wireToggle(nav);
    wireGroup(nav);
    mountProblem();
    mountFooter();
  }

  function mountBanner(nav) {
    if (!BANNER_ENABLED) return;
    if (document.querySelector('.site-banner')) return;
    // Pages that carry the live notice already say the same thing.
    if (document.querySelector('[data-live-notice], .page-live-notice, .stage-alert, .alert-banner')) return;
    if (!nav.parentNode) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = BANNER_HTML.trim();
    nav.parentNode.insertBefore(tpl.content.firstElementChild, nav);
  }

  /* The desktop homepage opens with the full banner (.tg-banner). The small
     wordmark joins the menu bar once that banner has scrolled away. */
  function watchMasthead(nav) {
    const masthead = document.querySelector('.tg-banner');
    if (!masthead || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('site-nav--under-masthead', entries[entries.length - 1].isIntersecting);
    }).observe(masthead);
  }

  function mountProblem() {
    // Search and "page not found" have neither, so they get no link.
    const history = document.querySelector('details.page-history');
    const next = document.querySelector('.stage-prevnext');
    if (!history && !next) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = PROBLEM_HTML.trim();
    const fold = tpl.content.firstElementChild;

    const h1 = document.querySelector('h1');
    const name = location.pathname === '/' || !h1 ? 'Homepage' : h1.innerText.replace(/\s+/g, ' ').trim();
    // The canonical address leaves out anything a reader added to the link.
    const canonical = document.querySelector('link[rel="canonical"]');
    const address = canonical ? canonical.href : location.origin + location.pathname;
    const body = ['Page: ' + address, '', 'What looks wrong:', '', '', 'Link to a source, if you have one:', ''].join('\r\n');
    fold.querySelector('[data-problem-email]').href = 'mailto:' + CONTACT
      + '?subject=' + encodeURIComponent('Something wrong: ' + name) + '&body=' + encodeURIComponent(body);

    if (history) history.after(fold);
    else next.before(fold);
  }

  function mountFooter() {
    const target = document.getElementById('footer-placeholder') || document.querySelector('footer');
    if (!target) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = FOOTER_HTML.trim();
    target.replaceWith(tpl.content.firstElementChild);
  }

  function markActive(nav) {
    const first = window.location.pathname.split('/')[1] || '';
    const active = ACTIVE_MAP[first.replace(/\.html$/, '')];
    if (!active) return;

    if (GUIDE_SECTIONS[active]) {
      const group = nav.querySelector('.nav-group-toggle[data-navpage="guide"]');
      if (group) group.classList.add('nav-link--active');
      const sub = nav.querySelector('.nav-sublink[data-navsub="' + active + '"]');
      if (sub) sub.setAttribute('aria-current', 'page');
      return;
    }
    const link = nav.querySelector('.nav-link[data-navpage="' + active + '"]');
    if (link) {
      link.setAttribute('aria-current', 'page');
      link.classList.add('nav-link--active');
    }
  }

  /* Guide disclosure menu. On wide screens it opens as a dropdown; in the
     hamburger menu its items are always listed, so the button is inert there
     (CSS hides the caret). */
  function wireGroup(nav) {
    const btn = nav.querySelector('.nav-group-toggle');
    const panel = btn && document.getElementById(btn.getAttribute('aria-controls'));
    if (!btn || !panel) return;

    // Matches the hamburger breakpoint in /css/nav.css
    const stacked = window.matchMedia('(max-width: 900px)');

    function setOpen(open) {
      // In the stacked phone menu the items are always shown, so the
      // button reports itself as expanded and ignores clicks.
      const shown = stacked.matches || open;
      btn.setAttribute('aria-expanded', String(shown));
      panel.classList.toggle('is-open', !stacked.matches && open);
    }

    setOpen(false);
    if (stacked.addEventListener) {
      stacked.addEventListener('change', function () { setOpen(false); });
    }

    btn.addEventListener('click', function () {
      if (stacked.matches) return;
      setOpen(!panel.classList.contains('is-open'));
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-item--group')) setOpen(false);
    });

    nav.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) {
        setOpen(false);
        btn.focus();
        e.stopPropagation();
      }
    });

    // Close when focus leaves the group (Tab past the last item)
    btn.parentElement.addEventListener('focusout', function (e) {
      if (!btn.parentElement.contains(e.relatedTarget)) setOpen(false);
    });
  }

  function wireToggle(nav) {
    const toggle = nav.querySelector('.nav-toggle');
    const menu = nav.querySelector('.nav-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function () {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      menu.classList.toggle('is-open', !expanded);
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.site-nav') && menu.classList.contains('is-open')) {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* Keeps a form name such as I-130 or DS-260 on one line. A browser may
     otherwise break the line after the hyphen. Each name goes in an <avg-form>
     element (styled in nav.css), which no span rule on a page can match. */
  const FORM_NAME = /\b[A-Z]{1,3}-\d+[A-Za-z]{0,3}\b/g;
  const KEEP_OUT = 'avg-form, script, style, noscript, template, textarea, select, svg, code, pre, [contenteditable]';

  function keepForms(node) {
    const parent = node.parentElement;
    if (!parent || node.data.search(FORM_NAME) < 0 || parent.closest(KEEP_OUT)) return;
    const style = getComputedStyle(parent);
    if (style.whiteSpace === 'nowrap') return;
    const parts = document.createDocumentFragment();
    let end = 0;
    for (const m of node.data.matchAll(FORM_NAME)) {
      const form = document.createElement('avg-form');
      form.textContent = m[0];
      parts.append(node.data.slice(end, m.index), form);
      end = m.index + m[0].length;
    }
    parts.append(node.data.slice(end));
    // A flex or grid box lays out each child apart, so its text stays one child.
    if (/flex|grid|box/.test(style.display)) {
      const line = document.createElement('avg-line');
      line.append(parts);
      node.replaceWith(line);
    } else {
      node.replaceWith(parts);
    }
  }

  function keepFormsIn(root) {
    if (root.nodeType === Node.TEXT_NODE) { keepForms(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(keepForms);
  }

  // The page as it loads, then whatever other scripts add to it.
  function start() {
    mount();
    keepFormsIn(document.body);
    new MutationObserver((changes) => changes.forEach((c) => c.addedNodes.forEach(keepFormsIn)))
      .observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  /* The page history at the foot of a page is folded. Open it for a link that
     points at it, such as "What changed" under the title. A second click on
     the same link sends no hashchange, so listen for the click as well. */
  const openHistory = (hash) => {
    const el = /history$/.test(hash) && document.getElementById(hash.slice(1));
    if (el && el.matches('details.page-history')) el.open = true;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) openHistory(a.hash);
  });
  window.addEventListener('hashchange', () => openHistory(location.hash));
  openHistory(location.hash);
})();

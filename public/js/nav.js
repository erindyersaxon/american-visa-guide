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

  /* Identity strip: who runs the site, what it is not, and where the
     official answer lives. Sits above the nav on every page. */
  const IDENTITY_HTML = `
<div class="site-identity">
  <p class="site-identity__inner"><a href="/about">Independent guide by Erin</a> (informed by applicants). Not affiliated with the US Embassy, State Department or USCIS. General information, not legal advice. <a href="/about/editorial-policy">How pages are checked</a>. Official source: <a href="https://travel.state.gov/content/travel/en/us-visas/immigrate.html" rel="noopener">travel.state.gov</a></p>
</div>
`;

  /* Top nav: five sections plus one call to action. Labels follow
     docs/site-labels.md. About, Glossary, Privacy and Support live in the
     footer; the brand mark is the home link. */
  const NAV_HTML = `
<nav class="site-nav" role="navigation" aria-label="Main navigation">
  <div class="nav-container">

    <a href="/" class="nav-brand" aria-label="American Visa Guide: home">
      <span class="nav-brand-mark" aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24">
          <rect width="24" height="24" rx="5" fill="#f8fafc"/>
          <path d="M4 5 h5.5 L13.5 12 L9.5 19 H4 L8 12 Z" fill="#bf3b3b"/>
          <path d="M11 5 h5.5 L20.5 12 L16.5 19 H11 L15 12 Z" fill="#2e4a7d"/>
        </svg>
      </span>
      <span class="nav-brand-text">American <span>Visa</span> Guide</span>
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
              <span class="nav-sublink-desc">Every stage, from the I-130 to US entry</span>
            </a>
          </li>
          <li>
            <a href="/guide/interview" class="nav-sublink" data-navsub="interview">
              <span class="nav-sublink-title">Embassy interview</span>
              <span class="nav-sublink-desc">Prepare, the questions, the day, and after</span>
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
  </div>
</nav>`;


  const FOOTER_HTML = `
<footer class="avg-footer" role="contentinfo">
  <div class="avg-footer__container">
    <div class="avg-footer__note">
      <p class="avg-footer__note-hd"><strong>Disclaimer</strong></p>
      <p>The information provided on this website is for general educational and informational purposes only and does not constitute legal advice. Immigration policies, fees, and USCIS processing times change frequently and may not reflect the most current developments. Reading this content does not create an attorney-client relationship... because I am not an attorney. You should consult a qualified immigration attorney or <a href="https://www.justice.gov/eoir/recognition-accreditation-roster-reports" target="_blank" rel="noopener noreferrer">accredited representative</a> regarding your specific immigration situation before taking action. You can find an immigration attorney through the <a href="https://www.aila.org/" target="_blank" rel="noopener noreferrer">American Immigration Lawyers Association (AILA)</a>.</p>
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

  /* Which nav item lights up, by the first part of the address: every page
     lives under its section (/tools/green-sheet, /tools/workbook,
     /naturalization/oath). Addresses not listed (home, about, privacy) light
     nothing. 'life' and 'naturalization' light the Guide button and the
     matching item in its menu, and so do 'interview' (Stages 6 and 7)
     and 'public-charge', which light Embassy interview. */
  const ACTIVE_MAP = {
    'guide': 'guide',
    'glossary': 'guide',
    'life': 'life',
    'naturalization': 'naturalization',
    'public-charge': 'interview',
    'data': 'data',
    'news': 'news',
    'tools': 'tools',
    'search': 'search',
  };

  const GUIDE_SECTIONS = { guide: 1, life: 1, naturalization: 1, interview: 1 };

  // Stages 6 and 7 light Embassy interview in the Guide menu, not Visa guide.
  const INTERVIEW_PATH = /^\/guide\/(interview|after-interview)(\/|\.html|$)/;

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

    mountIdentity(nav);
    mountBanner(nav);
    markActive(nav);
    wireToggle(nav);
    wireGroup(nav);
    mountFooter();
  }

  function mountIdentity(nav) {
    if (document.querySelector('.site-identity') || !nav.parentNode) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = IDENTITY_HTML.trim();
    nav.parentNode.insertBefore(tpl.content.firstElementChild, nav);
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

  function mountFooter() {
    const target = document.getElementById('footer-placeholder') || document.querySelector('footer');
    if (!target) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = FOOTER_HTML.trim();
    target.replaceWith(tpl.content.firstElementChild);
  }

  function markActive(nav) {
    const first = window.location.pathname.split('/')[1] || '';
    const active = INTERVIEW_PATH.test(window.location.pathname) ? 'interview' : ACTIVE_MAP[first.replace(/\.html$/, '')];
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  /* Reader survey banner, on the homepage and /news only: one notice
     above the content at most (EDITORIAL_STANDARDS_REVIEW.md, H1). It lives in
     its own file, which decides whether to show (closed already, past its
     end date) and where. To stop it everywhere, set SURVEY_BANNER_SRC to ''. */
  const SURVEY_BANNER_SRC = '/js/survey-banner.js?v=20261205d';
  const SURVEY_PAGES = ['/', '/index', '/news'];
  const surveyHere = SURVEY_PAGES.includes(location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/');
  if (SURVEY_BANNER_SRC && surveyHere && !document.querySelector('script[src*="/js/survey-banner.js"]')) {
    const s = document.createElement('script');
    s.src = SURVEY_BANNER_SRC;
    s.defer = true;
    document.head.appendChild(s);
  }
})();

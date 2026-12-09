/*
   Interview question bank: category and topic filters, search, and
   flashcards, on /guide/interview/questions. Moved from the old
   /interview/questions page on 9 December 2026.

   Reads window.AVG_INTERVIEW_QB from /js/interview-questions.js (edit the
   questions there). Needs the #qb-tool markup on the page; it shows that
   markup and hides the static [data-question-bank] list, which stays for
   readers without JavaScript. Deep links: ?theme=<key>&cat=<id>.
   "Got it" marks stay in localStorage under avg-qb-known, the same key the
   old page used, so returning readers keep their progress.
   Load after interview-questions.js, at the end of <body>.
 */
(function () {
  'use strict';
  var DATA = window.AVG_INTERVIEW_QB;
  var tool = document.getElementById('qb-tool');
  if (!DATA || !tool) return;
  // The tool replaces the static list that readers without JavaScript see.
  tool.hidden = false;
  document.querySelectorAll('[data-question-bank]').forEach(function (el) { el.hidden = true; });
  var CATEGORIES = DATA.CATEGORIES, THEMES = DATA.THEMES, QUESTIONS = DATA.QUESTIONS;
  var STORAGE_KEY = 'avg-qb-known';

  // Give every question a stable id (index) for progress tracking.
  QUESTIONS.forEach(function (q, i) { q._id = i; });

  var els = {
    category: document.getElementById('qb-category'),
    theme: document.getElementById('qb-theme'),
    search: document.getElementById('qb-search'),
    searchField: document.getElementById('qb-search-field'),
    count: document.getElementById('qb-count'),
    themes: document.getElementById('qb-themes'),
    empty: document.getElementById('qb-empty'),
    tabBank: document.getElementById('tab-bank'),
    tabFlash: document.getElementById('tab-flash'),
    bank: document.getElementById('qb-mode-bank'),
    flash: document.getElementById('qb-mode-flashcards'),
  };

  // Category options
  CATEGORIES.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c.id; o.textContent = c.label;
    els.category.appendChild(o);
  });

  // Topic options, from the question themes
  THEMES.forEach(function (t) {
    var o = document.createElement('option');
    o.value = t.key; o.textContent = t.label;
    els.theme.appendChild(o);
  });

  // Deep links: /guide/interview/questions?theme=publiccharge&cat=...
  (function () {
    var params = new URLSearchParams(window.location.search);
    var th = params.get('theme'), ct = params.get('cat');
    if (th && THEMES.some(function (t) { return t.key === th; })) els.theme.value = th;
    if (ct && CATEGORIES.some(function (c) { return c.id === ct; })) els.category.value = ct;
  })();

  function matchesCategory(q, cat) {
    if (cat === 'all') return true;
    if (q.cats === 'all') return true;
    return Array.isArray(q.cats) && q.cats.indexOf(cat) !== -1;
  }

  function currentList() {
    var cat = els.category.value;
    var theme = els.theme.value;
    var term = (els.search.value || '').trim().toLowerCase();
    return QUESTIONS.filter(function (q) {
      if (!matchesCategory(q, cat)) return false;
      if (theme !== 'all' && q.theme !== theme) return false;
      if (term && q.q.toLowerCase().indexOf(term) === -1 &&
          !(q.tip && q.tip.toLowerCase().indexOf(term) !== -1)) return false;
      return true;
    });
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Bank rendering
  function renderBank() {
    var list = currentList();
    var catId = els.category.value;
    els.count.textContent = list.length + ' question' + (list.length === 1 ? '' : 's') +
      (catId === 'all' ? '' : ' · ' + shortFor(catId));
    els.themes.innerHTML = '';
    els.empty.hidden = list.length !== 0;

    THEMES.forEach(function (t) {
      var inTheme = list.filter(function (q) { return q.theme === t.key; });
      if (!inTheme.length) return;
      var section = document.createElement('div');
      section.className = 'qb-theme';
      var items = inTheme.map(function (q) {
        var tip = q.tip ? '<p class="qb-tip">' + escapeHtml(q.tip) + '</p>' : '';
        var from = q.from ? '<span class="qb-from">Reported by ' + escapeHtml(q.from) + '</span>' : '';
        return '<li class="qb-item"><p>' + escapeHtml(q.q) + '</p>' + tip + from + '</li>';
      }).join('');
      section.innerHTML =
        '<h3>' +
        escapeHtml(t.label) +
        '<span class="qb-theme-count">' + inTheme.length + '</span></h3>' +
        '<ul class="qb-list">' + items + '</ul>';
      els.themes.appendChild(section);
    });
  }

  function labelFor(id) {
    var c = CATEGORIES.filter(function (x) { return x.id === id; })[0];
    return c ? c.label : id;
  }
  function shortFor(id) {
    var c = CATEGORIES.filter(function (x) { return x.id === id; })[0];
    return c ? c.short : id;
  }
  function themeLabelFor(key) {
    var t = THEMES.filter(function (x) { return x.key === key; })[0];
    return t ? t.label : '';
  }

  // Flashcards
  var deck = [], pos = 0, catCount = 0;
  var focusEl = document.getElementById('fc-focus');
  var focusCountEl = document.getElementById('fc-focus-count');

  function loadKnown() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveKnown(map) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function buildDeck() {
    var catList = currentList();
    catCount = catList.length;
    var known = loadKnown();
    if (focusEl.checked) {
      deck = catList.filter(function (q) { return !known[q._id]; });
    } else {
      deck = catList.slice();
    }
    pos = 0;
    renderCard();
    updateStatus();
    updateFocusCount();
  }

  function updateFocusCount() {
    focusCountEl.textContent = (focusEl.checked && catCount) ? deck.length + ' left to review' : '';
  }

  function shuffle() {
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    pos = 0;
    renderCard();
  }

  var fc = {
    wrap: document.getElementById('fc-wrap'),
    empty: document.getElementById('fc-empty'),
    card: document.getElementById('fc-card'),
    inner: null,
    question: document.getElementById('fc-question'),
    tip: document.getElementById('fc-tip'),
    position: document.getElementById('fc-position'),
    theme: document.getElementById('fc-theme'),
    status: document.getElementById('fc-status'),
    known: document.getElementById('fc-known'),
    review: document.getElementById('fc-review'),
  };

  function renderCard() {
    var has = deck.length > 0;
    fc.wrap.classList.toggle('is-active', has);
    fc.empty.hidden = has;
    if (!has) {
      if (focusEl.checked && catCount > 0) {
        fc.empty.innerHTML = '<p>You’ve marked every card in this category “got it”. Untick focus mode above to run through them all again.</p>';
      } else {
        fc.empty.innerHTML = '<p>No cards in this category yet. Pick another visa category above.</p>';
      }
      return;
    }
    if (pos >= deck.length) pos = deck.length - 1;
    if (pos < 0) pos = 0;
    var q = deck[pos];
    fc.card.classList.remove('is-flipped');
    fc.question.textContent = q.q;
    if (q.tip) {
      fc.tip.textContent = q.tip;
      fc.tip.className = 'fc-tip';
    } else {
      fc.tip.textContent = 'No special prep needed: just answer honestly and consistently with your DS-260.';
      fc.tip.className = 'fc-tip-none';
    }
    fc.position.textContent = 'Card ' + (pos + 1) + ' of ' + deck.length;
    fc.theme.textContent = themeLabelFor(q.theme);
    reflectKnown(q);
  }

  function reflectKnown(q) {
    var known = loadKnown();
    var isKnown = !!known[q._id];
    fc.known.setAttribute('aria-pressed', String(isKnown));
            }

  function updateStatus() {
    var known = loadKnown();
    var total = QUESTIONS.length;
    var count = Object.keys(known).filter(function (k) { return known[k]; }).length;
    fc.status.textContent = count + ' of ' + total + ' marked “got it” across all categories.';
  }

  function flip() { fc.card.classList.toggle('is-flipped'); }
  function next() { if (pos < deck.length - 1) { pos++; renderCard(); } }
  function prev() { if (pos > 0) { pos--; renderCard(); } }

  function markKnown() {
    if (!deck.length) return;
    var q = deck[pos];
    var known = loadKnown();
    known[q._id] = true;
    saveKnown(known);
    updateStatus();
    if (focusEl.checked) {
      // In focus mode, a "got it" card drops out of the deck.
      deck.splice(pos, 1);
      if (pos >= deck.length) pos = deck.length - 1;
      renderCard();
      updateFocusCount();
    } else {
      reflectKnown(q);
      next();
    }
  }
  function markReview() {
    if (!deck.length) return;
    var q = deck[pos];
    var known = loadKnown();
    delete known[q._id];
    saveKnown(known);
    updateStatus();
    reflectKnown(q);
    updateFocusCount();
    next();
  }

  // Mode switching
  function setMode(mode) {
    var bank = mode === 'bank';
    els.tabBank.setAttribute('aria-selected', String(bank));
    els.tabFlash.setAttribute('aria-selected', String(!bank));
    els.bank.hidden = !bank;
    els.flash.hidden = bank;
    els.searchField.style.display = bank ? '' : 'none';
    els.count.style.display = bank ? '' : 'none';
    if (!bank) {
      // Default to focus mode if the user has already marked cards in this category.
      var known = loadKnown();
      focusEl.checked = currentList().some(function (q) { return known[q._id]; });
      buildDeck();
    }
  }

  // Wire up
  els.category.addEventListener('change', function () {
    renderBank();
    if (!els.flash.hidden) buildDeck();
  });
  els.theme.addEventListener('change', function () {
    renderBank();
    if (!els.flash.hidden) buildDeck();
  });
  els.search.addEventListener('input', renderBank);
  els.tabBank.addEventListener('click', function () { setMode('bank'); });
  els.tabFlash.addEventListener('click', function () { setMode('flash'); });

  focusEl.addEventListener('change', buildDeck);
  fc.card.addEventListener('click', flip);
  document.getElementById('fc-flip').addEventListener('click', function (e) { e.stopPropagation(); flip(); });
  document.getElementById('fc-next').addEventListener('click', next);
  document.getElementById('fc-prev').addEventListener('click', prev);
  document.getElementById('fc-shuffle').addEventListener('click', shuffle);
  fc.known.addEventListener('click', markKnown);
  fc.review.addEventListener('click', markReview);
  document.getElementById('fc-reset').addEventListener('click', function () {
    saveKnown({});
    buildDeck();
    fc.status.textContent = 'Progress reset. All cards are back in the deck.';
  });

  document.addEventListener('keydown', function (e) {
    if (els.flash.hidden) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight') { next(); }
    else if (e.key === 'ArrowLeft') { prev(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
  });

  renderBank();
  setMode('bank');

})();

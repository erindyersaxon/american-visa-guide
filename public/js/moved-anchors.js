/*
   American Visa Guide: old links into Stages 1, 2, 6 and the 221(g) page.
   On 8 December 2026 /guide/i130 and /guide/nvc became overview pages, and
   their long sections moved to child pages (/guide/i130/filing,
   /guide/nvc/financial and so on). Links from Discord, forums and bookmarks
   still point at the old sections: /guide/nvc#nvc_4. Loaded in the <head>
   of those pages only, so the jump happens before the page draws.
   On 9 December 2026 /guide/interview (Stage 6) split the same way, into
   prepare, questions, on-the-day and experiences.
   Also on 9 December 2026 /interview/221g moved to
   /guide/after-interview/221g (vercel.json redirects it, and the browser
   keeps the #anchor); its prevention sections went to the Prepare page.
   Later on 9 December 2026 the /interview hub closed. vercel.json sends it
   to /guide/interview, so its old anchors (#handed, #waiting and so on)
   arrive here. A target with its own #anchor is used as it stands; any
   other target gets the old anchor added.
   On 10 December 2026 /life split the same way, into /life/first-30-days,
   /life/tax and five more pages.
   Links inside the site point straight at the new pages.
 */
(function () {
  'use strict';
  var MOVED = {
    '/life': {
      'first-weeks': '/life/first-30-days',
      'life-address': '/life/first-30-days',
      'life-carry': '/life/first-30-days',
      'life-biometrics': '/life/first-30-days',
      'life_9': '/life/first-30-days',
      'life-health': '/life/first-30-days',
      'life_1': '/life/first-30-days',
      'life_2': '/life/first-30-days',
      'life_aaa': '/life/first-30-days',
      'life_library': '/life/first-30-days',
      'life_3': '/life/first-30-days',
      'first-year': '/life/first-year',
      'life_2a': '/life/first-year',
      'life_3a': '/life/first-year',
      'life_3b': '/life/first-year',
      'tax': '/life/tax',
      'life_4': '/life/tax',
      'life_5': '/life/tax',
      'life_6': '/life/tax',
      'life_7': '/life/tax',
      'life_7a': '/life/tax',
      'life_8': '/life/tax',
      'keeping': '/life/keeping-your-green-card',
      'life-i751': '/life/keeping-your-green-card',
      'life-pending': '/life/keeping-your-green-card',
      'life-perm-res': '/life/keeping-your-green-card',
      'visiting-uk': '/life/visiting-the-uk',
      'life-dual-travel': '/life/visiting-the-uk',
      'life-uk-passport': '/life/visiting-the-uk',
      'life-uk-child': '/life/visiting-the-uk',
      'life-nhs': '/life/visiting-the-uk',
      'life_10': '/life/visiting-the-uk',
      'citizenship': '/life/citizenship',
      'life-n400-prep': '/life/citizenship',
      'life-cca': '/life/citizenship',
      'community': '/life/community',
      'community-data': '/life/community',
      'settled': '/life/community',
      'airports': '/life/community',
      'timelines': '/life/community',
      'gc-ssn-section': '/life/community'
    },
    '/guide/i130': {
      'evidence-ranking': '/guide/i130/evidence',
      'proxy-marriage': '/guide/i130/evidence',
      'marry-before-filing': '/guide/i130/evidence',
      'filing-i130': '/guide/i130/filing',
      'dcf-london': '/guide/i130/filing',
      'linking-i130': '/guide/i130/filing',
      'visiting-while-pending': '/guide/i130/while-you-wait',
      'which-office': '/guide/i130/while-you-wait',
      'uscis-api-check': '/guide/i130/while-you-wait',
      'petitioner-interview': '/guide/i130/petitioner-interview',
      'fixing-mistakes': '/guide/i130/mistakes-and-denials',
      'if-denied': '/guide/i130/mistakes-and-denials'
    },
    '/guide/nvc': {
      'nvc_3': '/guide/nvc/financial',
      'part-6-income': '/guide/nvc/financial',
      'uscis-online-account-number': '/guide/nvc/financial',
      'nvc_4': '/guide/nvc/financial',
      'petitioner-abroad-tax': '/guide/nvc/financial',
      'nvc_9': '/guide/nvc/financial',
      'nvc_5': '/guide/nvc/documents',
      'nvc_8': '/guide/nvc/documents',
      'nvc_6': '/guide/nvc/documents',
      'nvc_7': '/guide/nvc/dq',
      'dq-notice': '/guide/nvc/dq',
      'nvc-strategic-hold': '/guide/nvc/dq'
    },
    '/guide/interview': {
      'officers': '/guide/interview/questions',
      'questions': '/guide/interview/questions',
      'arrival': '/guide/interview/on-the-day',
      'passport-sticker': '/guide/interview/on-the-day',
      'what-to-bring': '/guide/interview/on-the-day',
      'no-document-check': '/guide/interview/on-the-day',
      'structure': '/guide/interview/on-the-day',
      'community': '/guide/interview/experiences',
      'oct6-reports': '/guide/interview/experiences',
      'first': '/guide/interview#situation',
      'reinterview': '/guide/interview/reinterview',
      'handed': '/guide/after-interview/221g#what',
      'waiting': '/guide/after-interview#post'
    },
    '/guide/after-interview/221g': {
      'financial': '/guide/interview/prepare',
      'domicile': '/guide/interview/prepare',
      'prevent': '/guide/interview/prepare',
      'reinterview': '/guide/interview/reinterview',
      'security': '/guide/after-interview/administrative-processing',
      'dualuse': '/guide/after-interview/administrative-processing'
    }
  };
  function go() {
    var page = MOVED[location.pathname.replace(/\.html$/, '').replace(/\/$/, '')];
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (page && Object.prototype.hasOwnProperty.call(page, id)) {
      var to = page[id];
      location.replace(to.indexOf('#') > -1 ? to : to + '#' + id);
    }
  }
  go();
  window.addEventListener('hashchange', go);
})();

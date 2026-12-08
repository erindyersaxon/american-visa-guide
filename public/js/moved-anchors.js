/*
   American Visa Guide: old links into Stage 1 and Stage 2.
   On 8 December 2026 /guide/i130 and /guide/nvc became overview pages, and
   their long sections moved to child pages (/guide/i130/filing,
   /guide/nvc/financial and so on). Links from Discord, forums and bookmarks
   still point at the old sections: /guide/nvc#nvc_4. Loaded in the <head>
   of the two overview pages only, so the jump happens before the page draws.
   Links inside the site point straight at the new pages.
 */
(function () {
  'use strict';
  var MOVED = {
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
    }
  };
  function go() {
    var page = MOVED[location.pathname.replace(/\.html$/, '').replace(/\/$/, '')];
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (page && Object.prototype.hasOwnProperty.call(page, id)) {
      location.replace(page[id] + '#' + id);
    }
  }
  go();
  window.addEventListener('hashchange', go);
})();

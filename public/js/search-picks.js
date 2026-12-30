/*
   American Visa Guide: the "Best match" answers on /search.

   Hand-picked pages for common searches, shown above the results. To add one,
   add a row: the words people type (lower case), the page, and its label.
   A match must be the whole search, so "medical expedite" does not get the
   "medical" pick. test/search-picks.test.js checks that every page and anchor
   exists and that no search has two answers.
 */
(function () {
  'use strict';

  const PICKS = [
    { q: ['acro', 'police certificate', 'police certificates', 'police check'], url: '/guide/nvc/documents#sec-police-certificate-decision-tree', title: 'Police certificates: which ones you need' },
    { q: ['fee', 'fees', 'cost', 'costs', 'how much', 'how much does it cost'], url: '/tools/process-summary', title: 'The process on one page, with the main fees' },
    { q: ['nvc fee', 'nvc fees', 'nvc'], url: '/guide/nvc', title: 'Stage 2: National Visa Center (NVC)' },
    { q: ['immigrant fee', 'uscis immigrant fee', 'green card fee'], url: '/guide/after-interview#sec-uscis-immigrant-fee-235', title: 'The USCIS Immigrant Fee' },
    { q: ['expedite', 'expedited', 'expedite request', 'urgent'], url: '/guide/nvc#expedite', title: 'If you need NVC to go faster' },
    { q: ['joint sponsor', 'joint sponsors', 'co-sponsor', 'cosponsor'], url: '/tools/i864-household', title: 'Do I need a joint sponsor? The I-864 household calculator' },
    { q: ['i-864', 'i864', 'affidavit of support'], url: '/guide/nvc/financial', title: 'The I-864 and financial documents' },
    { q: ['ds-260', 'ds260'], url: '/guide/nvc/documents#sec-step-6-ds-260', title: 'The DS-260' },
    { q: ['dq', 'documentarily qualified'], url: '/guide/nvc/dq', title: 'Documentarily Qualified (DQ)' },
    { q: ['221(g)', '221g', '221 g', 'green sheet', 'refused'], url: '/guide/after-interview/221g', title: 'Handed a 221(g)' },
    { q: ['administrative processing', 'ap'], url: '/guide/after-interview/administrative-processing', title: 'Administrative processing' },
    { q: ['public charge'], url: '/public-charge', title: 'Public charge' },
    { q: ['domicile'], url: '/guide/domicile', title: 'Petitioner domicile' },
    { q: ['medical', 'medical exam', 'visamedicals'], url: '/guide/medical', title: 'Stage 5: Medical exam' },
    { q: ['interview letter', 'il', 'il drop', 'interview letter drop'], url: '/guide/waiting', title: 'Stage 3: Waiting for the interview letter' },
    { q: ['interview questions', 'questions'], url: '/guide/interview/questions', title: 'Interview questions' },
    { q: ['interview'], url: '/guide/interview', title: 'Stage 6: Embassy interview' },
    { q: ['how long', 'how long does it take', 'timeline', 'wait times', 'processing time', 'processing times'], url: '/data/how-long', title: 'How long will it take?' },
    { q: ['rfe', 'request for evidence'], url: '/guide/i130/rfe', title: 'If you get an RFE' },
    { q: ['i-130', 'i130'], url: '/guide/i130', title: 'Stage 1: USCIS / I-130' },
    { q: ['green card'], url: '/guide/us-entry#green-card', title: 'Your green card after you land' },
    { q: ['ssn', 'social security', 'social security number'], url: '/guide/us-entry#ssn', title: 'Your Social Security number' },
  ];

  function norm(term) {
    return String(term || '').toLowerCase().replace(/[?.!]+$/, '').replace(/\s+/g, ' ').trim();
  }

  function pickFor(term) {
    const t = norm(term);
    return (t && PICKS.find((p) => p.q.includes(t))) || null;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { PICKS, pickFor };
  if (typeof window !== 'undefined') window.AVGSearchPicks = { pickFor };
})();

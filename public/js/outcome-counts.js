/*
   Live interview outcome counts for /guide/interview/experiences.
   Reads outcomes from /api/data (the same tally as the data page) and fills
   the [data-outcome] and [data-outcomes-asof] elements. The page carries dated
   numbers in its HTML; they stay, date included, unless the response is whole.
   Browser: window.AVGOutcomes. Node (tests): module.exports.
 */
(function (root) {
  'use strict';

  const KEYS = ['approved', 'cleared', 'not_approved', 'visa_pause', 'denied', 'public_charge', 'travel_ban'];

  // { counts, iso, label }, or null to keep the numbers already on the page.
  // The total must equal its parts, so a new category cannot go unlisted.
  function view(data) {
    const o = data && data.outcomes;
    const at = new Date((data && data.meta && data.meta.last_updated) || NaN);
    if (!o || isNaN(at)) return null;
    const isCount = function (n) { return Number.isInteger(n) && n >= 0; };
    if (!KEYS.every(function (k) { return isCount(o[k]); }) || !isCount(o.total) || o.total === 0) return null;
    if (KEYS.reduce(function (sum, k) { return sum + o[k]; }, 0) !== o.total) return null;
    const counts = { total: o.total };
    KEYS.forEach(function (k) { counts[k] = o[k]; });
    return {
      counts: counts,
      iso: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at),
      label: new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'long', year: 'numeric' }).format(at),
    };
  }

  function render(doc, v) {
    if (!v) return;
    doc.querySelectorAll('[data-outcome]').forEach(function (el) {
      const n = v.counts[el.getAttribute('data-outcome')];
      if (n !== undefined) el.textContent = String(n);
    });
    doc.querySelectorAll('[data-outcomes-asof]').forEach(function (el) {
      el.setAttribute('datetime', v.iso);
      el.textContent = v.label;
    });
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { KEYS, view }; return; }
  root.AVGOutcomes = { KEYS, view };
  root.fetch('/api/data')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (json) { render(root.document, view(json)); })
    .catch(function () { /* keep the dated numbers */ });
})(typeof window !== 'undefined' ? window : this);

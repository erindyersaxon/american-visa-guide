/*
   American Visa Guide: the live status line on the /data landing page.
   Fetches /api/data (aggregated server-side) and falls back to FB, the last
   figures we could load, if the API can't be reached. js/data-status.js
   writes the sentence; this file only fetches and fills #data-status.
   The /data subpages and /data/dashboard draw from js/av-charts.js instead.
   Needs js/data-status.js loaded first.
 */
(function () {
  'use strict';
  /* FB keeps only what the status line reads: the latest drop, in the
     /api/data shape. It has no next window, because a fixed one expires. */
  const FB = {
    meta: { total_members: 302 }, // as of 28 December 2026; not shown on the page
    il_schedule: {
      recent_drops: [
        { date:'2026-07-14', dq_to:'2026-04-14' },
      ],
    },
  };

  /* Map the /api/data response into the shapes AVGDataStatus.statusLine reads */
  function fromApiData(d) {
    const sched = d.il_schedule || {};
    const drops = (sched.recent_drops || []).map(r => ({ drop_date: r.date, dq_date_to: r.dq_to }));
    const win = (sched.estimated_next_window || '').split(' to ').map(s => s.trim());
    const stats = { next_drop_window_start: win[0] || null, next_drop_window_end: win[1] || null };
    return { drops, stats };
  }

  function renderStatus(drops, stats, usedFallback) {
    const host = document.getElementById('data-status');
    if (!host || !window.AVGDataStatus) return;
    const textEl = host.querySelector('.dsx-status__text');
    if (!textEl) return;
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    const line = window.AVGDataStatus.statusLine(drops, stats, today, window.AVGDataStatus.HOLD);
    const lead = document.createElement('strong');
    lead.textContent = line.lead;
    const rest = (line.rest ? ' ' + line.rest : '') +
      (usedFallback ? ' These are the last figures the site could load.' : '');
    textEl.replaceChildren(lead, document.createTextNode(rest));
  }

  async function boot() {
    let d, usedFallback = false;
    try {
      const res = await fetch('/api/data');
      if (!res.ok) throw new Error('http ' + res.status);
      d = await res.json();
      if (!d || !d.meta) throw new Error('empty');
    } catch {
      d = FB;
      usedFallback = true;
    }
    const { drops, stats } = fromApiData(d);
    renderStatus(drops, stats, usedFallback);
  }

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', boot)
    : boot();
})();

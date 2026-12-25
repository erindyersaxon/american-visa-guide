/*
   American Visa Guide: the one-line interview letter status on /data.

   statusLine(drops, stats, today) -> { lead, rest }
     drops  newest first, each { drop_date, dq_date_to } (ISO dates), as
            fromApiData builds them in js/data-pages.js
     stats  { next_drop_window_start, next_drop_window_end } (ISO or null)
     today  a Date at UTC midnight

   The window states follow renderBanner (delayed, in range, approaching,
   outside). A drop in the last 7 days, inclusive, wins over all of them.
   Wording: docs/superpowers/specs/2026-11-26-data-section-split-design.md.
 */
(function () {
  'use strict';

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const DAY = 86400000;

  function parse(iso) { return iso ? new Date(iso + 'T00:00:00Z') : null; }
  function long(date) {
    return date.getUTCDate() + ' ' + MONTHS[date.getUTCMonth()] + ' ' + date.getUTCFullYear();
  }
  function daysBetween(a, b) { return Math.round((b - a) / DAY); }

  /* Whole days from an ISO date (or date-time) to today's UTC midnight.
     js/data-pages.js uses this too, so every page counts the same way. */
  function daysSince(iso, today) {
    if (!iso) return null;
    return daysBetween(parse(String(iso).slice(0, 10)), today);
  }

  /* While HOLD is set, the page shows no next-drop estimate and no DQ range.
     Erin set it on 10 December 2026: two letters reported on 7 December
     are too few to show which DQ dates the drop reached, and re-interviews
     and other backlogs make the next drop impossible to estimate. Set HOLD
     to null to go back to the window states. On 19 December 2026 the note
     added that one of the two letters went to a case transferred from
     another embassy; /api/data leaves that case out of the drops. On
     25 December 2026 Erin confirmed 7 December as a drop day: the other
     letter went to a case DQ'd in late May 2026, reported on Reddit. */
  const HOLD = {
    from: '2026-12-07',
    note: 'London sent a drop of interview letters on 7 December 2026. One went to a case Documentarily Qualified (DQ), meaning NVC had accepted all its documents, in late May 2026.',
  };
  const NO_ESTIMATE = "I can't estimate the next drop yet.";

  function heldLine(drops, today, hold) {
    const last = (drops || [])[0];
    const lastDate = parse(last && last.drop_date);
    if (lastDate && lastDate >= parse(hold.from)) {
      const n = daysBetween(lastDate, today);
      if (n <= 7) return { lead: 'New interview letters went out on ' + long(lastDate) + '.', rest: NO_ESTIMATE };
      return { lead: NO_ESTIMATE, rest: 'London last sent letters on ' + long(lastDate) + ', ' + n + (n === 1 ? ' day ago.' : ' days ago.') };
    }
    // The drop before the held one: its reach is known from the tracker.
    const dq = parse(last && last.dq_date_to);
    return { lead: NO_ESTIMATE, rest: hold.note + (!lastDate ? '' : dq ? ' The drop before it, on ' + long(lastDate) + ', reached DQ dates up to ' + long(dq) + '.' : ' The drop before it was on ' + long(lastDate) + '.') };
  }

  function statusLine(drops, stats, today, hold) {
    if (hold) return heldLine(drops, today, hold);
    const s = stats || {};
    const last = (drops || [])[0];
    const lastDate = parse(last && last.drop_date);
    const start = parse(s.next_drop_window_start);
    const end = parse(s.next_drop_window_end) || start;

    if (lastDate && daysBetween(lastDate, today) <= 7) {
      const dq = parse(last.dq_date_to);
      return {
        lead: 'New interview letters went out on ' + long(lastDate) + '.',
        rest: dq ? 'They covered cases Documentarily Qualified (DQ) by ' + long(dq) + '.' : '',
      };
    }

    const lastDq = parse(last && last.dq_date_to);
    const cutoff = lastDq ? ', for cases Documentarily Qualified (DQ) by ' + long(lastDq) : '';
    let ago;
    if (lastDate) {
      const n = daysBetween(lastDate, today);
      ago = 'London last sent letters on ' + long(lastDate) + ', ' + n + (n === 1 ? ' day ago' : ' days ago') + cutoff + '.';
    } else {
      ago = "I don't have a date for London's last letters yet.";
    }
    const expect = start ? 'Members expect the next interview letters from ' + long(start) + '.' : '';

    if (start) {
      const untilStart = daysBetween(today, start);
      const noDropInWindow = !lastDate || lastDate < start;
      if (today > end && noDropInWindow) {
        return { lead: 'No new interview letters yet.', rest: ago };
      }
      if (today >= start && today <= end) {
        return { lead: 'Letters could go out any day.', rest: ago };
      }
      if (untilStart > 0 && untilStart <= 7) {
        const lastShort = lastDate ? 'London last sent letters on ' + long(lastDate) + cutoff + '.' : ago;
        return { lead: 'Letters may go out soon.', rest: expect + ' ' + lastShort };
      }
    }
    // /api/data sends no window once the last one has passed.
    if (!start) return { lead: NO_ESTIMATE, rest: ago };
    return { lead: 'No letters expected yet.', rest: ago + ' ' + expect };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { statusLine, daysSince, HOLD };
  if (typeof window !== 'undefined') window.AVGDataStatus = { statusLine, daysSince, HOLD };
})();

// Calculations behind /data/dashboard. Each one turns member records or
// official figures into the rows a chart draws. /api/dashboard runs them on
// the server, so member records never reach the browser; the page receives
// only these results.
//
// The rules follow /api/data (api/data.js and api/_lib/phases.js), so the
// dashboard and the other data pages give the same figures.
//
// registerCalcs(dash, d3) calls dash.calc(id, {inputs, title, description, fn})
// once per calculation. d3 needs sum, median, quantileSorted, groups and
// ascending: api/dashboard.js passes the small stand-in from d3-lite.js.

import { batchKeys, batchWait, buildPhases, dqQuarters, GROUPS, listedBatches, londonIntervals, phaseCases, withholdSmall } from './phases.js'
import { medianMargin } from './uncertainty.js'

export function registerCalcs(dash, d3) {
  dash.calc('member_rows', {
    inputs: ['members'],
    title: 'Member records, cleaned as the site cleans them',
    description: 'Drops milestone dates later than today (data-entry errors), takes the rescheduled interview date where a member reported one, and flags standard cases: not expedited, and not moved to London from another embassy.',
    fn: (members) => {
      const todayEnd = new Date(); todayEnd.setUTCHours(23, 59, 59, 999);
      const PAST_ONLY = ['dq_date', 'interview_letter', 'i130_approval', 'sent_to_dos', 'nvc_welcome_letter', 'nvc_fees_paid', 'nvc_docs_submitted', 'passport_in_hand'];
      return members.map(m => {
        const r = {...m};
        for (const f of PAST_ONLY) if (r[f] && new Date(r[f]) > todayEnd) r[f] = null;
        r.next_interview = r.interview_change_type ? (r.new_interview_at ? String(r.new_interview_at).slice(0, 10) : null) : r.interview;
        r.passport_from = r.next_interview;
        r.standard = !(r.interview_expedited === true || r.interview_expedited === 'true') && !r.transferred;
        return r;
      });
    }
  });

  dash.calc('phases', {
    inputs: ['member_rows'],
    title: 'Wait at each step',
    description: 'The same steps /api/data reports, from the same code (api/_lib/phases.js): median and middle-half range of days. Most steps use the last 180 days of starts, widened until at least 30 finished cases count. DQ to letter and letter to interview count back from the latest start that has finished, beginning with 90 days. Still waiting leaves out members who have reported a later step. Unaccounted counts members in the DQ to letter window whose DQ date a letter has passed but who logged no letter or later step. Over limit counts gaps left out for being longer than the step\'s limit.',
    fn: (member_rows) => {
      const deduped = member_rows, standard = member_rows.filter(r => r.standard), now = new Date();
      const stage = Object.fromEntries(GROUPS.map(g => [g.key, g.label]));
      const intervals = londonIntervals({deduped, standard, now});
      return buildPhases({deduped, standard, intervals}, {now}).map((p, i) => ({
        step: i + 1, label: p.label.replace(' → ', ' to '), stage: stage[p.group],
        median_days: p.median, p25_days: p.p25, p75_days: p.p75, n: p.n, still_waiting: p.still_waiting,
        unaccounted: p.unaccounted, over_limit: p.over_limit,
        window_days: p.window_days, window_end: intervals[p.key]?.window_end ?? null}));
    }
  });

  dash.calc('dq_quarters', {
    inputs: ['member_rows'],
    title: 'Wait for an interview letter, by fiscal quarter of DQ',
    description: 'Standard cases grouped by the federal fiscal quarter of their DQ date (the year starts on 1 October, so Oct–Dec 2025 is FY2026 Q1). Median and middle half of days from DQ to interview letter. A quarter is complete once a regular IL drop has reached a DQ date on or after its last day; until then its median is null, because only the quickest cases have letters. Quarters with fewer than 5 members are left out, and the median needs 10 letters. The same rows as /api/data dq_quarters.',
    fn: (member_rows) => {
      const deduped = member_rows, standard = member_rows.filter(r => r.standard), now = new Date();
      return dqQuarters({standard, intervals: londonIntervals({deduped, standard, now}), now});
    }
  });

  dash.calc('letter_margin', {
    inputs: ['member_rows'],
    title: 'Margin for the letter wait',
    description: 'How far chance could move the median wait from DQ to interview letter, redrawing whole letter batches. The same figure as /api/data?methods=1. Null with fewer than 5 batches or 10 members.',
    fn: (member_rows) => {
      const deduped = member_rows, standard = member_rows.filter(r => r.standard), now = new Date();
      const intervals = londonIntervals({deduped, standard, now});
      const phases = buildPhases({deduped, standard, intervals}, {now});
      const {groups, low, high, approximate} = medianMargin(phaseCases({deduped, standard, intervals, phases, now}).dq_to_il);
      const few = phases.find(p => p.key === 'dq_to_il').suppressed;
      return [{groups, low: few ? null : low, high: few ? null : high, approximate}];
    }
  });

  dash.calc('end_to_end', {
    inputs: ['member_rows', 'phases'],
    title: 'Whole wait, I-130 approval to passport back',
    description: 'Each standard (not expedited) member\'s own days from I-130 approval to passport in hand, for members who reported both dates. Totals of zero or less, or over 3 years, are left out as entry errors. Gives the median, the middle half, the count, the span of passport dates, and the sum of the step medians (leaving out the medical steps, which sit inside the interview wait) for comparison. The median of members\' totals differs from the sum of step medians, because each step\'s median comes from a different group of members. The margin (margin_low to margin_high days) is how far chance could move the median, redrawing members who shared an interview letter batch together, as for the letter wait; null with fewer than 10 members or 5 groups, approximate with fewer than 10 groups.',
    fn: (member_rows, phases) => {
      const day = 864e5;
      const sum_of_step_medians = phases.filter(p => p.stage !== 'Interview stage' && p.median_days != null).reduce((a, p) => a + p.median_days, 0);
      const standard = member_rows.filter(r => r.standard), batch = batchKeys(standard);
      const done = standard.filter(r => r.i130_approval && r.passport_in_hand)
        .map((r, i) => ({total: Math.round((new Date(r.passport_in_hand) - new Date(r.i130_approval)) / day), back: String(r.passport_in_hand).slice(0, 10),
          group: batch.get(r) || `member ${r.id ?? i}`}))
        .filter(r => r.total > 0 && r.total <= 1095);
      const v = done.map(r => r.total).sort((a, b) => a - b), n = v.length;
      if (!n) return [{n: 0, median_days: null, p25_days: null, p75_days: null, first_back: null, last_back: null, sum_of_step_medians,
        margin_low: null, margin_high: null, margin_groups: 0, margin_approximate: true}];
      // Members in one letter batch share part of their wait, so they are redrawn together.
      const m = medianMargin(done.map(r => ({days: r.total, group: r.group})));
      const hide = n < 10 || m.low == null;
      const q = (p) => { const i = (n - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return Math.round(v[lo] + (v[hi] - v[lo]) * (i - lo)); };
      const backs = done.map(r => r.back).sort();
      return [{n, median_days: q(0.5), p25_days: q(0.25), p75_days: q(0.75), first_back: backs[0], last_back: backs[n - 1], sum_of_step_medians,
        margin_low: hide ? null : Math.floor(m.low), margin_high: hide ? null : Math.ceil(m.high), margin_groups: m.groups, margin_approximate: m.approximate}];
    }
  });

  dash.calc('il_drops', {
    inputs: ['member_rows'],
    title: 'Interview letter drops',
    description: 'Standard (not expedited) members\' letter times, grouped into one drop wherever letters came within 2 days of the last. Members with no DQ date are not counted. A single letter with no time at the start of the record is left out. Each drop gets its first letter\'s date, the London time the community observed (or else the first letter\'s), the DQ dates its members reported (oldest, middle half and newest), the interview dates they reported, and the days since the previous drop. The middle wait from DQ to letter is null with fewer than 5 members.',
    fn: (member_rows) => {
      const day = 864e5, daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / day);
      const observed = {'2026-07-14': '14:53', '2026-06-29': '15:02', '2026-05-29': '14:52', '2026-05-28': '14:52', '2026-04-17': '16:02', '2026-03-31': '15:16', '2026-03-04': '14:08', '2026-02-13': '13:51', '2026-01-15': '13:53', '2026-01-01': '13:59', '2025-12-11': '13:55', '2025-11-26': '15:03', '2025-11-11': '14:02', '2025-10-10': '15:03', '2025-09-11': '15:38', '2025-09-10': '15:03', '2025-08-11': '15:09', '2025-07-21': '15:00', '2025-06-06': '15:31'};
      const ukTime = (d) => new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(d);
      const clusters = listedBatches(member_rows.filter(r => r.standard && r.interview_letter && r.dq_date)).map(members => ({members}));
      const dates = clusters.map(c => new Date(Math.min(...c.members.map(r => new Date(r.interview_letter)))).toISOString().slice(0, 10));
      return clusters.map((c, i) => {
        const first = new Date(Math.min(...c.members.map(r => new Date(r.interview_letter))));
        const dq = c.members.map(r => String(r.dq_date).slice(0, 10)).sort();
        // Middle half of the drop's DQ dates, so one stalled case can't widen the core.
        const t = dq.map(s => Date.parse(s + 'T00:00:00Z')), q = (p) => { const i = (t.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return new Date(Math.round(t[lo] + (t[hi] - t[lo]) * (i - lo))).toISOString().slice(0, 10); };
        const iv = c.members.filter(r => r.interview && String(r.interview).slice(0, 10) > String(r.interview_letter).slice(0, 10)).map(r => String(r.interview).slice(0, 10)).sort();
        return {drop_date: dates[i], time_london: observed[dates[i]] || ukTime(first), gap_days: i ? daysBetween(dates[i - 1], dates[i]) : null,
          dq_from: dq[0], dq_p25: q(0.25), dq_p75: q(0.75), dq_to: dq[dq.length - 1], ils_issued: c.members.length, median_wait: batchWait(c.members), interview_from: iv[0] || null, interview_to: iv[iv.length - 1] || null};
      }).reverse();
    }
  });

  dash.calc('awaiting_il', {
    inputs: ['member_rows'],
    title: 'Members waiting for an interview letter',
    description: 'Standard members with a DQ date and no letter, counting only DQ dates after the latest DQ date a recorded regular letter has reached, by DQ month. Missing letters do not establish current status.',
    fn: (member_rows) => {
      const std = member_rows.filter(r => r.standard);
      const frontier = std.filter(r => r.dq_date && r.interview_letter).map(r => String(r.dq_date).slice(0, 10)).sort().pop() || null;
      const dqs = std.filter(r => r.dq_date && !r.interview_letter).map(r => String(r.dq_date).slice(0, 10)).filter(d => !frontier || d > frontier);
      const thisMonth = new Date().toISOString().slice(0, 7), by = {};
      for (const d of dqs) { const m = d.slice(0, 7); const c = by[m] || (by[m] = {dq_month: m, members_waiting: 0, oldest_dq: d, newest_dq: d}); c.members_waiting++; if (d < c.oldest_dq) c.oldest_dq = d; if (d > c.newest_dq) c.newest_dq = d; }
      return Object.values(by).sort((a, b) => a.dq_month < b.dq_month ? -1 : 1).map(r => ({...r, month_in_progress: r.dq_month === thisMonth ? 'yes' : 'no'}));
    }
  });

  dash.calc('outcomes', {
    inputs: ['member_rows'],
    title: 'Interview outcomes',
    description: 'Members by the outcome status the database derives from their interview and resolution answers. Members not approved whose answers cite INA 212(a)(4) or public charge, or the travel ban under INA 212(f), are counted on their own.',
    fn: (member_rows) => {
      const pc = r => (r.public_charge === true || r.public_charge === 'true') && (r.outcome_status === 'not_approved' || r.outcome_status === 'denied');
      const tb = r => !pc(r) && (r.travel_ban === true || r.travel_ban === 'true') && ['visa_pause', 'not_approved', 'denied'].includes(r.outcome_status);
      return [['approved', 'Approved at interview'], ['cleared', '221(g), later approved'], ['not_approved', '221(g), not yet approved'], ['public_charge', 'Refused under 212(a)(4), public charge'], ['visa_pause', 'Held by the visa pause'], ['travel_ban', 'Refused under 212(f), travel ban'], ['denied', 'Refused']]
        .map(([k, outcome]) => ({outcome, members: member_rows.filter(r => k === 'public_charge' ? pc(r) : k === 'travel_ban' ? tb(r) : r.outcome_status === k && !pc(r) && !tb(r)).length}));
    }
  });

  dash.calc('passport_return', {
    inputs: ['member_rows'],
    title: 'Days from interview to passport, by delivery method',
    description: 'Days from the interview that issued the visa to passport in hand, for pick-ups (methods starting "pick") and deliveries ("mail" or "delivery"). Gaps of zero or less are left out; mean and median are rounded.',
    fn: (member_rows) => {
      const day = 864e5, daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / day);
      const stat = (arr) => { const v = arr.filter(n => n !== null && n > 0).sort((a, b) => a - b), n = v.length; if (!n) return null;
        return {median_days: n % 2 ? v[(n - 1) / 2] : Math.round((v[n / 2 - 1] + v[n / 2]) / 2), avg_days: Math.round(v.reduce((a, b) => a + b, 0) / n), min_days: v[0], max_days: v[n - 1], n}; };
      const has = member_rows.filter(r => r.passport_from && r.passport_in_hand), m = r => String(r.passport_delivery_method || '').toLowerCase().trim();
      return [['Mail Boxes Etc pick-up', has.filter(r => m(r).startsWith('pick'))], ['Royal Mail delivery', has.filter(r => m(r) === 'mail' || m(r) === 'delivery')]]
        .map(([method, rs]) => ({method, ...stat(rs.map(r => daysBetween(r.passport_from, r.passport_in_hand)))}));
    }
  });

  dash.calc('entry_airports', {
    inputs: ['member_rows'],
    title: 'Where members entered the US',
    description: 'Each member\'s first listed port of entry, named by its airport code (or a keyword where no code was given), as the site groups them. Ports fewer than 5 members used are added together in one last row.',
    fn: (member_rows) => {
      const NAMES = {DUB: 'Dublin pre-clearance', SNN: 'Shannon pre-clearance', YUL: 'Montreal pre-clearance', YYZ: 'Toronto pre-clearance', YVR: 'Vancouver pre-clearance', YYC: 'Calgary pre-clearance', YEG: 'Edmonton pre-clearance', YOW: 'Ottawa pre-clearance', YHZ: 'Halifax pre-clearance', YWG: 'Winnipeg pre-clearance', AUH: 'Abu Dhabi pre-clearance', AUA: 'Aruba pre-clearance', BDA: 'Bermuda pre-clearance', NAS: 'Nassau pre-clearance',
        ATL: 'Atlanta', AUS: 'Austin', BNA: 'Nashville', BOS: 'Boston', BWI: 'Baltimore', CLE: 'Cleveland', CLT: 'Charlotte', CVG: 'Cincinnati', DEN: 'Denver', DFW: 'Dallas/Fort Worth', DTW: 'Detroit', EWR: 'Newark', IAD: 'Washington Dulles', IAH: 'Houston', JFK: 'New York JFK', LAS: 'Las Vegas', LAX: 'Los Angeles', MCO: 'Orlando', MIA: 'Miami', MSP: 'Minneapolis', ORD: "Chicago O'Hare", PDX: 'Portland', PHL: 'Philadelphia', PHX: 'Phoenix', PIT: 'Pittsburgh', RDU: 'Raleigh-Durham', SAN: 'San Diego', SEA: 'Seattle', SFO: 'San Francisco', SJU: 'San Juan', SLC: 'Salt Lake City', STL: 'St Louis', TPA: 'Tampa'};
      const KW = [['dublin', 'DUB'], ['shannon', 'SNN'], ['montreal', 'YUL'], ['toronto', 'YYZ'], ['vancouver', 'YVR'], ['calgary', 'YYC'], ['edmonton', 'YEG'], ['ottawa', 'YOW'], ['halifax', 'YHZ'], ['winnipeg', 'YWG'], ['abu dhabi', 'AUH'], ['aruba', 'AUA'], ['bermuda', 'BDA'], ['nassau', 'NAS'], ['boston', 'BOS'], ['seattle', 'SEA'], ['phoenix', 'PHX'], ['atlanta', 'ATL'], ['los angeles', 'LAX'], ['chicago', 'ORD'], ['dulles', 'IAD'], ['newark', 'EWR'], ['jfk', 'JFK'], ['dallas', 'DFW'], ['denver', 'DEN'], ['orlando', 'MCO'], ['san juan', 'SJU'], ['austin', 'AUS'], ['philadelphia', 'PHL'], ['houston', 'IAH'], ['miami', 'MIA'], ['san francisco', 'SFO']];
      const norm = (raw) => {
        if (!raw) return null; let s = String(raw).trim();
        if (s.startsWith('[')) { try { const a = JSON.parse(s); s = Array.isArray(a) ? String(a[0] || '') : s; } catch (e) { /* keep text */ } s = s.trim(); }
        if (!s) return null; s = s.split(';')[0].trim();
        if (/^land border/i.test(s)) return s;
        const cm = s.toUpperCase().match(/\(([A-Z]{3})\)/); let code = cm ? cm[1] : null;
        if (!code) { const lo = s.toLowerCase(); for (const [k, c] of KW) if (lo.includes(k)) { code = c; break; } }
        if (!code) return s;
        return NAMES[code] ? `${NAMES[code]} (${code})` : code;
      };
      const c = {}; for (const r of member_rows) { const l = norm(r.entry_location); if (l) c[l] = (c[l] || 0) + 1; }
      const {counts, withheld, withheld_total} = withholdSmall(c);
      return Object.entries(counts).filter(([, n]) => n != null).map(([airport, members]) => ({airport, members})).sort((a, b) => b.members - a.members || (a.airport < b.airport ? -1 : 1))
        .concat(withheld ? [{airport: `${withheld} other ports, fewer than 5 members each`, members: withheld_total, other: true}] : []);
    }
  });

  dash.calc('member_states', {
    inputs: ['member_rows'],
    title: 'Members by US state',
    description: 'Members by the US state they reported living in. Counts below 5 are withheld (null).',
    fn: (member_rows) => {
      const c = {}; for (const r of member_rows) { const s = String(r.us_state || '').trim(); if (s) c[s] = (c[s] || 0) + 1; }
      return Object.entries(withholdSmall(c).counts).map(([state, members]) => ({state, members})).sort((a, b) => b.members - a.members || (a.state < b.state ? -1 : 1));
    }
  });

  dash.calc('tracker_waits', {
    inputs: ['member_rows'],
    title: 'Members\' I-130 waits',
    description: 'Months from priority date to I-130 approval (days divided by 30.4375, to one decimal) for each member approved from January 2025, by approval month. Waits over five years are left out as data-entry errors.',
    fn: (member_rows) => member_rows.filter(r => r.i130_priority_date && r.i130_approval && String(r.i130_approval) >= '2025-01')
      .map(r => ({approval_month: String(r.i130_approval).slice(0, 7), days: Math.round((new Date(r.i130_approval) - new Date(r.i130_priority_date)) / 864e5)}))
      .filter(r => r.days > 0 && r.days <= 1826).map(r => ({approval_month: r.approval_month, months_waited: Math.round(r.days / 30.4375 * 10) / 10}))
      .sort((a, b) => a.approval_month < b.approval_month ? -1 : 1)
  });

  dash.calc('tracker_visas', {
    inputs: ['member_rows'],
    title: 'Members\' visa approvals by month',
    description: 'Members by the month of their visa approval date.',
    fn: (member_rows) => {
      const c = {}; for (const r of member_rows) if (r.visa_approval_date) { const m = String(r.visa_approval_date).slice(0, 7); c[m] = (c[m] || 0) + 1; }
      return Object.keys(c).sort().map(month => ({month, tracker_approvals: c[month]}));
    }
  });

  dash.calc('visa_categories', {
    inputs: ['member_rows', 'london_visa_categories'],
    title: 'Members by visa type, beside all London visas',
    description: 'Members by the visa category they reported (CR1/IR1 as spouses, IR2 and CR2/IR2 as children, IR5 as parents, F4 and family preference as F1 to F4), beside the State Department count for London.',
    fn: (member_rows, london_visa_categories) => {
      const map = {'CR1/IR1': 'Husbands and wives of US citizens (CR1, IR1)', 'IR5': 'Parents of US citizens (IR5)', 'IR2': 'Children under 21 of US citizens (IR2, CR2)', 'CR2/IR2': 'Children under 21 of US citizens (IR2, CR2)', 'F4': 'Other relatives in the F1 to F4 queues', 'Family preference': 'Other relatives in the F1 to F4 queues'};
      const c = {}; for (const r of member_rows) { const k = map[String(r.visa_category || '').trim()]; if (k) c[k] = (c[k] || 0) + 1; }
      return london_visa_categories.map(r => ({who_the_visa_is_for: r.who_the_visa_is_for, members: c[r.who_the_visa_is_for] || 0, all_london: +r.all_london}));
    }
  });

  dash.calc('key_stats', {
    inputs: ['member_rows', 'il_drops', 'awaiting_il'],
    title: 'Headline member figures',
    description: 'Members counted; share of members with an interview outcome who were approved, 221(g) clearances included; latest DQ date any letter reached; last drop; average days between drops (gaps over 40 days left out); members waiting; expedited cases.',
    fn: (member_rows, il_drops, awaiting_il) => {
      const withOutcome = member_rows.filter(r => r.has_outcome === true || r.has_outcome === 'true').length;
      const ok = member_rows.filter(r => r.outcome_status === 'approved' || r.outcome_status === 'cleared').length;
      const gaps = il_drops.filter(d => d.gap_days && d.gap_days <= 40);
      const latestDq = member_rows.filter(r => r.standard && r.dq_date && r.interview_letter).map(r => String(r.dq_date).slice(0, 10)).sort().pop() || null;
      return [
        {metric: 'total_members', value: member_rows.length},
        {metric: 'approval_pct', value: withOutcome ? Math.round(ok / withOutcome * 100) : null},
        {metric: 'outcomes_total', value: withOutcome},
        {metric: 'latest_dq_with_il', value: latestDq},
        {metric: 'last_il_drop', value: il_drops.length ? il_drops[0].drop_date : null},
        {metric: 'avg_gap_days', value: gaps.length ? Math.round(gaps.reduce((a, d) => a + d.gap_days, 0) / gaps.length) : 28},
        {metric: 'awaiting_il_total', value: awaiting_il.reduce((a, r) => a + r.members_waiting, 0)},
        {metric: 'expedited', value: member_rows.filter(r => r.interview_expedited === true || r.interview_expedited === 'true').length}
      ];
    }
  });

  dash.calc('awaiting_total', {
    inputs: ['awaiting_il'],
    title: 'Members waiting, total',
    description: 'Sum of members waiting across all DQ months.',
    fn: (a) => [{total: a.reduce((s, r) => s + (+r.members_waiting || 0), 0)}]
  });

  dash.calc('il_since', {
    inputs: ['il_drops'],
    title: 'Days since the last interview letter drop',
    description: 'Latest drop date in the drop history, and whole days from it to today.',
    fn: (il_drops) => {
      const last = il_drops.map(r => r.drop_date).sort().pop();
      if (!last) return [{last_drop: null, days_since: null}];
      const days = Math.floor((Date.now() - Date.parse(last + 'T00:00:00Z')) / 864e5);
      return [{last_drop: last, days_since: days}];
    }
  });

  dash.calc('ir_latest', {
    inputs: ['i130_ir'],
    title: 'Latest quarter of immediate-relative I-130 approvals',
    description: 'Approvals in the latest quarter, the same quarter a year earlier, and the change between them.',
    fn: (i130_ir) => {
      const last = i130_ir[i130_ir.length - 1], prior = i130_ir[i130_ir.length - 5];
      const a = +last.approved, b = +prior.approved;
      return [{quarter: last.quarter, approved: a, year_ago_quarter: prior.quarter, year_ago_approved: b,
        change_pct: Math.round(100 * (a / b - 1))}];
    }
  });

  dash.calc('denial_rates', {
    inputs: ['i130_ir', 'i130_pref'],
    title: 'I-130 denial rate by quarter',
    description: 'Denials divided by approvals plus denials, for immediate-relative and family preference petitions.',
    fn: (i130_ir, i130_pref) => i130_ir.map(r => {
      const p = i130_pref.find(x => x.fiscal_quarter === r.fiscal_quarter);
      const rate = (x) => x ? Math.round(1000 * +x.denied / (+x.approved + +x.denied)) / 10 : null;
      return {quarter: r.quarter, fiscal_quarter: r.fiscal_quarter, immediate_relative_pct: rate(r), preference_pct: rate(p)};
    })
  });

  dash.calc('london_median', {
    inputs: ['london_monthly'],
    title: 'Median spouse visas issued in London per month',
    description: 'Median of the monthly IR1 plus CR1 counts.',
    fn: (london_monthly) => d3.median(london_monthly, r => +r.spouse_visas)
  });

  dash.calc('esc_since_aug', {
    inputs: ['esc_monthly'],
    title: 'Approvals since August that followed an escalation',
    description: 'Spouse approvals from August 2026 on, and how many named an inquiry, expedite, review, demand letter or lawsuit.',
    fn: (esc_monthly) => {
      const rows = esc_monthly.filter(r => r.month >= '2026-08');
      const esc = d3.sum(rows, r => +r.inquiries_expedite_review + +r.demand_letter + +r.writ_of_mandamus);
      const all = esc + d3.sum(rows, r => +r.no_escalation);
      return [{approvals: all, escalated: esc, share_pct: Math.round(100 * esc / all)}];
    }
  });

  dash.calc('same_queue_medians', {
    inputs: ['esc_same'],
    title: 'Median months to approval by most formal step',
    description: 'For all spouse approvals from August 2026, whatever the priority date, with urgent expedites included.',
    fn: (esc_same) => d3.groups(esc_same, r => r.most_formal_step).map(([step, rs]) => ({
      most_formal_step: step, members: rs.length, median_months: Math.round(10 * d3.median(rs, r => +r.months_waited)) / 10
    }))
  });

  dash.calc('tracker_quarters', {
    inputs: ['tracker_waits'],
    title: 'Tracker median wait for I-130 approval by federal quarter',
    description: 'Members grouped by the fiscal quarter of their approval month; median and middle half of months waited. The middle half is null below 10 members, because in a group that small it can give away each member\'s wait.',
    fn: (tracker_waits) => {
      const qs = (m) => { const [y, mo] = m.split('-').map(Number); const s = Math.floor((mo - 1) / 3) * 3 + 1; return y + '-' + String(s).padStart(2, '0') + '-01'; };
      return d3.groups(tracker_waits, r => qs(r.approval_month)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([start, rs]) => {
        const v = rs.map(r => +r.months_waited).sort(d3.ascending);
        const q = (p) => Math.round(10 * d3.quantileSorted(v, p)) / 10, few = v.length < 10;
        return {quarter_start: start, members: v.length, median_months: q(.5), p25_months: few ? null : q(.25), p75_months: few ? null : q(.75)};
      });
    }
  });

  dash.calc('coverage', {
    inputs: ['london_monthly', 'tracker_visas'],
    title: 'Tracker approvals as a share of London spouse visas',
    description: 'Each month: spouse visas London issued, visa approvals reported to the tracker, and the share. Tracker records start May 2025.',
    fn: (london_monthly, tracker_visas) => {
      const months = Array.from(new Set([...london_monthly.map(r => r.month), ...tracker_visas.map(r => r.month)])).sort();
      const last = months[months.length - 1];
      const all = []; let [y, m] = months[0].split('-').map(Number);
      for (;;) { const k = y + '-' + String(m).padStart(2, '0'); all.push(k); if (k >= last) break; m++; if (m > 12) { m = 1; y++; } }
      return all.map(month => {
        const l = london_monthly.find(r => r.month === month), t = tracker_visas.find(r => r.month === month);
        const issued = l ? +l.spouse_visas : null;
        const tracker = month < '2025-05' ? null : (t ? +t.tracker_approvals : 0);
        return {month, issued, tracker, share_pct: issued && tracker != null ? Math.round(1000 * tracker / issued) / 10 : null};
      });
    }
  });

  dash.calc('category_shares', {
    inputs: ['visa_categories'],
    title: 'Visa category shares: members vs all London',
    description: 'Each category as a share of members who named one, and of every family visa London issued over the months the State Department figures cover.',
    fn: (visa_categories) => {
      const m = d3.sum(visa_categories, r => +r.members), l = d3.sum(visa_categories, r => +r.all_london);
      return visa_categories.map(r => ({who_the_visa_is_for: r.who_the_visa_is_for,
        members_pct: Math.round(1000 * r.members / m) / 10, all_london_pct: Math.round(1000 * r.all_london / l) / 10}));
    }
  });

  dash.calc('state_shares', {
    inputs: ['member_rows', 'member_states', 'uk_born_states', 'uk_yearly'],
    title: 'State shares: tracker members vs UK-born green cards',
    description: 'Members who gave a state, and UK-born new green card holders in fiscal year 2024 (DHS total for the year), as shares by state, largest UK-born count first. Member figures are null where fewer than 5 members gave the state.',
    fn: (member_rows, member_states, uk_born_states, uk_yearly) => {
      const mTot = member_rows.filter(r => String(r.us_state || '').trim()).length;
      const uTot = +uk_yearly.find(r => r.fiscal_year === '2024').uk_born_green_cards;
      return uk_born_states.map(r => {
        const n = member_states.find(x => x.state === r.state)?.members ?? null;
        return {state: r.state, members: n, members_pct: n == null ? null : Math.round(1000 * n / mTot) / 10,
          uk_born_green_cards: +r.uk_born_green_cards, uk_born_pct: Math.round(1000 * r.uk_born_green_cards / uTot) / 10};
      }).sort((a, b) => b.uk_born_green_cards - a.uk_born_green_cards || b.members_pct - a.members_pct || a.state.localeCompare(b.state));
    }
  });
}

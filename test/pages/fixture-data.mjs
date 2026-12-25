// Made-up data for the page checks. Nothing here is a real member or a real
// official figure: the names are "sample-member-1" and up, and every date and
// number comes from the arithmetic below, so each run gets the same data.
//
// The rows go through the real handlers in api/, so the pages receive the
// response shape the site really sends. About 300 members, as on the live site,
// because a crowded chart is where labels collide.
import { mock } from 'node:test';

// The day the checks pretend it is, for the handlers and for the browser.
export const NOW = '2026-12-22T12:00:00Z';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (date, n) => iso(Date.parse(date) + n * DAY);

// Small repeatable random numbers (mulberry32): same seed, same data.
function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LETTER_DAYS = ['2025-03-17', '2025-04-14', '2025-05-12', '2025-06-06', '2025-07-21', '2025-08-11', '2025-09-10', '2025-10-10',
  '2025-11-11', '2025-12-11', '2026-01-15', '2026-02-13', '2026-03-04', '2026-03-31', '2026-04-17', '2026-05-28', '2026-06-29', '2026-07-14'];
const STATES = ['California', 'Texas', 'New York', 'Florida', 'Massachusetts', 'Washington', 'North Carolina', 'Pennsylvania', 'Colorado', 'Georgia'];
const PORTS = ['Dublin (DUB)', 'New York (JFK)', 'Boston (BOS)', 'Washington (IAD)', 'Chicago (ORD)', 'Seattle (SEA)', 'Denver (DEN)', 'Miami (MIA)',
  'Tampa (TPA)', 'Phoenix (PHX)', 'Austin (AUS)', 'Portland (PDX)'];
// Every outcome the site shows, including the rare ones.
const OUTCOMES = [...Array(8).fill('cleared'), ...Array(4).fill('not_approved'), ...Array(3).fill('visa_pause'), 'denied', 'denied', 'public_charge', 'travel_ban'];

function memberRows() {
  const random = randomFrom(20261222);
  const between = (a, b) => a + Math.floor(random() * (b - a + 1));
  // Squaring favours the first entries, so some places have many members and some fewer than 5.
  const pick = (list) => list[Math.floor(random() ** 2 * list.length)];
  const rows = [];
  const add = (fields) => rows.push({
    id: 100000 + rows.length, username_raw: `sample-member-${rows.length + 1}`, embassy: 'London, United Kingdom',
    submitted_at: '2026-12-01T12:00:00Z', interview_expedited: false, visa_category: pick(['CR1/IR1', 'CR1/IR1', 'CR1/IR1', 'IR5', 'IR2', 'F4']),
    us_state: pick(STATES), ...fields,
  });
  // The steps before Documentarily Qualified (DQ), counted back from that date.
  const before = (dq) => {
    const docs = addDays(dq, -between(4, 40)), fees = addDays(docs, -between(5, 50));
    const welcome = addDays(fees, -between(1, 14)), sent = addDays(welcome, -between(2, 8)), approval = addDays(sent, -between(0, 3));
    return { nvc_docs_submitted: docs, nvc_fees_paid: fees, nvc_welcome_letter: welcome, sent_to_dos: sent,
      i130_approval: approval, i130_priority_date: addDays(approval, -between(420, 640)) };
  };

  // Members whose interview letter has come.
  LETTER_DAYS.forEach((letter, i) => {
    for (let k = between(9, 14); k > 0; k--) {
      const dq = addDays(letter, -between(45, 75) - (i > 13 ? 25 : 0)), interview = addDays(letter, between(40, 65));
      const status = OUTCOMES[rows.length % 11 === 0 ? rows.length / 11 : -1] || 'approved';
      const issued = status === 'approved' || status === 'cleared';
      const passport = addDays(interview, between(2, 14) + (status === 'cleared' ? 30 : 0));
      add({ ...before(dq), dq_date: dq, interview_letter: `${letter}T14:0${k % 10}:00Z`, medical: addDays(interview, -between(7, 25)), interview,
        outcome_status: status === 'public_charge' ? 'not_approved' : status === 'travel_ban' ? 'visa_pause' : status, interview_outcome: status,
        not_approved_reason: status === 'public_charge' ? 'INA 212(a)(4)' : status === 'travel_ban' ? 'INA 212(f)' : null,
        visa_approval_date: issued ? interview : null, passport_in_hand: issued ? passport : null,
        passport_delivery_method: k % 2 ? 'pick-up' : 'mail', entry_location: issued ? pick(PORTS) : null });
    }
  });
  // Members still waiting for a letter, at the NVC, or with USCIS only just done.
  for (let i = 0; i < 24; i++) { const dq = addDays('2026-07-10', i * 6); add({ ...before(dq), dq_date: dq }); }
  for (let i = 0; i < 40; i++) {
    const approval = addDays('2026-08-01', i * 3);
    add({ i130_approval: approval, i130_priority_date: addDays(approval, -between(420, 640)), sent_to_dos: addDays(approval, 2), nvc_welcome_letter: i < 25 ? addDays(approval, 7) : null });
  }
  // One late approval, so the visa charts run on past the official figures as they do live.
  add({ interview: '2026-11-10', interview_letter: '2026-10-05T14:00:00Z', interview_expedited: true, outcome_status: 'approved', visa_approval_date: '2026-11-10', passport_in_hand: '2026-11-16', passport_delivery_method: 'mail' });
  // Dates that fill the homepage's weekly cards: this week, next week and last week.
  add({ interview: '2026-12-23', medical: '2026-12-22', interview_letter: '2026-11-02T14:00:00Z' });
  add({ interview: '2026-12-29', interview_letter: '2026-11-02T14:00:00Z', interview_expedited: true });
  add({ flight: '2026-12-24' });
  add({ ...before('2026-12-16'), dq_date: '2026-12-16' });
  add({ i130_approval: '2026-12-17', i130_priority_date: '2025-06-01' });
  return rows;
}

// Rows shaped like the national_stats table. The sizes are roughly those of the
// official figures, so axis labels are as wide as the real ones.
function officialRows() {
  const rows = [];
  const month = (y, m) => new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const wave = (base, spread, i) => Math.round(base + spread * Math.sin(i * 1.3));
  const add = (source, period_type, period_start, period_label, series) => {
    for (const [name, value] of Object.entries(series)) rows.push({ source, series: name, period_type, period_start, period_label, value });
  };
  for (let i = 0; i < 12; i++) {
    add('uscis_i130_quarterly', 'quarter', month(2023, 9 + i * 3), `FY${24 + Math.floor(i / 4)} Q${(i % 4) + 1}`, {
      ir_received: wave(160000, 30000, i), ir_approved: wave(150000, 60000, i), ir_denied: wave(14000, 3000, i),
      scops_received: wave(90000, 20000, i), fod_received: wave(70000, 15000, i), scops_pending: wave(300000, 200000, i), fod_pending: wave(450000, 250000, i),
      ...(i >= 4 && { ir_median_months: wave(125, 25, i) / 10 }),
    });
  }
  for (let i = 0; i < 29; i++) {
    const ir1 = wave(75, 25, i), cr1 = wave(55, 20, i);
    add('state_iv_issuances', 'month', month(2023, 9 + i), null, {
      london_spouse_total: ir1 + cr1, london_ir1: ir1, london_cr1: cr1, london_ir2: wave(13, 5, i), london_ir5: wave(30, 10, i), london_f1: wave(9, 5, i), london_f3: wave(22, 10, i), london_f4: wave(25, 12, i),
    });
  }
  for (let y = 2015; y <= 2024; y++) {
    add('ohss_yearbook', 'fiscal_year', `${y - 1}-10-01`, `FY${y}`, {
      uk_born_new_green_cards: wave(10800, 1800, y), uk_born_naturalized: wave(10600, 1900, y), all_new_green_cards: wave(1050000, 300000, y), all_naturalized: wave(800000, 150000, y),
    });
  }
  return rows;
}

// Runs the site's own handlers on the made-up rows, with the date held at NOW
// and the database call replaced. Returns the JSON body for each endpoint.
export async function apiResponses() {
  const members = memberRows(), official = officialRows();
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture-key' };
  const realEnv = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]])), realFetch = globalThis.fetch;
  const bodies = {};
  Object.assign(process.env, env);
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => structuredClone(String(url).includes('/national_stats?') ? official : members) });
  mock.timers.enable({ apis: ['Date'], now: new Date(NOW) });
  try {
    for (const name of ['data', 'dashboard']) {
      const { default: handler } = await import(`../../api/${name}.js`);
      let status = 200, body;
      const res = { status(s) { status = s; return this; }, setHeader() { return this; }, json(b) { body = b; return this; }, end() { return this; } };
      await handler({ method: 'GET', query: {} }, res);
      const errors = Object.keys(body?.errors || {});
      if (status !== 200 || errors.length) throw new Error(`/api/${name} failed on the made-up data: ${status} ${errors}`);
      bodies[`/api/${name}`] = JSON.stringify(body);
    }
  } finally {
    mock.timers.reset();
    globalThis.fetch = realFetch;
    for (const [k, v] of Object.entries(realEnv)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  return bodies;
}

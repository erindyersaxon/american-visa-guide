// Unit tests for api/_lib/phases.js (robust statistics and the phases list).
const test = require('node:test');
const assert = require('node:assert/strict');

const NOW = new Date('2026-10-25T12:00:00Z');
const daysAgo = n => { const d = new Date(NOW); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const load = () => import('../api/_lib/phases.js');
// rows cohorted `ago` days back, each with value v
const cohort = (count, ago, v = 20) => Array.from({ length: count }, (_, i) => ({ a: daysAgo(ago + (i % 5)), v: v + (i % 7) }));

test('robustStats on 1..10', async () => {
  const P = await load();
  const s = P.robustStats([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual([s.n, s.median, s.p25, s.p75], [10, 6, 3, 8]);
  assert.equal(s.suppressed, false);
  assert.equal(s.small_sample, true);
});

test('robustStats suppresses below 10', async () => {
  const P = await load();
  assert.equal(P.robustStats([1, 2, 3, 4, 5, 6, 7, 8, 9]).suppressed, true);
});

test('rollingWindow 180 when 40 recent', async () => {
  const P = await load();
  const rows = cohort(40, 30);
  assert.equal(P.rollingWindow(rows, 'a', r => r.v, r => r.a, NOW).window_days, 180);
});

test('rollingWindow widens to 365', async () => {
  const P = await load();
  const rows = [...cohort(12, 30), ...cohort(23, 300)]; // 12 within 180 days, 35 within 365
  assert.equal(P.rollingWindow(rows, 'a', r => r.v, r => r.a, NOW).window_days, 365);
});

test('rollingWindow all reports below floor', async () => {
  const P = await load();
  const rows = cohort(20, 30);
  const s = P.rollingWindow(rows, 'a', r => r.v, r => r.a, NOW);
  assert.equal(s.window_days, null);
  assert.equal(s.n, 20);
});

// --- buildPhases ---
const plus = (iso, n) => { const d = new Date(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// one member: every milestone, `ago` days back, with fixed step gaps
const member = (i, ago, over = {}) => {
  const appr = daysAgo(ago), welcome = plus(appr, 10), fees = plus(welcome, 8), docs = plus(fees, 20),
    dq = plus(docs, 15), il = plus(dq, 80), med = plus(il, 30), iv = plus(med, 10), pp = plus(iv, 5);
  return { username_raw: `m${i}`, i130_approval: appr, nvc_welcome_letter: welcome, nvc_fees_paid: fees,
    nvc_docs_submitted: docs, dq_date: dq, interview_letter: il, medical: med, interview: iv,
    passport_from: iv, next_interview: iv, passport_in_hand: pp, interview_expedited: false, ...over }; // api/data.js sets both from the current interview
};
const INTERVALS = {
  dq_to_il: { n: 40, median: 80, p25: 70, p75: 90, p90: 99, min: 60, max: 110, suppressed: false, small_sample: false, window_days: 180, censored: 3 },
  il_to_interview: { n: 35, median: 40, p25: 35, p75: 45, p90: 50, min: 30, max: 60, suppressed: false, small_sample: false, window_days: 270, censored: 1 },
  interview_to_passport: { n: 12, median: 5, p25: 4, p75: 7, p90: 8, min: 3, max: 9, suppressed: false, small_sample: true, window_days: null, censored: 9 },
};
const build = async (deduped, standard = deduped.filter(r => !r.interview_expedited)) =>
  (await load()).buildPhases({ deduped, standard, intervals: INTERVALS }, { now: NOW });
const byKey = phases => Object.fromEntries(phases.map(p => [p.key, p]));

test('buildPhases order and groups', async () => {
  const phases = await build(Array.from({ length: 40 }, (_, i) => member(i, 300)));
  assert.deepEqual(phases.map(p => p.key), ['approval_to_welcome', 'welcome_to_fees', 'fees_to_docs', 'docs_to_dq',
    'dq_to_il', 'il_to_interview', 'il_to_medical', 'medical_to_interview', 'interview_to_passport']);
  assert.deepEqual(phases.map(p => p.group), ['nvc', 'nvc', 'nvc', 'nvc', 'waiting', 'waiting', 'interview', 'interview', 'after']);
  assert.equal(byKey(phases).welcome_to_fees.label, 'Welcome letter → fees paid');
});

test('buildPhases headline phases equal intervals', async () => {
  const p = byKey(await build(Array.from({ length: 40 }, (_, i) => member(i, 300))));
  for (const k of ['dq_to_il', 'il_to_interview', 'interview_to_passport'])
    for (const f of ['median', 'p25', 'p75', 'n', 'window_days', 'suppressed', 'small_sample'])
      assert.equal(p[k][f], INTERVALS[k][f], `${k}.${f}`);
});

test('buildPhases drops capped and negative values, and keeps same-day NVC steps', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => member(i, 300));
  rows[0] = member(0, 300, { nvc_fees_paid: plus(rows[0].nvc_welcome_letter, 95) });        // above the 90-day cap
  rows[1] = member(1, 300, { nvc_docs_submitted: plus(rows[1].nvc_fees_paid, -4) });        // before fees paid
  rows[2] = member(2, 300, { nvc_docs_submitted: rows[2].nvc_fees_paid });                  // same day: 0
  const p = byKey(await build(rows));
  assert.equal(p.welcome_to_fees.n, 39);
  // row 1, plus row 0: its later fees date now falls after its documents date. Row 2 counts as 0 days.
  assert.equal(p.fees_to_docs.n, 38);
  assert.equal(p.welcome_to_fees.median, 8);
});

test('a step most members finish the same day has a median of 0', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => {
    const m = member(i, 300);
    return i < 25 ? { ...m, nvc_fees_paid: m.nvc_welcome_letter } : m;
  });
  const s = byKey(await build(rows)).welcome_to_fees;
  assert.equal(s.n, 40);
  assert.equal(s.median, 0);
  assert.equal(s.p25, 0);
});

test('a same-day interview letter is still dropped', async () => {
  const P = await load();
  const rows = Array.from({ length: 12 }, (_, i) => {
    const m = member(i, 300);
    return i ? m : { ...m, interview_letter: m.dq_date };
  });
  assert.equal(P.londonIntervals({ deduped: rows, standard: rows, now: NOW }).dq_to_il.n, 11);
});

test('buildPhases counts a resubmitting member once', async () => {
  const rows = Array.from({ length: 35 }, (_, i) => member(i, 300));
  const p = byKey(await build(rows));
  assert.equal(p.approval_to_welcome.n, 35);
});

test('buildPhases excludes expedited from standard phases', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => member(i, 300, i < 4 ? { interview_expedited: true } : {}));
  const p = byKey(await build(rows));
  assert.equal(p.medical_to_interview.n, 36);
  assert.equal(p.il_to_medical.n, 36);
  assert.equal(p.approval_to_welcome.n, 40);
});

test('buildPhases reports members still waiting', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => member(i, 300));
  // 5 members submitted documents in the same window but have no DQ yet
  for (let i = 0; i < 5; i++) rows.push(member(100 + i, 300, { dq_date: null, interview_letter: null, medical: null,
    interview: null, next_interview: null, passport_from: null, passport_in_hand: null }));
  const p = byKey(await build(rows));
  assert.equal(p.docs_to_dq.n, 40);
  assert.equal(p.docs_to_dq.still_waiting, 5);
  assert.equal(p.dq_to_il.still_waiting, INTERVALS.dq_to_il.censored); // headline phases copy their censored count
});

test('buildPhases measures medical to the rescheduled interview', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => member(i, 300));
  // the original interview was 10 days after the medical; it was rescheduled to 40 days after
  for (const r of rows) r.next_interview = plus(r.medical, 40);
  const p = byKey(await build(rows));
  assert.equal(p.medical_to_interview.median, 40);
});

test('buildPhases does not count members past the step as still waiting', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => member(i, 300));
  // 3 members never filled in the welcome letter but went on to pay fees and reach DQ
  for (let i = 0; i < 3; i++) rows.push(member(200 + i, 300, { nvc_welcome_letter: null }));
  // 2 members approved with nothing after: genuinely waiting for the welcome letter
  for (let i = 0; i < 2; i++) rows.push(member(300 + i, 300, { nvc_welcome_letter: null, nvc_fees_paid: null,
    nvc_docs_submitted: null, dq_date: null, interview_letter: null, medical: null, interview: null,
    next_interview: null, passport_from: null, passport_in_hand: null }));
  const p = byKey(await build(rows));
  assert.equal(p.approval_to_welcome.still_waiting, 2);
});

test('buildPhases leaves out a headline count that is not about waiting', async () => {
  const intervals = { ...INTERVALS, interview_to_passport: { ...INTERVALS.interview_to_passport, censored: 96, censored_label: 'passport not reported' } };
  const P = await load();
  const p = byKey(P.buildPhases({ deduped: [], standard: [], intervals }, { now: NOW }));
  assert.equal(p.interview_to_passport.still_waiting, null);
  assert.equal(p.dq_to_il.still_waiting, INTERVALS.dq_to_il.censored);
});

// --- Calendar days, London intervals and small counts ---
test('daysBetween counts calendar dates, whatever the time of day', async () => {
  const P = await load();
  assert.equal(P.daysBetween('2026-01-01', '2026-01-11T14:52:00+00:00'), 10);
  assert.equal(P.daysBetween('2026-01-11T14:52:00+00:00', '2026-01-21'), 10);
  assert.equal(P.daysBetween('2026-01-11T14:52:00Z', '2026-01-21T00:00:00Z'), 10);
  assert.equal(P.daysBetween(null, '2026-01-21'), null);
});

const lineOf = (n, lastAgo, over = {}) => Array.from({ length: n }, (_, i) => {
  const dq = daysAgo(lastAgo + i), il = plus(dq, 80), iv = plus(il, 50);
  return { dq_date: dq, interview_letter: il + 'T14:52:00+00:00', interview: iv, next_interview: iv, passport_from: iv, passport_in_hand: plus(iv, 5), ...over };
});

test('the London waits do not change while London sends no letters', async () => {
  const P = await load();
  // 60 older cases at 40 days, then 40 recent ones at 80: widening would pull the median down
  const rows = [...lineOf(40, 140), ...lineOf(60, 260).map(r => ({ ...r, interview_letter: plus(r.dq_date, 40) }))];
  const at = iso => P.londonIntervals({ deduped: rows, standard: rows, now: new Date(iso) });
  const a = at('2026-10-25T12:00:00Z'), b = at('2027-08-25T12:00:00Z');
  assert.equal(a.dq_to_il.median, 80);
  assert.equal(a.dq_to_il.window_days, 90);
  assert.equal(a.dq_to_il.window_end, daysAgo(140));
  assert.deepEqual(b.dq_to_il, a.dq_to_il);
  assert.deepEqual(b.il_to_interview, a.il_to_interview);
});

test('still waiting for a letter leaves out members past the step and DQ dates letters have passed', async () => {
  const P = await load();
  const none = { interview_letter: null, interview: null, next_interview: null, passport_from: null, passport_in_hand: null };
  const rows = [...lineOf(40, 140),
    { ...none, dq_date: daysAgo(30) },                                        // waiting
    { ...none, dq_date: daysAgo(160) },                                       // letters reached later DQ dates: not updated
    { ...none, dq_date: daysAgo(60), interview: daysAgo(5), next_interview: daysAgo(5) }]; // interviewed, letter not logged
  assert.equal(P.londonIntervals({ deduped: rows, standard: rows, now: NOW }).dq_to_il.censored, 1);
});

test('passport not reported counts only past interviews inside the window', async () => {
  const P = await load();
  const rows = [...lineOf(40, 160),
    { passport_from: daysAgo(10), next_interview: daysAgo(10) },
    { passport_from: daysAgo(-20), next_interview: daysAgo(-20) },
    { passport_from: daysAgo(900), next_interview: daysAgo(900) }];
  assert.equal(P.londonIntervals({ deduped: rows, standard: rows, now: NOW }).interview_to_passport.censored, 1);
});

test('withholdSmall hides counts below 5, and never hides just one', async () => {
  const { withholdSmall } = await load();
  assert.deepEqual(withholdSmall({ A: 18, B: 5, C: 4, D: 1 }), { counts: { A: 18, B: 5, C: null, D: null }, total: 28, withheld: 2, withheld_total: 5 });
  // one hidden count could be worked out from the total, so the next smallest goes too
  assert.deepEqual(withholdSmall({ A: 18, B: 6, C: 4 }).counts, { A: 18, B: null, C: null });
  assert.deepEqual(withholdSmall({ A: 18, B: 6 }).counts, { A: 18, B: 6 });
});

test('a case two people reported counts once, with the newest answers and no blanks lost', async () => {
  const { onePerCase } = await load();
  const rows = [
    { id: 1, case_id: 'case-1', submitted_at: '2026-06-01', dq_date: null, medical: '2026-07-01', i130_rfe: true },
    { id: 2, case_id: null, submitted_at: '2026-06-02', dq_date: '2026-01-01' },
    { id: 3, case_id: 'case-1', submitted_at: '2026-07-01', dq_date: '2026-03-04', medical: null, i130_rfe: false },
    { id: 4, case_id: null, submitted_at: '2026-06-03', dq_date: '2026-01-01' },
  ];
  const out = onePerCase(rows);
  assert.deepEqual(out.map(r => r.id), [3, 2, 4]); // unmarked rows are never merged
  assert.deepEqual([out[0].dq_date, out[0].medical, out[0].i130_rfe], ['2026-03-04', '2026-07-01', false]);
  assert.equal(rows[0].dq_date, null); // input untouched
});

// --- Who is missing ---
const NO_LETTER = { interview_letter: null, medical: null, interview: null, next_interview: null, passport_from: null, passport_in_hand: null };
const finished = () => Array.from({ length: 35 }, (_, i) => member(i, 250 + i));
const lettersOf = async (rows) => (await load()).londonIntervals({ deduped: rows, standard: rows, now: NOW }).dq_to_il;

test('unaccounted counts passed DQ dates with no letter', async () => {
  const s = await lettersOf([...finished(), member(90, 260, NO_LETTER)]);
  assert.deepEqual([s.n, s.unaccounted, s.censored], [35, 1, 0]);
});

test('a member who reported a later step is not unaccounted for', async () => {
  const s = await lettersOf([...finished(), member(90, 260, { ...NO_LETTER, passport_in_hand: daysAgo(20) })]);
  assert.equal(s.unaccounted, 0);
});

test('unaccounted covers only the window the figure uses', async () => {
  const s = await lettersOf([...finished(), member(90, 340, NO_LETTER), member(91, 341, NO_LETTER), member(92, 240, NO_LETTER)]);
  assert.equal(s.window_days, 90);
  assert.equal(s.unaccounted, 1); // day 90 is in, day 91 is out
  assert.equal(s.censored, 1); // after the latest DQ date a letter reached: still waiting
});

test('unaccounted is 0 when no letter exists', async () => {
  assert.equal((await lettersOf([])).unaccounted, 0);
  assert.equal((await lettersOf([member(1, 260, NO_LETTER)])).unaccounted, 0);
});

test('over_limit counts gaps past the cap, not on it', async () => {
  const rows = Array.from({ length: 35 }, (_, i) => member(i, 300));
  for (const [i, gap] of [[50, 90], [51, 91]]) {
    const m = member(i, 300);
    rows.push({ ...m, nvc_fees_paid: plus(m.nvc_welcome_letter, gap) });
  }
  const p = byKey(await build(rows));
  assert.deepEqual([p.welcome_to_fees.n, p.welcome_to_fees.over_limit], [36, 1]);
});

test('steps with no cap have no over_limit, and only DQ to letter has unaccounted', async () => {
  const p = byKey(await build(finished()));
  assert.equal(p.dq_to_il.over_limit, null);
  assert.equal(p.approval_to_welcome.unaccounted, null);
  assert.equal(p.il_to_interview.unaccounted, null);
});

// --- The members behind each margin ---
test('every margin covers exactly the members behind the published figure', async () => {
  const P = await load();
  const ROWS = Array.from({ length: 90 }, (_, i) => member(i, 170 + i * 4, {
    interview_letter: plus(daysAgo(170 + i * 4), 53 + 60 + (i * 7) % 50) + 'T23:30:00Z',
    ...(i % 11 === 0 ? { interview_letter: null } : {}), ...(i % 13 === 0 ? { nvc_fees_paid: null } : {}),
    ...(i % 17 === 0 ? { medical: plus(daysAgo(170 + i * 4), 5) } : {}) }));
  const rows = { deduped: ROWS, standard: ROWS, now: NOW };
  const intervals = P.londonIntervals(rows);
  const phases = P.buildPhases({ ...rows, intervals }, { now: NOW });
  const cases = P.phaseCases({ ...rows, intervals, phases });
  assert.deepEqual(Object.keys(cases), P.PHASES.map(p => p.key));
  for (const p of phases) {
    const s = P.robustStats(cases[p.key].map(c => c.days), P.PHASES.find(x => x.key === p.key).sameDay ? 0 : 1);
    assert.deepEqual([s.n, s.median, s.p25, s.p75], [p.n, p.median, p.p25, p.p75], p.key);
    assert.ok(p.n > 0, p.key);
  }
});

test('letters no more than 2 days apart are one batch', async () => {
  const { letterBatches } = await load();
  const rows = ['2026-03-05', '2026-03-01', '2026-03-03', '2026-03-08'].map(d => ({ interview_letter: d }));
  assert.deepEqual(letterBatches(rows).map(b => b.length), [3, 1]);
});

test('margins group members by what set their date', async () => {
  const P = await load();
  const rows = [member(1, 200), member(2, 200), member(3, 200, { interview_letter: null })];
  const base = { deduped: rows, standard: rows, now: NOW };
  const intervals = P.londonIntervals(base), phases = P.buildPhases({ ...base, intervals }, { now: NOW });
  const cases = P.phaseCases({ ...base, intervals, phases });
  const groups = (k) => new Set(cases[k].map(c => c.group)).size;
  assert.deepEqual([groups('dq_to_il'), groups('il_to_interview'), groups('il_to_medical')], [1, 1, 1]);
  assert.equal(groups('medical_to_interview'), 2); // the batch, and the member with no letter logged
  assert.equal(groups('interview_to_passport'), 1); // one interview date
  assert.equal(groups('welcome_to_fees'), 3);
  assert.deepEqual(['dq_to_il', 'interview_to_passport', 'docs_to_dq'].map(P.groupType), ['letter batch', 'interview date', 'member']);
});

// --- Past letter estimates against what happened ---
// One batch a month; everyone in batch b waited wait(b) days.
const BATCH_DAY = (b) => new Date(Date.UTC(2025, b, 10)).toISOString().slice(0, 10);
const batchRows = (count, wait, size = 6) => Array.from({ length: count * size }, (_, i) => {
  const b = Math.floor(i / size), letter = BATCH_DAY(b);
  return { id: i, dq_date: plus(letter, -wait(b)), interview_letter: `${letter}T14:00:00Z` };
});

test('the backtest finds no miss when every batch waited the same', async () => {
  const { letterBacktest } = await load();
  // Batches 0 and 1 give the first 12 finished members, so batches 2 to 9 can be compared.
  assert.deepEqual(letterBacktest(batchRows(10, () => 40)), { batches: 8, longer: 0, same: 8, shorter: 0,
    typical_miss_days: 0, members: 48, in_middle_half: 48, first_batch: BATCH_DAY(2), last_batch: BATCH_DAY(9) });
});

test('the backtest counts batches that waited longer than the earlier figure', async () => {
  const { letterBacktest } = await load();
  const r = letterBacktest(batchRows(10, b => 40 + b * 5));
  assert.deepEqual([r.batches, r.longer, r.same, r.shorter, r.in_middle_half], [8, 8, 0, 0, 0]);
  assert.ok(r.typical_miss_days > 5);
});

test('the backtest uses nothing dated on or after the batch', async () => {
  const { letterBacktest } = await load();
  const rows = batchRows(10, () => 40), want = letterBacktest(rows);
  // Later steps are only known once they happen.
  assert.deepEqual(letterBacktest(rows.map(r => ({ ...r, medical: plus(r.dq_date, 60), interview: plus(r.dq_date, 70), next_interview: plus(r.dq_date, 70) }))), want);
  // Changing the last batch leaves every earlier comparison alone.
  const r = letterBacktest(rows.map(r => r.id >= 54 ? { ...r, dq_date: plus(r.dq_date, -30) } : r));
  assert.deepEqual([r.batches, r.longer, r.same], [8, 1, 7]);
});

test('the backtest skips small batches and gives nothing with under 5 comparisons', async () => {
  const { letterBacktest } = await load();
  assert.equal(letterBacktest(batchRows(12, () => 40, 4)), null);
  assert.equal(letterBacktest(batchRows(6, () => 40)), null); // 4 comparisons
  assert.equal(letterBacktest(batchRows(7, () => 40)).batches, 5);
  assert.equal(letterBacktest([]), null);
});

test('a batch within a day of the earlier figure counts as the same', async () => {
  const { letterBacktest } = await load();
  // The last batch's median is 40.5.
  const r = letterBacktest(batchRows(10, () => 40).map(r => r.id >= 57 ? { ...r, dq_date: plus(r.dq_date, -1) } : r));
  assert.deepEqual([r.longer, r.same], [0, 8]);
});

test('a batch gives its middle wait, and none from fewer than 5 members', async () => {
  const { batchWait } = await load();
  const rows = (waits) => waits.map(w => ({ dq_date: '2026-01-10', interview_letter: plus('2026-01-10', w) }));
  assert.equal(batchWait(rows([70, 72, 76, 90, 91])), 76);
  assert.equal(batchWait(rows([70, 71, 72, 73, 74, 75])), 72.5);
  assert.equal(batchWait(rows([70, 72, 76, 90])), null);
  // A letter dated on or before DQ is an entry error, as in the letter wait.
  assert.equal(batchWait(rows([0, 70, 72, 76, 90])), null);
});

test('dqQuarters groups DQ dates by federal fiscal quarter and withholds unfinished quarters', async () => {
  const { dqQuarters } = await load();
  const now = new Date('2026-12-21T12:00:00Z');
  const at = (dq, wait) => ({ dq_date: dq, interview_letter: wait == null ? null : new Date(Date.parse(dq) + wait * 864e5).toISOString() });
  const many = (n, dq, wait) => Array.from({ length: n }, () => at(dq, wait));
  const standard = [
    ...many(12, '2025-08-10', 43),                      // Jul–Sep 2025: FY2025 Q4
    ...many(11, '2025-11-05', 70), at('2025-11-06'),     // Oct–Dec 2025: FY2026 Q1, one with no letter
    ...many(10, '2026-02-01', 80), at('2026-04-14', 90), // Jan–Mar 2026 complete; the batch reached 14 April
    ...many(6, '2026-05-01', 60), ...many(4, '2026-05-02'), // Apr–Jun 2026: not complete
    ...many(3, '2026-08-01'),                            // Jul–Sep 2026: under 5, left out
  ];
  const intervals = { dq_to_il: { window_end: '2026-04-14' } };
  const q = dqQuarters({ standard, intervals, now });
  assert.deepEqual(q.map(r => [r.quarter, r.fiscal_year, r.fiscal_quarter]),
    [['Jul–Sep 2025', 2025, 4], ['Oct–Dec 2025', 2026, 1], ['Jan–Mar 2026', 2026, 2], ['Apr–Jun 2026', 2026, 3]]);
  const [q4, q1, q2, q3] = q;
  assert.equal(q4.median_days, 43);
  assert.deepEqual([q1.members, q1.letters, q1.no_letter, q1.complete, q1.median_days], [12, 11, 1, true, 70]);
  assert.equal(q2.complete, true, 'a batch reached a DQ date after 31 March');
  assert.equal(q2.median_days, 80);
  assert.deepEqual([q3.members, q3.letters, q3.no_letter, q3.complete, q3.median_days, q3.p25_days], [11, 7, 4, false, null, null],
    'an unfinished quarter gives counts but no median, which would only describe the quickest cases');
  const few = dqQuarters({ standard: many(8, '2025-08-10', 43), intervals, now })[0];
  assert.equal(few.median_days, null, 'the median needs 10 letters');
});

test('the drop list starts at the first confirmed batch, and keeps a new drop with one dated report', async () => {
  const { listedBatches } = await load();
  const il = (interview_letter) => ({ interview_letter });
  const lone = il('2024-11-20T00:00:00+00:00'), timed = il('2025-03-17T15:46:00+00:00'), newest = il('2026-12-20T00:00:00+00:00');
  assert.deepEqual(listedBatches([newest, lone, timed]), [[timed], [newest]]);
  const pair = [il('2024-11-20T00:00:00+00:00'), il('2024-11-20T00:00:00+00:00')];
  assert.deepEqual(listedBatches(pair), [pair]);
  assert.deepEqual(listedBatches([lone]), []);
});

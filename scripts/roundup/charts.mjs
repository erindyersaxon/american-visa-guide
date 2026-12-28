// Turns the figures in data/roundup-2026.json into chart markup for
// /data/2026-review and its share images. No file access here. Percentages,
// day counts and the number still waiting are worked out, never typed.

export const CHARTS = ['timeline', 'approvals', 'pause', 'visas', 'london', 'greencards'];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const YEAR = Date.UTC(2026, 0, 1);
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`);
const n = (v) => v.toLocaleString('en-US');
const pct = (v) => `${+v.toFixed(2)}%`;
const drop = (a, b) => Math.round(100 * (1 - b / a));
const share = (iso) => (ms(iso) - YEAR) / 864e5 / 365; // how far through 2026, 0 to 1
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const sum = (list) => list.reduce((a, b) => a + b, 0);

export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
const dayMonth = (iso) => longDate(iso).replace(/ \d{4}$/, '');

// What each chart's words may use in {braces}.
const FACTS = {
  timeline: (d) => ({ bars: d.bars.map((b) => `${b.text}: ${b.when}`).join('; ') }),
  approvals: (d) => ({
    drop: drop(d.quarters.at(-1).y2025, d.quarters.at(-1).y2026),
    rows: d.quarters.map((q) => `${q.label}: ${n(q.y2025)} in 2025 and ${n(q.y2026)} in 2026`).join('. '),
  }),
  pause: (d) => {
    const approved100 = Math.round(100 * d.approved / d.refused), again100 = Math.round(100 * d.refused_again / d.refused);
    return { refused: n(d.refused), waiting: d.refused - d.redecided, approved100, again100, waiting100: 100 - approved100 - again100 };
  },
  visas: (d) => ({
    pauseDrop: drop(...d.pause), otherDrop: drop(...d.other),
    pause25: n(d.pause[0]), pause26: n(d.pause[1]), other25: n(d.other[0]), other26: n(d.other[1]),
  }),
  london: (d) => ({
    gap: (ms(d.gap_to) - ms(d.gap_from)) / 864e5, drops: d.drops.length, letters: sum(d.drops.map((x) => x.letters)),
    list: d.drops.map((x) => `${x.letters} on ${dayMonth(x.date)}`).join(', '), letters_in_gap_drop_note: d.letters_in_gap_drop_note,
  }),
  greencards: (d) => ({
    before: d.before.days, since: d.since.days, membersBefore: d.before.members, membersSince: d.since.members, members: d.before.members + d.since.members,
  }),
};

// A chart's headline, caption, source and description, with its figures filled in.
export function words(name, data) {
  const facts = FACTS[name](data[name]);
  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => {
    if (!(k in facts)) throw new Error(`${name}: no figure called {${k}}`);
    return facts[k];
  });
  return Object.fromEntries(['title', 'caption', 'source', 'alt'].map((k) => [k, fill(data[name][k])]));
}

const bar = (label, value, max, kind, { mark = false, unit = '' } = {}) =>
  `<div class="rd-row"><span class="rd-row__label">${label}</span><span class="rd-row__track"><i class="rd-bar rd-bar--${kind}" style="--w:${pct(100 * value / max)}"></i><span class="rd-row__n${mark ? ' rd-row__n--mark' : ''}">${n(value)}${unit}</span></span></div>`;
const years = ([a, b], max, mark) => bar('2025', a, max, 'before') + bar('2026', b, max, 'now', { mark });
const heading = (s) => `<div class="rd-h">${s}</div>`;

// Two drawings of one chart: CSS shows the one that fits, so the text stays readable.
function londonSvg(d, gap, { W, H, bar: bw, size, big, short }) {
  const base = H - size * 2, top = size * 2, left = bw / 2 + 1, max = Math.max(...d.drops.map((x) => x.letters));
  const x = (iso) => left + share(iso) * (W - bw - 2), y = (v) => base - v / max * (base - top);
  const at = d.drops.map((r) => x(r.date));
  const r1 = (v) => +v.toFixed(1);
  const bars = d.drops.map((r, i) => {
    const near = Math.min(...at.filter((_, j) => j !== i).map((o) => Math.abs(o - at[i])));
    const w = Math.min(bw, near - 2);
    const label = short && r.letters < 4 ? '' : `<text class="rd-svg__n" x="${r1(at[i])}" y="${r1(y(r.letters) - size / 3)}">${r.letters}</text>`;
    return `<rect class="rd-svg__bar" x="${r1(at[i] - w / 2)}" y="${r1(y(r.letters))}" width="${r1(w)}" height="${r1(base - y(r.letters))}" rx="2"/>${label}`;
  }).join('');
  const a = x(d.gap_from) + bw / 2 + 4, z = x(d.gap_to) - bw / 2 - 4, mid = r1((a + z) / 2);
  const months = MONTHS.map((m, i) => `<text class="rd-svg__m" x="${r1(left + (i + 0.5) / 12 * (W - bw - 2))}" y="${H - size / 2}">${m.slice(0, short ? 1 : 3)}</text>`).join('');
  return `<svg class="rd-svg rd-svg--${short ? 'narrow' : 'wide'}" viewBox="0 0 ${W} ${H}" font-size="${size}"><rect class="rd-svg__gap" x="${r1(a)}" y="${top}" width="${r1(z - a)}" height="${base - top}"/><text class="rd-svg__big" x="${mid}" y="${r1(H * 0.42)}" font-size="${big}">${gap} days</text><text class="rd-svg__m" x="${mid}" y="${r1(H * 0.42 + size * 1.6)}">${short ? 'no known drop' : 'no drop that I know of'}</text>${bars}<rect class="rd-svg__open" x="${r1(x(d.gap_to) - bw / 2)}" y="${base - size}" width="${bw}" height="${size}" rx="2"/><text class="rd-svg__end" x="${r1(x(d.gap_to) + bw / 2)}" y="${r1(base - size * 1.5)}">7 Dec</text><path class="rd-svg__base" d="M0 ${base}H${W}"/>${months}</svg>`;
}

// Each returns the drawing, and anything that goes under it.
const DRAW = {
  timeline: (d) => ({
    plot: `<div class="rd-months">${MONTHS.map((m) => `<span>${m[0]}<em>${m.slice(1, 3)}</em></span>`).join('')}</div>` + d.bars.map((b) => {
      const from = 100 * share(b.from), to = b.to ? 100 * share(b.to) : 100;
      return `<div class="rd-lane"><div class="rd-lane__name"><b>${b.text}</b> <span>${b.when}</span></div><div class="rd-lane__track"><i class="rd-bar rd-bar--${b.kind}${b.to ? '' : ' rd-bar--on'}" style="--x:${pct(from)};--w:${pct(to - from)}"></i></div></div>`;
    }).join(''),
    under: `<div class="rd-key rd-key--row">${[['', 'USCIS and State Department'], [' rd-sw--london', 'London'], [' rd-sw--better', 'Good news']].map(([cls, who]) => `<div class="rd-key__item"><i class="rd-sw${cls}"></i><span>${who}</span></div>`).join('')}</div>`,
  }),
  approvals: (d) => {
    const max = Math.max(...d.quarters.flatMap((q) => [q.y2025, q.y2026]));
    return { plot: d.quarters.map((q, i) => heading(q.label) + years([q.y2025, q.y2026], max, i === d.quarters.length - 1)).join('') };
  },
  pause: (d, f) => {
    const kind = (i) => (i < f.approved100 ? '' : i < f.approved100 + f.again100 ? ' rd-sq--again' : ' rd-sq--wait');
    const key = (cls, count, text) => `<div class="rd-key__item"><i class="rd-sw${cls}"></i><span><b>${count}</b> ${text}</span></div>`;
    return {
      plot: `<div class="rd-grid">${Array.from({ length: 100 }, (_, i) => `<i class="rd-sq${kind(i)}"></i>`).join('')}</div>`,
      under: `<div class="rd-key">${key('', n(d.approved), 'approved for issuance')}${key(' rd-sw--again', n(d.refused_again), 'refused again')}${key(' rd-sw--wait', `About ${n(f.waiting)}`, 'still waiting')}</div>`,
    };
  },
  visas: (d, f) => {
    const max = Math.max(...d.pause, ...d.other);
    return { plot: heading(`Nationals of the 75 pause countries: down ${f.pauseDrop}%`) + years(d.pause, max, true) + heading(`Everyone else: down ${f.otherDrop}%`) + years(d.other, max, false) };
  },
  london: (d, f) => ({
    plot: londonSvg(d, f.gap, { W: 340, H: 250, bar: 9, size: 16, big: 25, short: true }) + londonSvg(d, f.gap, { W: 700, H: 380, bar: 20, size: 19, big: 50, short: false }),
  }),
  greencards: (d) => {
    const max = Math.max(d.before.days, d.since.days);
    const row = (who, r, kind) => heading(`${who} (${r.members} members)`) + bar('', r.days, max, kind, { unit: ' days' });
    return { plot: row('Entered from June 2025 to March 2026', d.before, 'before') + row('Entered from April to November 2026', d.since, 'better') };
  },
};

export function chart(name, data, { credit = false } = {}) {
  const { plot, under = '' } = DRAW[name](data[name], FACTS[name](data[name]));
  const line = credit ? '<p class="cr">Chart: americanvisaguide.com</p>' : '';
  return `<div class="rd rd--${name}"><div class="rd-plot" role="img" aria-label="${esc(words(name, data).alt)}">${plot}</div>${line}${under}</div>`;
}

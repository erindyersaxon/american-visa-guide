// Shared chart renderers for /data/dashboard and the /data subpages.
//
// The server works out each figure (api/_lib/dashboard-calcs.js); this file
// only draws. `dash` below is the small runtime the chart code expects:
// dash.data(id) gives {status, data}, dash.draw(name, fn) registers the
// drawing for elements with data-draw="name", and dash.colors is the palette.
//
// Data comes from one of two places. A page with
//   <script type="application/json" id="av-snapshot">{"as_of": "YYYY-MM-DD", "data": {...}}</script>
// draws from that dated snapshot, so its charts match the prose written
// beside them; elements with data-av-asof show the snapshot date. Any other
// page fetches /api/dashboard. Styles: css/av-charts.css.
(function () {
  const state = {};
  const draws = new Map(), listeners = [];
  window.dash = {
    // Blue, orange, green, amber: the same order on every chart, whatever
    // the source. The page's source label says where the figures are from.
    colors: ['var(--av-1)', 'var(--av-2)', 'var(--av-3)', 'var(--av-4)'],
    data: (id) => state[id] || { status: 'loading' },
    draw: (name, fn) => draws.set(name, fn),
    onData: (fn) => listeners.push(fn),
  };
  window.dashInternal = { state, draws, listeners };
})();


// ---------- Shared helpers ----------
window.AV = (() => {
  const F = d3.format(','), S = d3.format('.2~s');
  const day = d3.utcParse('%Y-%m-%d'), mon = d3.utcParse('%Y-%m');
  const fDay = d3.utcFormat('%-d %b %Y'), fMon = d3.utcFormat('%b %Y'), fMonS = d3.utcFormat("%b '%y");
  // Named marks from data-section.css. A second series is also dashed or
  // striped, and amber always is, so color is never the only cue.
  const NAMED = {crit: 'var(--cds-chart-status-critical)', muted: 'var(--cds-chart-muted)', neutral: 'var(--av-neutral)', c1: 'var(--av-1)', c2: 'var(--av-2)', c3: 'var(--av-3)', c4: 'var(--av-4)'};
  const C = (i) => NAMED[i] || dash.colors[i % dash.colors.length];
  const short = (v) => Math.abs(v) >= 10000 ? S(v).replace('k', 'K') : F(v);
  // USCIS fiscal quarters: the fiscal year starts on 1 October, so Oct–Dec 2025 is Q1 of FY2026
  // and Jul–Sep 2026 is Q4 of FY2026. Input is a calendar label such as "Jul–Sep 2026".
  const fiscalQ = (q) => { const m = /^(\w+)–\w+ (\d{4})$/.exec(q); if (!m || !({Oct: 1, Jan: 1, Apr: 1, Jul: 1})[m[1]]) return null; const n = {Oct: 1, Jan: 2, Apr: 3, Jul: 4}[m[1]]; return {n, fy: +m[2] + (n === 1 ? 1 : 0)}; };
  const qShort = (q) => { const f = fiscalQ(q); return f ? 'FY' + String(f.fy).slice(2) + ' Q' + f.n : q; };
  const qLong = (q) => { const f = fiscalQ(q); return f ? q + ' (FY' + f.fy + ' Q' + f.n + ')' : q; };

  function ready(el, ids) {
    let wait = false;
    for (const id of ids) {
      const d = dash.data(id);
      if (d.status === 'error' || d.status === 'missing') {
        el.classList.remove('dash-skeleton'); el.replaceChildren();
        const p = document.createElement('p'); p.className = 'av-err'; p.textContent = 'This chart couldn’t load its data.'; el.appendChild(p);
        return null;
      }
      if (d.status === 'connect' || d.status === 'declined') { el.classList.remove('dash-skeleton'); el.replaceChildren(); el.textContent = '–'; return null; }
      if (d.status !== 'ok') wait = true;
    }
    if (wait) { el.replaceChildren(); return null; }
    el.classList.remove('dash-skeleton');
    return ids.map(id => dash.data(id).data);
  }

  function frame(el, h, m, label) {
    el.replaceChildren();
    const W = Math.max(260, el.clientWidth || 600);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', h).attr('role', 'img').attr('aria-label', label);
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
    return {svg, g, W, h, m, iw: W - m.l - m.r, ih: h - m.t - m.b};
  }

  function measure(svg, texts, cls) {
    const t = svg.append('text').attr('class', cls || 'av-tick');
    let w = 0; for (const s of texts) { t.text(s); w = Math.max(w, t.node().getComputedTextLength()); }
    t.remove(); return w;
  }

  function tip(el) {
    const t = document.createElement('div'); t.className = 'av-tip'; t.hidden = true; el.appendChild(t);
    return {
      show(ev, lines) {
        t.replaceChildren(...lines.map((s, i) => { const d = document.createElement('div'); if (i === 0) d.className = 'av-tip-h'; d.textContent = s; return d; }));
        t.hidden = false;
        const r = el.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight;
        let x = ev.clientX - r.left + 14; if (x + tw > r.width) x = ev.clientX - r.left - tw - 14; x = Math.max(0, x);
        let y = ev.clientY - r.top - th - 10; if (y < 0) y = ev.clientY - r.top + 18;
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.hidden = true; }
    };
  }
  function hover(sel, T, lines) { sel.on('pointermove pointerdown', (e, d) => T.show(e, lines(d))).on('pointerleave', () => T.hide()); }

  function axis(g, a) {
    g.call(a);
    g.select('.domain').attr('stroke', 'var(--cds-chart-axis)');
    g.selectAll('.tick line').attr('stroke', 'var(--cds-chart-grid)');
    g.selectAll('.tick text').attr('class', 'av-tick');
    return g;
  }
  // A plain table: heads, then rows of text. The first cell names the row.
  function table(el, caption, heads, rows) {
    const t = d3.select(el).append('table').attr('class', 'table table--striped stack-table stack-table--pairs');
    t.append('caption').attr('class', 'sr-only').text(caption);
    t.append('thead').append('tr').selectAll('th').data(heads).join('th').attr('scope', 'col').text(d => d);
    const tr = t.append('tbody').selectAll('tr').data(rows).join('tr');
    tr.append('th').attr('scope', 'row').text(r => r[0]);
    tr.selectAll('td').data(r => r.slice(1)).join('td').attr('data-label', (d, i) => heads[i + 1]).text(d => d);
  }
  // Date ticks on quarter starts, as many as fit: every quarter, or every
  // second, third... so labels keep at least 12 px apart.
  function quarterTicks(svg, x) {
    const [a, b] = x.domain(), qs = d3.utcMonth.every(3).range(d3.utcMonth.every(3).ceil(a), d3.utcDay.offset(b, 1));
    const w = measure(svg, qs.map(fMonS), 'av-tick') + 12;
    const per = qs.length > 1 ? x(qs[1]) - x(qs[0]) : w;
    const k = Math.max(1, Math.ceil(w / per));
    return qs.filter((q, i) => i % k === 0);
  }
  function ygrid(g, y, iw, fmt, n) {
    const a = axis(g.append('g'), d3.axisLeft(y).ticks(n || 5).tickSize(-iw).tickFormat(fmt));
    a.select('.domain').remove(); a.selectAll('.tick text').attr('x', -6);
    return a;
  }

  // Horizontal bars: rows [{label, value, extra}]
  // Long labels wrap onto extra lines (the row grows); none are cut short.
  function hbars(el, rows, o) {
    const rh = o.rowH || 26, lh = 14, bh = Math.round(rh * 0.6);
    const probe = frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
    // Under 480 px each label sits on its own line above its bar.
    const narrow = probe.W < 480;
    const lw = narrow ? 0 : Math.min(measure(probe.svg, rows.map(r => r.label), 'av-lbl') + 10, probe.W * 0.5);
    const vw = measure(probe.svg, rows.map(r => o.fmt(r.value, r)), 'av-lbl') + 8;
    let y = 0;
    for (const d of rows) {
      const t = probe.g.append('text').attr('class', 'av-lbl').attr('x', 0).text(d.label);
      d.lines = wrap(t, narrow ? probe.W : lw - 10, lh); t.remove();
      d.h = narrow ? d.lines * lh + bh + 14 : Math.max(rh, (d.lines - 1) * lh + rh - 4); d.y = y; y += d.h;
    }
    probe.svg.remove();
    const f = frame(el, y + 6, {t: 2, r: vw, b: 4, l: lw}, o.aria);
    const x = d3.scaleLinear([0, o.max || d3.max(rows, r => r.value)], [0, f.iw]);
    const T = tip(el);
    const g = f.g.selectAll('g.r').data(rows).join('g').attr('transform', d => `translate(0,${d.y})`);
    const by = d => narrow ? d.lines * lh + 2 : (d.h - bh) / 2;
    g.append('text').attr('class', 'av-lbl').attr('x', narrow ? 0 : -8).attr('y', d => narrow ? lh - 3 : d.h / 2 - (d.lines - 1) * lh / 2).attr('dy', narrow ? 0 : '0.35em').attr('text-anchor', narrow ? 'start' : 'end')
      .text(d => d.label).each(function () { wrap(d3.select(this), narrow ? f.iw + vw : lw - 10, lh); });
    const b = g.append('rect').attr('y', by).attr('height', bh).attr('width', d => Math.max(1, x(d.value))).attr('rx', 2).style('fill', d => d.color || C(0));
    g.append('text').attr('class', 'av-lbl av-num').attr('x', d => x(d.value) + 6).attr('y', d => by(d) + bh / 2).attr('dy', '0.35em').text(d => o.fmt(d.value, d));
    hover(b, T, o.tip);
  }

  // Two parts of a whole, one full-width bar per row: rows [{label, a, b}].
  // Each share is printed above its end of the bar, so it never has to fit inside.
  function split(el, rows, o) {
    const lh = 18, bh = 16, rh = 2 * lh + bh + 18;
    const f = frame(el, rows.length * rh, {t: 0, r: 0, b: 0, l: 0}, o.aria);
    const T = tip(el);
    rows.forEach((d, i) => {
      const g = f.g.append('g').attr('transform', `translate(0,${i * rh})`), w = Math.round(f.iw * d.a / (d.a + d.b));
      const pa = Math.round(100 * d.a / (d.a + d.b));
      g.append('text').attr('class', 'av-lbl').style('font-weight', 600).attr('y', 14).text(d.label);
      g.append('text').attr('class', 'av-lbl av-num').attr('y', 14 + lh).text(pa + '%');
      g.append('text').attr('class', 'av-lbl av-num').attr('y', 14 + lh).attr('x', f.iw).attr('text-anchor', 'end').text(100 - pa + '%');
      g.append('rect').attr('y', 2 * lh + 4).attr('height', bh).attr('width', Math.max(0, w - 1)).style('fill', o.colors[0]);
      g.append('rect').attr('y', 2 * lh + 4).attr('height', bh).attr('x', w + 1).attr('width', Math.max(0, f.iw - w - 1)).style('fill', stripes(f.svg, o.colors[1]));
      hover(g.append('rect').datum(d).attr('width', f.iw).attr('height', rh - 8).attr('fill', 'transparent'), T, o.tip);
    });
  }

  // Diagonal card-colored stripes over a color, as an SVG fill.
  function stripes(svg, color) {
    const id = 'av-stripe-' + Math.random().toString(36).slice(2, 8);
    const p = svg.append('defs').append('pattern').attr('id', id).attr('patternUnits', 'userSpaceOnUse').attr('width', 7).attr('height', 7).attr('patternTransform', 'rotate(45)');
    p.append('rect').attr('width', 7).attr('height', 7).style('fill', color);
    p.append('rect').attr('width', 2).attr('height', 7).style('fill', 'var(--color-card)').style('opacity', 0.75);
    return `url(#${id})`;
  }

  // Lines over ordinal x: rows, key field, series [{field, color, name, dash}]
  function lines(el, rows, o) {
    const narrow = el.clientWidth < 480;
    const probe = frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
    const ymax = o.ymax || d3.max(rows, r => d3.max(o.series, s => +r[s.field])) * 1.08;
    const y0 = d3.scaleLinear().domain([0, ymax]).nice();
    const lw = measure(probe.svg, y0.ticks(5).map(o.yfmt)) + 10;
    // End labels: a series' short name under 480 px, so the plot keeps its width.
    const endName = s => narrow && s.short ? s.short : s.name;
    const endW = o.endLabels ? measure(probe.svg, o.series.map(endName), 'av-lbl') + 14 : 0;
    const keys = rows.map(r => r[o.key]);
    // Space ticks by the widest label plus a gap, so short labels (FY19) fit more often.
    const tw = measure(probe.svg, keys.map(o.xfmt || (k => k))) + 18;
    const f = frame(el, o.h || 240, {t: 10, r: Math.max(12, endW), b: 26, l: lw}, o.aria);
    const x = d3.scalePoint(keys, [0, f.iw]).padding(0.3);
    const y = y0.range([f.ih, 0]);
    ygrid(f.g, y, f.iw, o.yfmt);
    const every = Math.max(1, Math.ceil(Math.max(tw, 40) / (x.step() || f.iw)));
    // Count ticks back from the last key, so the newest is always labelled and
    // no two labels crowd together at the end.
    axis(f.g.append('g').attr('transform', `translate(0,${f.ih})`), d3.axisBottom(x).tickValues(keys.filter((k, i) => (keys.length - 1 - i) % every === 0)).tickFormat(o.xfmt || (k => k)).tickSize(4));
    for (const s of o.series) {
      const pts = rows.filter(r => r[s.field] !== '' && r[s.field] != null);
      f.g.append('path').datum(pts).attr('fill', 'none').style('stroke', s.color).attr('stroke-width', s.width || 2).attr('stroke-dasharray', s.dash || null)
        .attr('d', d3.line().x(r => x(r[o.key])).y(r => y(+r[s.field])));
      f.g.selectAll(null).data(pts).join('circle').attr('cx', r => x(r[o.key])).attr('cy', r => y(+r[s.field])).attr('r', 2.8).style('fill', s.color);
    }
    if (o.endLabels) {
      // Name each line at its last point, nudged apart if they would touch.
      const ends = o.series.map(s => { const pts = rows.filter(r => r[s.field] !== '' && r[s.field] != null), p = pts[pts.length - 1]; return {s, x: x(p[o.key]), y: y(+p[s.field])}; }).sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
      for (const e of ends) f.g.append('text').attr('class', 'av-lbl').style('fill', 'var(--color-fg)').style('font-weight', 600).attr('x', e.x + 8).attr('y', e.y).attr('dy', '0.35em').text(endName(e.s));
    }
    const T = tip(el), step = x.step();
    hover(f.g.append('g').selectAll('rect').data(rows).join('rect').attr('x', r => x(r[o.key]) - step / 2).attr('width', step).attr('y', 0).attr('height', f.ih).attr('fill', 'transparent'),
      T, r => [o.tipHead ? o.tipHead(r) : r[o.key], ...o.series.map(s => s.name + ': ' + (r[s.field] === '' || r[s.field] == null ? '–' : o.tipFmt(+r[s.field])))]);
    return {f, x, y};
  }

  // Stacked bars over ordinal x
  function stack(el, rows, o) {
    const narrow = el.clientWidth < 480;
    const probe = frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
    const data = rows.map(r => { const v = {k: r[o.key], row: r, tot: d3.sum(o.keys, s => +r[s.field] || 0)}; o.keys.forEach(s => v[s.field] = +r[s.field] || 0); return v; });
    const series = d3.stack().keys(o.keys.map(s => s.field)).offset(o.pct ? d3.stackOffsetExpand : d3.stackOffsetNone)(data);
    const ymax = o.pct ? 1 : d3.max(data, d => d.tot) * 1.05;
    const y0 = d3.scaleLinear().domain([0, ymax]).nice();
    const yf = o.pct ? d3.format('.0%') : short;
    const lw = measure(probe.svg, y0.ticks(4).map(yf)) + 10;
    const cw = o.counts ? measure(probe.svg, data.map(d => F(d.tot)), 'av-lbl-m') : 0;
    const f = frame(el, o.h || 240, {t: o.mt || (o.counts ? 24 : 10), r: o.rm || 12, b: 26, l: lw}, o.aria);
    const x = d3.scaleBand(data.map(d => d.k), [0, f.iw]).padding(0.18);
    const y = y0.range([f.ih, 0]);
    ygrid(f.g, y, f.iw, yf, 4);
    // Space ticks by the widest label plus a gap, counting back from the newest
    // column so it is always labelled (as the line charts do).
    const tw = measure(f.svg, data.map(d => (o.xfmt || (k => k))(d.k))) + 14;
    const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(f.iw / (narrow ? 52 : 60)))), Math.ceil(tw / (x.step() || f.iw)));
    axis(f.g.append('g').attr('transform', `translate(0,${f.ih})`), d3.axisBottom(x).tickValues(data.map(d => d.k).filter((k, i) => (data.length - 1 - i) % every === 0)).tickFormat(o.xfmt || (k => k)).tickSize(4));
    const color = Object.fromEntries(o.keys.map(s => [s.field, s.stripe ? stripes(f.svg, s.color) : s.color]));
    f.g.append('g').selectAll('g').data(series).join('g').style('fill', s => color[s.key])
      .selectAll('rect').data(s => s).join('rect')
      .attr('x', d => x(d.data.k)).attr('width', x.bandwidth())
      .attr('y', d => y(d[1])).attr('height', d => Math.max(0, y(d[0]) - y(d[1])));
    // Totals above the bars, only where every one fits its column.
    if (o.counts && cw + 4 <= x.step()) f.g.append('g').selectAll('text').data(data).join('text').attr('class', 'av-lbl-m av-num')
      .attr('x', d => x(d.k) + x.bandwidth() / 2).attr('y', -8).attr('text-anchor', 'middle').text(d => F(d.tot));
    // Segments keep their full height; a 2 px card-coloured line drawn over
    // each join separates them, so no segment is shortened to make a gap.
    const joins = series.slice(1).flatMap(s => s.filter(d => d[1] > d[0] && d[0] > 0 && y(d[0]) < f.ih));
    f.g.append('g').attr('class', 'av-joins').selectAll('line').data(joins).join('line')
      .attr('x1', d => x(d.data.k)).attr('x2', d => x(d.data.k) + x.bandwidth()).attr('y1', d => y(d[0])).attr('y2', d => y(d[0]))
      .style('stroke', 'var(--color-card)').style('stroke-width', 2).style('pointer-events', 'none');
    const T = tip(el);
    hover(f.g.append('g').selectAll('rect').data(data).join('rect').attr('x', d => x(d.k)).attr('width', x.bandwidth()).attr('y', 0).attr('height', f.ih).attr('fill', 'transparent'),
      T, d => [o.tipHead ? o.tipHead(d) : d.k, ...o.keys.slice().reverse().map(s => s.name + ': ' + F(d[s.field]) + (o.pct && d.tot ? ' (' + Math.round(100 * d[s.field] / d.tot) + '%)' : '')), ...(o.tipTotal ? ['Total: ' + F(d.tot)] : [])]);
    return {f, x, y};
  }

  // Paired horizontal bars of shares: rows [{label, a, b}]
  // Wrap an SVG label onto as many lines as it needs; never cut it short.
  function wrap(t, max, lh) {
    const words = t.text().split(' '), x = t.attr('x'); t.text(null);
    let line = [], ts = t.append('tspan').attr('x', x), n = 1;
    for (const w of words) {
      line.push(w); ts.text(line.join(' '));
      if (ts.node().getComputedTextLength() > max && line.length > 1) {
        line.pop(); ts.text(line.join(' ')); line = [w]; n++;
        ts = t.append('tspan').attr('x', x).attr('dy', lh).text(w);
      }
    }
    return n;
  }

  // Connected dot plot: two groups (a, a dot, and b, a ring)
  // on one row, joined by a bridge. The smaller value's label sits left of
  // its dot and the larger value's right of its dot, so labels never meet,
  // and the plot keeps room for them at both ends. Under 520 px the category label sits above its row.
  function dumbbell(el, rows, o) {
    const narrow = el.clientWidth < 520, lh = 15, r = 6;
    const probe = frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
    const W = probe.W;
    // o.names: [a, b] said after the first row's figures ("96% of members"),
    // so the dots explain themselves without a key.
    // Phones keep the bare figures: the names would squeeze the scale flat.
    const named = o.names && !narrow;
    const txt = (d, k, i) => o.fmt(d[k]) + (named && i === 0 ? ' ' + o.names[k === 'a' ? 0 : 1] : '');
    const valW = measure(probe.svg, rows.flatMap((d, i) => ['a', 'b'].filter(k => d[k] != null).map(k => txt(d, k, i))), 'av-lbl') + r + 8;
    const lw = narrow ? 0 : Math.min(measure(probe.svg, rows.map(d => d.label), 'av-lbl') + 14, W * 0.38);
    for (const d of rows) {
      const t = probe.g.append('text').attr('class', 'av-lbl').attr('x', 0).text(d.label);
      d.lines = wrap(t, narrow ? W : lw - 14, lh); t.remove();
      const lab = (d.lines - 1) * lh;
      d.h = narrow ? 30 + lab + 14 : Math.max(30, lab + 18);
    }
    let y = 0; for (const d of rows) { d.y = y; d.cy = narrow ? y + 16 + lab(d) + 13 : y + d.h / 2; y += d.h; }
    function lab(d) { return (d.lines - 1) * lh; }
    probe.svg.remove();
    const H = y;
    const f = frame(el, H + 22, {t: 2, r: 0, b: 20, l: lw}, o.aria);
    const x = d3.scaleLinear([0, d3.max(rows, d => Math.max(d.a, d.b)) * 1.02], [valW, f.iw - valW]);
    const T = tip(el);
    // Fewer ticks until each label has about 44 px.
    let ticks = x.ticks(narrow ? 3 : 5);
    for (let n = narrow ? 3 : 5; n > 1 && ticks.length > 1 && x(ticks[1]) - x(ticks[0]) < 44; n--) ticks = x.ticks(n - 1);
    f.g.selectAll('line.grid').data(ticks).join('line').attr('x1', x).attr('x2', x).attr('y1', 0).attr('y2', H)
      .style('stroke', 'var(--cds-chart-grid)').style('stroke-dasharray', d => d === 0 ? null : '3 3');
    f.g.selectAll('text.tick').data(ticks).join('text').attr('class', 'av-tick av-num').attr('x', x).attr('y', H + 14).attr('text-anchor', 'middle').text(d => d + '%');
    const g = f.g.selectAll('g.r').data(rows).join('g');
    g.filter((d, i) => i % 2 === 0).append('rect').attr('x', -lw).attr('y', d => d.y).attr('width', f.iw + lw).attr('height', d => d.h).style('fill', 'var(--color-tint)').lower();
    g.append('text').attr('class', 'av-lbl').attr('x', narrow ? 0 : -lw)
      .attr('y', d => narrow ? d.y + 15 : d.cy - lab(d) / 2).attr('dy', narrow ? 0 : '0.35em').text(d => d.label)
      .each(function (d) { wrap(d3.select(this), narrow ? f.iw : lw - 14, lh); });
    // The bridge stops at the edge of each mark, and is left out when the
    // marks touch, so it never shows through the ring.
    g.filter(d => d.a != null && d.b != null && Math.abs(x(d.a) - x(d.b)) > 2 * r + 2).append('line')
      .attr('x1', d => x(Math.min(d.a, d.b)) + r).attr('x2', d => x(Math.max(d.a, d.b)) - r).attr('y1', d => d.cy).attr('y2', d => d.cy)
      .style('stroke', o.colors ? 'var(--color-border-mid)' : 'var(--color-border-strong)').style('stroke-width', 3).style('stroke-linecap', 'butt');
    // a: a solid dot; b: an open 2 px ring drawn on top, so both stay visible
    // when the values nearly match or are equal.
    const S = [['a', C('c1')], ['b', C('c2')]];
    for (const [k, c] of S) {
      // A withheld value (null) gets no mark; the tooltip says why.
      const gk = g.filter(d => d[k] != null);
      gk.append('circle').attr('cx', d => x(d[k])).attr('cy', d => d.cy).attr('r', k === 'a' ? r : r - 1)
        .style('fill', k === 'a' ? c : 'none').style('stroke', k === 'a' ? 'var(--color-card)' : c).style('stroke-width', k === 'a' ? 1.5 : 2);
      const other = k === 'a' ? 'b' : 'a';
      // The solid dot's label goes left when the two are equal, so they still part.
      const left = d => d[other] != null && (d[k] < d[other] || (d[k] === d[other] && k === 'a'));
      gk.append('text').attr('class', 'av-lbl av-num').style('fill', 'var(--color-fg)').style('font-weight', 600)
        .attr('x', d => x(d[k]) + (left(d) ? -(r + 4) : r + 4)).attr('text-anchor', d => left(d) ? 'end' : 'start')
        .attr('y', d => d.cy).attr('dy', '0.35em').text(d => txt(d, k, rows.indexOf(d)));
    }
    hover(g.append('rect').attr('x', -lw).attr('y', d => d.y).attr('width', f.iw + lw).attr('height', d => d.h).attr('fill', 'transparent'), T, o.tip);
  }


  // Cumulative-share chart: for each group, the share of its cases done
  // within x days, as a step line from 0% to 100%. groups [{name, color,
  // dash, v: values}]; o.ref draws a dashed reference at that x.
  function cumshare(el, groups, o) {
    for (const g of groups) { g.v = g.v.slice().sort(d3.ascending); g.pts = [[0, 0], ...g.v.map((d, i) => [d, (i + 1) / g.v.length])]; }
    const maxd = d3.max(groups, g => g.v[g.v.length - 1]);
    const probe = frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
    const f = frame(el, o.h || 250, {t: 12, r: 14, b: 42, l: measure(probe.svg, ['100%']) + 10}, o.aria);
    const x = d3.scaleLinear([0, maxd], [0, f.iw]).nice(), y = d3.scaleLinear([0, 1], [f.ih, 0]);
    ygrid(f.g, y, f.iw, d3.format('.0%'), 4);
    axis(f.g.append('g').attr('transform', `translate(0,${f.ih})`), d3.axisBottom(x).ticks(Math.max(3, Math.floor(f.iw / 56))).tickSize(4));
    f.g.append('text').attr('class', 'av-lbl-m').attr('x', f.iw / 2).attr('y', f.ih + 36).attr('text-anchor', 'middle').text(o.xlabel || 'Days');
    if (o.ref != null) {
      f.g.append('line').attr('x1', x(o.ref)).attr('x2', x(o.ref)).attr('y1', 0).attr('y2', f.ih).style('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '3 3');
      f.g.append('text').attr('class', 'av-lbl-m').attr('x', x(o.ref) + 4).attr('y', f.ih - 6).text(o.refLabel || '');
    }
    for (const g of groups) f.g.append('path').datum(g.pts).attr('fill', 'none').style('stroke', g.color).attr('stroke-width', g.width || 2.5)
      .attr('stroke-dasharray', g.dash || null).attr('d', d3.line().curve(d3.curveStepAfter).x(d => x(d[0])).y(d => y(d[1])));
    const T = tip(el);
    f.g.append('rect').attr('width', f.iw).attr('height', f.ih).attr('fill', 'transparent')
      .on('pointermove pointerdown', (e) => { const dd = Math.max(0, Math.round(x.invert(d3.pointer(e)[0]))); T.show(e, ['Within ' + dd + ' days', ...groups.map(g => { const k = g.v.filter(v => v <= dd).length; return g.name + ': ' + k + ' of ' + g.v.length + ' (' + Math.round(100 * k / g.v.length) + '%)'; })]); })
      .on('pointerleave', () => T.hide());
  }

  // Dot positions for one row of a beeswarm: each dot moves up or down the
  // least it can so no two dots touch. Returns offsets in the order given.
  function swarm(xs, r, gap) {
    const d = 2 * r + gap, placed = [];
    return xs.map(px => {
      for (let k = 0; ; k++) {
        for (const off of k ? [-k * d, k * d] : [0]) {
          if (placed.every(p => Math.hypot(p[0] - px, p[1] - off) >= d - 0.01)) { placed.push([px, off]); return off; }
        }
      }
    });
  }

  return {F, short, day, mon, fDay, fMon, fMonS, C, qShort, qLong, ready, table, frame, measure, tip, hover, axis, quarterTicks, ygrid, hbars, split, lines, stack, dumbbell, wrap, cumshare, swarm, stripes};
})();

// ---------- Swatches and numbers ----------
dash.onData(() => {
  document.querySelectorAll('[data-swatch]').forEach(el => { const k = el.dataset.swatch; const c = AV.C(/^\d+$/.test(k) ? +k : k); if (el.classList.contains('av-dash')) return; if (el.classList.contains('av-sw--stripe')) { el.style.setProperty('--sw', c); return; } if (el.classList.contains('av-line--dash')) { el.style.borderTopColor = c; return; } el.style.background = c; });
});

dash.draw('cell', (el) => {
  const d = dash.data(el.dataset.source);
  if (d.status !== 'ok') { if (d.status !== 'loading') { el.classList.remove('dash-skeleton'); el.textContent = el.dataset.unavailable || '–'; } return; }
  let v;
  if (!el.dataset.field) v = d.data;
  else {
    let rows = Array.isArray(d.data) ? d.data : [d.data];
    if (el.dataset.where) { const i = el.dataset.where.indexOf('='); const k = decodeURIComponent(el.dataset.where.slice(0, i)), val = decodeURIComponent(el.dataset.where.slice(i + 1)); rows = rows.filter(r => String(r[k]) === val); }
    else if (el.dataset.row) rows = [rows.at(+el.dataset.row)];
    // data-agg="sum" adds the field up over every row.
    v = el.dataset.agg === 'sum' ? d3.sum(rows, r => +r[el.dataset.field] || 0) : rows[0] ? rows[0][el.dataset.field] : null;
  }
  el.classList.remove('dash-skeleton');
  if (v == null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) { el.textContent = el.dataset.unavailable || '–'; return; }
  const n = +v, f = el.dataset.fmt;
  // A change: an arrow to look at, and the word for a screen reader.
  if (f === 'signedpct' && n) {
    const arrow = document.createElement('span'), word = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = (n < 0 ? '▼' : '▲') + ' ';
    word.className = 'sr-only'; word.textContent = n < 0 ? 'down ' : 'up ';
    el.replaceChildren(arrow, word, Math.abs(n) + '%');
    return;
  }
  el.textContent = f === 'int' ? AV.F(n) : f === 'pct' ? n + '%' : f === 'abspct' ? Math.abs(n) + '%' : f === 'signedpct' ? (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%'
    : f === 'days' ? n + ' days' : f === 'day' ? AV.fDay(AV.day(String(v))) : String(v);
});

dash.draw('phase-window', (el) => {
  const source = dash.data('phases');
  if (source.status === 'loading') return;
  const phase = source.status === 'ok' && source.data.find(d => d.label === 'DQ to interview letter');
  const end = phase?.window_end && AV.day(phase.window_end);
  if (!end) { el.textContent = 'Unavailable'; return; }
  el.textContent = phase.window_days == null
    ? 'All available DQ dates through ' + AV.fDay(end)
    : AV.fDay(d3.utcDay.offset(end, -phase.window_days)) + ' to ' + AV.fDay(end);
});

// The margin for the letter wait, as a sentence.
dash.draw('letter-margin', (el) => {
  const source = dash.data('letter_margin');
  if (source.status === 'loading') return;
  const m = source.status === 'ok' && source.data[0];
  if (!m) { el.textContent = 'Margin unavailable.'; return; }
  el.textContent = m.low == null ? 'Too few letters for a margin.'
    : `Margin: ${Math.floor(m.low)} to ${Math.ceil(m.high)} days, from ${m.groups} letter drops.`;
});

// The margin for the whole wait after I-130 approval, as a sentence.
dash.draw('end-margin', (el) => {
  const source = dash.data('end_to_end');
  if (source.status === 'loading') return;
  const m = source.status === 'ok' && source.data[0];
  if (!m) { el.textContent = 'Margin unavailable.'; return; }
  el.textContent = m.margin_low == null ? 'Too few members for a margin.'
    : `Margin: ${m.margin_low} to ${m.margin_high} days${m.margin_approximate ? ', approximate because few IL drops are behind it' : ''}.`;
});

// The wait from DQ to letter by federal fiscal quarter of DQ. The refresh
// script writes the same rows into snapshot pages (dqQuarterCells): keep the two in step.
dash.draw('dq-quarters', (el) => {
  const r = AV.ready(el, ['dq_quarters']); if (!r) return;
  el.replaceChildren();
  if (!r[0].length) { el.textContent = 'No quarter has enough members yet.'; return; }
  AV.table(el, 'Wait from DQ to interview letter by federal fiscal quarter of DQ', ['DQ quarter', 'Members', 'Letters so far', 'No letter logged', 'Middle wait'],
    r[0].map(q => [`FY${String(q.fiscal_year).slice(2)} Q${q.fiscal_quarter} (${q.quarter})`, String(q.members), String(q.letters), String(q.no_letter),
      !q.complete ? 'Not finished yet' : q.median_days == null ? 'Too few letters' : `${q.median_days} days (${q.p25_days} to ${q.p75_days})`]));
});

dash.draw('step-margins', (el) => {
  const r = AV.ready(el, ['step_margins']); if (!r) return;
  el.replaceChildren();
  const unit = {'letter batch': 'IL drops', 'interview date': 'interview dates', member: 'members'};
  AV.table(el, 'Median wait and margin for each step', ['Step', 'Median', 'Margin', 'Based on'], r[0].map(d => [d.label,
    d.median == null ? 'Too few members' : `${d.median} ${d.median === 1 ? 'day' : 'days'}`,
    d.low == null ? 'Too few to work out' : `${d.low} to ${d.high} days`,
    `${d.groups} ${unit[d.group_type]}${d.approximate ? ', so approximate' : ''}`]));
});

// The middle wait at each letter drop: one dot per drop, on the day its
// letters went out. Bigger dots have more members; hollow ones have under 10.
dash.draw('drop-waits', (el) => {
  const r = AV.ready(el, ['il_drops']); if (!r) return;
  const rows = r[0].filter(d => d.median_wait != null).map(d => ({t: AV.day(d.drop_date), n: +d.ils_issued, w: +d.median_wait})).sort((a, b) => a.t - b.t);
  if (!rows.length) { el.textContent = 'No drop has enough members yet.'; return; }
  const first = rows[0], last = rows[rows.length - 1], narrow = (el.clientWidth || 600) < 500;
  const f = AV.frame(el, 280, {t: 22, r: 26, b: 44, l: 44},
    `Middle wait from DQ to interview letter at ${rows.length} London letter drops: ${first.w} days on ${AV.fDay(first.t)}, ${last.w} days on ${AV.fDay(last.t)}. The table of every drop gives each figure.`);
  const x = d3.scaleUtc([d3.utcDay.offset(first.t, -14), last.t], [0, f.iw]), y = d3.scaleLinear([0, d3.max(rows, d => d.w)], [f.ih, 0]).nice();
  const rad = d => narrow ? 2.5 + Math.sqrt(d.n) : 3 + Math.sqrt(d.n) * 1.4;
  AV.ygrid(f.g, y, f.iw, d => d, 5);
  AV.axis(f.g.append('g').attr('transform', `translate(0,${f.ih})`), d3.axisBottom(x).tickValues(AV.quarterTicks(f.svg, x)).tickFormat(AV.fMonS).tickSize(4));
  f.g.append('text').attr('class', 'av-tick').attr('x', f.iw / 2).attr('y', f.ih + 38).attr('text-anchor', 'middle').text('Day the letters went out');
  f.g.selectAll(null).data(rows).join('line').attr('class', 'avd-drop__stem').attr('x1', d => x(d.t)).attr('x2', d => x(d.t)).attr('y1', f.ih).attr('y2', d => y(d.w));
  f.g.selectAll(null).data(rows).join('circle').attr('class', d => 'avd-drop__dot' + (d.n < 10 ? ' avd-drop__dot--hollow' : '')).attr('cx', d => x(d.t)).attr('cy', d => y(d.w)).attr('r', rad);
  // Label the first and last drops with 10 or more members, the two in the text.
  const big = rows.filter(d => d.n >= 10), ends = big.length > 1 ? [big[0], big[big.length - 1]] : big;
  f.g.selectAll(null).data(ends).join('text').attr('class', 'av-lbl')
    .attr('x', (d, i) => i ? x(d.t) - rad(d) - 5 : x(d.t)).attr('y', (d, i) => i ? y(d.w) + 4 : y(d.w) - rad(d) - 5)
    .attr('text-anchor', (d, i) => i ? 'end' : 'middle').text(d => `${d.w} days`);
  const hit = f.g.selectAll(null).data(rows).join('circle').attr('class', 'avd-drop__hit').attr('cx', d => x(d.t)).attr('cy', d => y(d.w)).attr('r', 14);
  AV.hover(hit, AV.tip(el), d => [AV.fDay(d.t), `Middle wait: ${d.w} days`, `${d.n} members${d.n < 10 ? ' (few cases)' : ''}`]);
});

dash.draw('ir-dir', (el) => {
  const d = dash.data('ir_latest');
  if (d.status !== 'ok' || !d.data[0]) { el.textContent = '–'; return; }
  el.textContent = d.data[0].change_pct < 0 ? 'fewer' : 'more';
});

// ---------- Wait times ----------
// NVC's own weekly figures, kept on the element as data-nvc-asof,
// data-nvc-creation and data-nvc-review (npm run nvc:record rewrites them).
// Step 1 (approval to welcome letter) sits against case creation, step 4
// (documents to DQ) against document review.
AV.nvcNow = (el) => {
  const d = el.dataset, c = +d.nvcCreation, r = +d.nvcReview;
  if (!d.nvcAsof || !Number.isFinite(c) || !Number.isFinite(r)) return null;
  return {asof: d.nvcAsof, byStep: {1: c, 4: r}};
};
// My estimate of the total at NVC's pace: the members' median total, plus
// however much longer NVC's figure is than the members' median for its step.
// Keep in step with nvcPaceText in scripts/data-snapshots/refresh.mjs.
AV.nvcPace = (total, phases, nvc, wait) => {
  let add = 0;
  // DQ to interview letter (step 5): the days since the earliest DQ in the
  // earliest month with no IL drop logged, a floor, since they are still counting.
  const byStep = wait ? {...nvc.byStep, 5: wait.hi} : nvc.byStep;
  for (const [step, v] of Object.entries(byStep)) {
    const p = phases.find(d => +d.step === +step);
    if (p && p.median_days != null) add += Math.max(0, v - +p.median_days);
  }
  return +total + add;
};
// The members who have waited longest with no letter logged: the earliest DQ
// month in awaiting_il, counted to the data's own date. A missing letter
// doesn't prove a member is still waiting, so the label says "no letter logged".
// Keep in step with waitingText in scripts/data-snapshots/refresh.mjs.
AV.oldestWaiting = (awaiting, asOf) => {
  const m = (awaiting || []).slice().sort((a, b) => a.dq_month.localeCompare(b.dq_month))[0];
  if (!m || !asOf) return null;
  const days = (d) => Math.round((AV.day(asOf) - AV.day(d)) / 864e5);
  return {lo: days(m.newest_dq), hi: days(m.oldest_dq), n: +m.members_waiting, from: m.oldest_dq, to: m.newest_dq};
};
// The date day counts run to. The dashboard loads live data, but counts to the
// date of the saved figures (data-count-to on <main>, written by
// scripts/data-snapshots/refresh.mjs), so it gives the same days as the wait
// times and interview letters pages. A chart whose data holds a later date
// than that counts to the data's own date instead.
AV.countDate = (stamp, asOf, dates = []) =>
  !stamp || !asOf || asOf < stamp || dates.some(d => d && String(d).slice(0, 10) > stamp) ? asOf : stamp;
AV.countTo = (dates) => AV.countDate((document.querySelector('main[data-count-to]') || {dataset: {}}).dataset.countTo, AV.dataAsOf, dates);
// The same for the longest wait, which reads only the earliest DQ month.
AV.longestWait = (a) => {
  if (a.status !== 'ok') return null;
  const w = AV.oldestWaiting(a.data, AV.dataAsOf);
  return w && AV.oldestWaiting(a.data, AV.countTo([w.to]));
};
AV.fMonth = d3.utcFormat('%B');
dash.draw('nvc-pace', (el) => {
  const nvc = AV.nvcNow(el), e = dash.data('end_to_end'), p = dash.data('phases'), a = dash.data('awaiting_il');
  if (e.status === 'loading' || p.status === 'loading' || a.status === 'loading') return;
  const m = e.status === 'ok' && e.data[0];
  if (!nvc || !m || p.status !== 'ok') { el.textContent = ''; return; }
  const wait = AV.longestWait(a);
  const total = AV.nvcPace(m.median_days, p.data, nvc, wait);
  // Just the figure: the footnote under the chart says how it is built.
  el.textContent = `${wait ? 'at least' : 'about'} ${total} days`;
});
// How long each step takes after I-130 approval: then and now. One row per
// step, every bar from a shared 0. "Then" is the members' median from regular
// drops (bar = median, line = middle half). "Now" sits under it where there is
// a current figure: NVC's own figure on its two rows (orange), and on
// DQ to interview letter the days the earliest still-waiting DQ month has
// waited so far (striped, a floor). The medical steps happen inside
// "Interview letter to interview", so they appear in its tooltip, not as rows.
// Superscripts point to the footnotes under the chart.
const STEP_NAMES = {1: 'NVC opens your case', 2: 'You pay the fees', 3: 'You send your documents', 4: 'NVC reviews them, to DQ',
  5: 'Wait for an interview letter', 6: 'Letter to interview', 9: 'Interview to passport back'};
dash.draw('steps', (el) => {
  const r = AV.ready(el, ['phases']); if (!r) return;
  const all = r[0].map(d => ({...d, step: +d.step, med: +d.median_days, lo: +d.p25_days, hi: +d.p75_days, sub: d.stage === 'Interview stage'}))
    .filter(d => d.median_days != null).sort((a, b) => a.step - b.step);
  const rows = all.filter(d => !d.sub), subs = all.filter(d => d.sub);
  const nvc = AV.nvcNow(el);
  const aw = dash.data('awaiting_il'), wait = AV.longestWait(aw);
  for (const d of rows) {
    d.name = STEP_NAMES[d.step] || d.label;
    d.formal = d.label;
    d.now = nvc && nvc.byStep[d.step] != null ? {v: nvc.byStep[d.step], kind: 'nvc', fn: 3}
      : wait && d.step === 5 && wait.hi > Math.max(d.hi, d.med) ? {v: wait.hi, kind: 'wait', fn: 4} : null;
  }
  const narrow = (el.clientWidth || 700) < 640, gap = 6;
  const nowText = d => d.now.kind === 'nvc' ? `${d.now.v} d now` : `${d.now.v} d so far, no letter logged`;
  const probe = AV.frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
  const lw = narrow ? 0 : Math.min(Math.max(AV.measure(probe.svg, rows.map(d => d.name), 'av-lbl'), AV.measure(probe.svg, rows.map(d => d.formal), 'av-tick')) + 24, probe.W * 0.34);
  const rw = AV.measure(probe.svg, rows.filter(d => d.now).map(nowText), 'av-lbl') + 22;
  for (const d of rows) d.nw = d.now ? AV.measure(probe.svg, [nowText(d)], 'av-lbl') + 10 : 0;
  const W = probe.W, m = {t: 4, r: narrow ? 6 : 8, b: 26, l: lw}, iw = W - m.l - m.r;
  probe.svg.remove();
  const end = d => Math.max(d.hi, d.med, d.now ? d.now.v : 0);
  const x = d3.scaleLinear([0, d3.max(rows, end)], [0, iw - (narrow ? 0 : rw)]).nice();
  // A now-label that won't fit right of its bar goes on a line under it.
  for (const d of rows) d.below = d.now && x(d.now.v) + gap + d.nw > iw;
  // Row heights: phones put the step names on a line above the bars.
  let y = 0;
  for (const d of rows) {
    d.y = y; const head = narrow ? 22 : 0, bars = d.now ? 34 : 18;
    d.thenY = y + head + (narrow ? 4 : (d.now ? 6 : 10)); d.nowY = d.thenY + 16;
    d.h = Math.max(narrow ? 0 : 44, head + bars + (narrow ? 14 : 12) + (d.below ? 16 : 0)); y += d.h;
  }
  const H = y;
  const said = rows.map(d => `${d.name}: ${d.med} days then` + (d.now ? (d.now.kind === 'nvc' ? `, ${d.now.v} days now by NVC\u2019s own figure` : `, now ${d.now.v} days so far with no letter logged`) : '')).join('. ');
  const f = AV.frame(el, H + 30, m, `How long each step takes after I-130 approval, then and now, in days. ${said}.`);
  const T = AV.tip(el);
  const id = 'avd-now-' + Math.random().toString(36).slice(2, 8);
  const p = f.svg.append('defs').append('pattern').attr('id', id).attr('patternUnits', 'userSpaceOnUse').attr('width', 6).attr('height', 6).attr('patternTransform', 'rotate(45)');
  p.append('rect').attr('width', 6).attr('height', 6).style('fill', 'var(--color-card)');
  p.append('rect').attr('width', 2.5).attr('height', 6).style('fill', 'var(--av-wait)');
  AV.axis(f.g.append('g').attr('transform', `translate(0,${H})`), d3.axisBottom(x).ticks(Math.max(3, Math.min(narrow ? 4 : 6, Math.floor(x.range()[1] / 60)))).tickSize(-H).tickFormat(d => d + ' d'))
    .call(a => { a.select('.domain').remove(); a.selectAll('.tick line').style('stroke', 'var(--color-border)').style('stroke-opacity', 0.6); });
  const g = f.g.selectAll(null).data(rows).join('g');
  // Step name, with the formal milestone pair beside it (wide) or after it (phone).
  const name = g.append('text').attr('class', 'av-lbl').attr('x', narrow ? 0 : -lw).attr('y', d => narrow ? d.y + 14 : d.thenY + 4).style('font-weight', 600).text(d => d.name);
  if (!narrow) g.filter(d => d.formal !== d.name).append('text').attr('class', 'av-tick').attr('x', -lw).attr('y', d => d.thenY + 20).text(d => d.formal)
    .each(function () { const t = d3.select(this); while (this.getComputedTextLength() > lw - 12 && t.text().length > 8) t.text(t.text().slice(0, -2).trimEnd() + '\u2026'); });
  // Then: median bar and middle-half line.
  g.append('rect').attr('x', 0).attr('y', d => d.thenY).attr('height', 10).attr('width', d => Math.max(2, x(d.med))).attr('rx', 2).style('fill', 'var(--av-1)');
  g.append('line').attr('x1', d => x(d.lo)).attr('x2', d => x(d.hi)).attr('y1', d => d.thenY + 5).attr('y2', d => d.thenY + 5).style('stroke', 'var(--color-fg)').style('stroke-width', 1.2);
  for (const k of ['lo', 'hi']) g.append('line').attr('x1', d => x(d[k])).attr('x2', d => x(d[k])).attr('y1', d => d.thenY).attr('y2', d => d.thenY + 10).style('stroke', 'var(--color-fg)').style('stroke-width', 1.2);
  g.append('text').attr('class', 'av-lbl av-num').attr('x', d => x(Math.max(d.med, d.hi)) + gap).attr('y', d => d.thenY + 9).style('fill', 'var(--color-fg)').style('font-weight', 600).text(d => `${d.med} d`);
  // Now: NVC's figure as a solid orange bar; the letter wait so far striped.
  const nw = g.filter(d => d.now);
  nw.append('rect').attr('x', d => d.now.kind === 'wait' ? 0.5 : 0).attr('y', d => d.nowY).attr('height', 12).attr('width', d => x(d.now.v)).attr('rx', 2)
    .style('fill', d => d.now.kind === 'wait' ? `url(#${id})` : 'var(--av-2)').style('stroke', d => d.now.kind === 'wait' ? 'var(--av-wait)' : null);
  const nl = nw.append('text').attr('class', 'av-lbl av-num').style('font-weight', 600).style('fill', 'var(--color-fg)');
  nl.append('tspan').text(nowText);
  nl.append('tspan').attr('dy', -5).style('font-size', '0.7em').text(d => d.now.fn);
  nl.attr('x', d => d.below ? 0 : x(d.now.v) + gap).attr('y', d => d.below ? d.nowY + 27 : d.nowY + 10);
  AV.hover(g.append('rect').attr('x', -lw).attr('y', d => d.y).attr('width', f.iw + lw).attr('height', d => d.h).attr('fill', 'transparent'), T,
    d => [d.name, d.label, `Then: median ${d.med} days, middle half ${d.lo} to ${d.hi} days`, `${d.n} completed reports`,
      ...(d.step === 6 ? subs.map(s => `${s.label}: median ${s.med} days`) : []),
      ...(d.now && d.now.kind === 'nvc' ? [`Now: NVC\u2019s own figure, ${d.now.v} days (${d.step === 1 ? 'case creation' : 'document review'}, ${AV.fDay(AV.day(nvc.asof))})`] : []),
      ...(d.now && d.now.kind === 'wait' ? [`Now: ${wait.n} ${wait.n === 1 ? 'member' : 'members'} DQ\u2019d ${AV.fDay(AV.day(wait.from))}${wait.from === wait.to ? '' : ' to ' + AV.fDay(AV.day(wait.to))}, ${wait.lo === wait.hi ? wait.lo : wait.lo + ' to ' + wait.hi} days so far with no letter logged${wait.n < 10 ? ' (few cases)' : ''}`] : [])]);
});

// ---------- Interview letters ----------
// One row per drop, oldest at the top. Left: the DQ dates the drop reached,
// on a quarterly axis. Right: letters members reported, from 0. Under 768 px
// the panels stack, each with its own row labels.
dash.draw('drops', (el) => {
  const r = AV.ready(el, ['il_drops', 'il_since']); if (!r) return;
  const rows = r[0].map(d => ({...d, t: AV.day(d.drop_date), a: AV.day(d.dq_from), b: AV.day(d.dq_to), n: +d.ils_issued,
    p25: AV.day(d.dq_p25 || d.dq_from), p75: AV.day(d.dq_p75 || d.dq_to),
    gap: d.gap_days === '' || d.gap_days == null ? null : +d.gap_days})).sort((p, q) => p.t - q.t);
  if (!rows.length) {
    el.textContent = 'No regular London drops in the available tracker data.';
    return;
  }
  const W = Math.max(260, el.clientWidth || 600), stacked = W < 768, head = 24, axisH = 24;
  // Phones give each DQ row a second line for its date range, under the bar.
  const rhB = 26, rhA = stacked ? 40 : 26;
  const fD = d3.utcFormat("%-d %b '%y"), fDM = d3.utcFormat('%-d %b');
  const range = d => +d.a === +d.b ? fD(d.a) : (d.a.getUTCFullYear() === d.b.getUTCFullYear() ? `${fDM(d.a)}–${fD(d.b)}` : `${fD(d.a)}–${fD(d.b)}`);
  const probe = AV.frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
  const dateW = AV.measure(probe.svg, rows.map(d => fD(d.t)), 'av-lbl') + 14;
  const nW = AV.measure(probe.svg, rows.map(d => String(d.n)), 'av-lbl') + 8;
  // Anchor the observation gap to the latest regular batch in these data.
  const last = rows[rows.length - 1];
  const gapFrom = el.dataset.openGapLabel && r[1][0]?.days_since > 0 ? d3.utcDay.offset(last.t, 1) : null;
  const extra = gapFrom ? 1 : 0;
  const bodyA = (rows.length + extra) * rhA, bodyB = (rows.length + extra) * rhB;
  const panelA = head + bodyA + axisH, panelB = head + bodyB + axisH;
  const H = stacked ? panelA + 16 + panelB : panelA;
  const f = AV.frame(el, H, {t: 0, r: 0, b: 0, l: 0},
    `Recorded regular London drops, oldest first. ${rows.length} drops. The latest, on ${AV.fDay(last.t)}, reached DQ dates up to ${AV.fDay(last.b)} with ${last.n} letters reported.` +
    (gapFrom ? ` ${el.dataset.openGapLabel} since ${AV.fDay(gapFrom)}.` : ''));
  // Panel boxes: [x, y, width] of each plot area, after the date column.
  const gapW = 44;
  const barW = stacked ? W - dateW - nW : Math.max(140, Math.min(220, W * 0.22));
  const spanW = stacked ? W - dateW : W - dateW - barW - nW - gapW;
  const A = {x: dateW, y: head, w: spanW}, B = stacked ? {x: dateW, y: panelA + 16 + head, w: barW} : {x: dateW + spanW + gapW, y: head, w: barW};
  // Quarterly x-axis for DQ dates; every other quarter when space is tight.
  const q0 = d3.utcMonth.every(3).floor(d3.min(rows, d => d.a)), q1 = d3.utcMonth.every(3).ceil(d3.utcDay.offset(d3.max(rows, d => d.b), 1));
  const xa = d3.scaleUtc([q0, q1], [0, A.w]);
  const quarters = d3.utcMonth.every(3).range(q0, d3.utcDay.offset(q1, 1));
  const step = Math.ceil(quarters.length / Math.max(2, Math.floor(A.w / 62)));
  const ticks = quarters.filter((q, i) => i % step === 0);
  const xb = d3.scaleLinear([0, d3.max(rows, d => d.n)], [0, B.w]).nice();
  const T = AV.tip(el);
  const panel = (P, title) => {
    const g = f.g.append('g').attr('transform', `translate(${P.x},${P.y})`);
    g.append('text').attr('class', 'av-lbl').style('font-weight', 600).attr('x', stacked ? -dateW : 0).attr('y', -9).text(title);
    return g;
  };
  // Left panel: DQ spans.
  const ga = panel(A, 'DQ dates covered');
  ga.selectAll('line.grid').data(ticks).join('line').attr('x1', xa).attr('x2', xa).attr('y1', 0).attr('y2', bodyA)
    .style('stroke', 'var(--cds-chart-grid)').style('stroke-dasharray', '3 3');
  const axA = AV.axis(ga.append('g').attr('transform', `translate(0,${bodyA})`), d3.axisBottom(xa).tickValues(ticks).tickFormat(AV.fMonS).tickSize(4));
  axA.select('.domain').remove();
  axA.selectAll('.tick text').filter(q => xa(q) > A.w - 24).attr('text-anchor', 'end');
  // Right panel: letters reported.
  const gb = panel(B, 'Letters reported to the tracker');
  AV.axis(gb.append('g').attr('transform', `translate(0,${bodyB})`), d3.axisBottom(xb).ticks(Math.max(2, Math.floor(B.w / 60))).tickSize(-bodyB)).select('.domain').remove();
  gb.append('line').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', bodyB).style('stroke', 'var(--cds-chart-axis)');
  // Row stripes and date labels, once per panel when stacked, once overall otherwise.
  // Bar centre in each panel; on phones the DQ bar sits in the top half of its row.
  const cyA = (d, i) => i * rhA + (stacked ? 13 : rhA / 2), cy = (d, i) => i * rhB + rhB / 2;
  for (const [g, rh, c] of stacked ? [[ga, rhA, cyA], [gb, rhB, cy]] : [[ga, rhA, cyA]]) {
    g.selectAll('rect.stripe').data(rows).join('rect').attr('x', -dateW).attr('y', (d, i) => i * rh).attr('height', rh)
      .attr('width', W).style('fill', (d, i) => i % 2 ? 'transparent' : 'var(--color-tint)').lower();
    g.selectAll('text.date').data(rows).join('text').attr('class', 'av-lbl av-num').attr('x', -10).attr('y', c).attr('dy', '0.35em')
      .attr('text-anchor', 'end').text(d => fD(d.t));
  }
  // Thin whisker from oldest to newest DQ date; solid core over the middle half.
  const end = d => xa(d3.utcDay.offset(d.b, 1));
  ga.selectAll('line.whisker').data(rows).join('line').attr('x1', d => xa(d.a)).attr('x2', end).attr('y1', cyA).attr('y2', cyA)
    .style('stroke', 'var(--av-1)').style('stroke-width', 1.5);
  for (const k of ['a', 'b']) ga.selectAll('line.cap-' + k).data(rows.filter(d => +d.a !== +d.b)).join('line')
    .attr('x1', d => k === 'a' ? xa(d.a) : end(d)).attr('x2', d => k === 'a' ? xa(d.a) : end(d))
    .attr('y1', d => cyA(d, rows.indexOf(d)) - 4).attr('y2', d => cyA(d, rows.indexOf(d)) + 4).style('stroke', 'var(--av-1)').style('stroke-width', 1.5);
  ga.selectAll('rect.span').data(rows).join('rect').attr('y', (d, i) => cyA(d, i) - 5).attr('height', 10).attr('rx', 3)
    .attr('x', d => Math.min(xa(d.p25), xa(d3.utcDay.offset(d.p75, 1)) - 4))
    .attr('width', d => Math.max(4, xa(d3.utcDay.offset(d.p75, 1)) - xa(d.p25))).style('fill', 'var(--av-1)');
  ga.selectAll('text.range').data(rows).join('text').attr('class', 'av-lbl-m av-num').attr('y', cyA).attr('dy', '0.35em').text(range)
    .each(function (d, i) {
      const t = d3.select(this), x1 = Math.max(xa(d.a) + 4, xa(d3.utcDay.offset(d.b, 1))), w = this.getComputedTextLength();
      if (stacked) t.attr('x', Math.max(0, Math.min(xa(d.a), A.w - w))).attr('y', i * rhA + 30);
      else if (x1 + 6 + w <= A.w + gapW - 10) t.attr('x', x1 + 6);
      else t.attr('x', xa(d.a) - 6).attr('text-anchor', 'end');
    });
  gb.selectAll('rect.n').data(rows).join('rect').attr('x', 0).attr('y', (d, i) => cy(d, i) - 6).attr('height', 12)
    .attr('width', d => Math.max(1, xb(d.n))).attr('rx', 2).style('fill', 'var(--av-1)');
  gb.selectAll('text.n').data(rows).join('text').attr('class', 'av-lbl av-num').attr('x', d => xb(d.n) + 5).attr('y', cy).attr('dy', '0.35em').text(d => d.n);
  if (gapFrom) {
    // Phones get the short form; the full label is in the chart's description.
    const label = stacked ? 'No regular drop logged since ' + fD(gapFrom)
      : (el.dataset.openGapLabel) + ', since ' + AV.fDay(gapFrom);
    for (const [g, rh] of stacked ? [[ga, rhA], [gb, rhB]] : [[ga, rhA]]) {
      const y = rows.length * rh;
      g.append('rect').attr('class', 'av-open-gap').attr('x', -dateW).attr('y', y).attr('width', W).attr('height', rh)
        .style('fill', 'var(--color-tint)').style('stroke', 'var(--cds-chart-grid)').style('stroke-dasharray', '3 3');
      g.append('text').attr('class', 'av-lbl').attr('x', -dateW + 6).attr('y', y + rh / 2).attr('dy', '0.35em').text(label);
    }
  }
  const tipRows = d => ['Drop on ' + AV.fDay(d.t) + (d.time_london ? ', ' + d.time_london + ' London time' : ''),
    'DQ dates ' + AV.fDay(d.a) + ' to ' + AV.fDay(d.b), ...(+d.a !== +d.b ? ['Middle half ' + AV.fDay(d.p25) + ' to ' + AV.fDay(d.p75)] : []), d.n + (d.n === 1 ? ' letter' : ' letters') + ' reported',
    ...(d.interview_from ? ['Interviews ' + AV.fDay(AV.day(d.interview_from)) + ' to ' + AV.fDay(AV.day(d.interview_to))] : []),
    d.gap == null ? 'First drop on record' : d.gap + ' days after the drop before'];
  for (const [P, g] of [[A, ga], [B, gb]])
    AV.hover(g.selectAll('rect.hit').data(rows).join('rect').attr('x', stacked || P === A ? -dateW : -gapW).attr('y', (d, i) => i * (P === A ? rhA : rhB))
      .attr('width', stacked ? W : (P === A ? dateW + A.w + gapW : B.w + nW + gapW)).attr('height', P === A ? rhA : rhB).attr('fill', 'transparent'), T, tipRows);
});

// The alert under the drops chart turns red once the current wait is longer
// than any gap between drops on record, and says how it compares.
dash.draw('il-alert', (el) => {
  const drops = dash.data('il_drops'), since = dash.data('il_since');
  if (drops.status !== 'ok' || since.status !== 'ok' || !since.data[0]?.last_drop) return;
  const gaps = drops.data.map(d => +d.gap_days).filter(n => n > 0), longest = gaps.length ? Math.max(...gaps) : null;
  const days = since.data[0].days_since, ctx = el.querySelector('.avd-alert__ctx');
  const over = longest != null && days > longest;
  el.classList.toggle('avd-alert--over', over);
  if (ctx) ctx.textContent = longest == null ? '' : over ? `, longer than any gap between charted drops (${longest} days)` : `. The longest gap between charted drops is ${longest} days`;
});

// The line over the letter charts: when the last regular drop went out, the
// latest DQ date it reached, and how long the earliest members DQ'd after it
// have waited with no letter logged. It says nothing about how far "behind"
// London is: the wait is the members', measured from their own DQ dates.
// Keep in step with ilFrontText in scripts/data-snapshots/refresh.mjs.
// London sent a drop on DEC_DROP that no member in its regular queue has logged,
// so the data can't show it. The line says so until the data holds that drop.
const DEC_DROP = '2026-12-07';
dash.draw('il-front', (el) => {
  const k = dash.data('key_stats'), s = dash.data('il_since'), a = dash.data('awaiting_il');
  if ([k, s, a].some(d => d.status === 'loading')) return;
  const front = k.status === 'ok' && (k.data.find(r => r.metric === 'latest_dq_with_il') || {}).value;
  const last = s.status === 'ok' && s.data[0] && s.data[0].last_drop;
  if (!front || !last || !AV.dataAsOf) { el.textContent = ''; return; }
  const first = a.status === 'ok' ? AV.oldestWaiting(a.data, AV.dataAsOf) : null, asOf = AV.countTo([last, front, first && first.to]);
  const w = first && AV.oldestWaiting(a.data, asOf), f = v => AV.fDay(AV.day(String(v).slice(0, 10)));
  el.textContent = `As of ${f(asOf)}, the last interview letter (IL) drop in these charts was on ${f(last)}, for cases DQ\u2019d up to ${f(front)}.`
    + (last < DEC_DROP ? ` London sent another drop on ${f(DEC_DROP)}, but no regular-queue member has logged it.` : '')
    + (w ? ` Members DQ\u2019d in ${AV.fMonth(AV.day(w.from))} ${w.from.slice(0, 4)} have waited up to ${w.hi} days with no letter logged.` : '');
});

// The wait from DQ to interview letter by the quarter members were DQ'd:
// one bar per quarter at its median, with a pale band for the middle half.
// Quarters still in progress have no median; their members still waiting
// show as a striped bar of the wait so far, counted to the data's own date.
// Each row is a line of text over a full-width bar, so phones fit it too.
dash.draw('dq-wait-bars', (el) => {
  const r = AV.ready(el, ['dq_quarters', 'awaiting_il']); if (!r) return;
  const [qs, waiting] = r;
  if (!qs.length || !AV.dataAsOf) { el.textContent = 'No quarter has enough members yet.'; return; }
  const now = AV.day(AV.countTo(waiting.map(m => m.newest_dq))), days = s => Math.round((now - AV.day(s)) / 864e5);
  const rows = qs.slice().sort((a, b) => a.quarter_start.localeCompare(b.quarter_start)).map(q => {
    const start = q.quarter_start.slice(0, 7), end = d3.utcFormat('%Y-%m')(d3.utcMonth.offset(AV.day(q.quarter_start), 2));
    const w = waiting.filter(m => m.dq_month >= start && m.dq_month <= end);
    const row = {q, med: q.complete && q.median_days != null ? +q.median_days : null};
    if (row.med == null && w.length) {
      row.n = d3.sum(w, m => +m.members_waiting);
      row.lo = days(d3.max(w, m => m.newest_dq)); row.hi = days(d3.min(w, m => m.oldest_dq));
    }
    return row;
  });
  const narrow = (el.clientWidth || 600) < 500;
  const sub = ({q, med}) => `${q.members} members` + (med == null ? (q.letters ? `, ${q.letters} with letters` : '')
    : q.no_letter ? `, ${q.no_letter} ${narrow ? 'no letter' : 'with no letter logged'}` : '');
  const val = d => d.med != null ? `${d.med} days` : d.n ? `${d.n} still waiting: ${d.lo === d.hi ? d.hi : `${d.lo}–${d.hi}`} days so far` : 'No median yet';
  const said = rows.map(d => `${d.q.quarter}: ${d.med != null ? `median ${d.med} days, middle half ${d.q.p25_days} to ${d.q.p75_days}` : val(d)}`).join('. ');
  const rh = narrow ? 70 : 54, f = AV.frame(el, rows.length * rh + 46, {t: 4, r: 8, b: 42, l: 2},
    `Wait from DQ to interview letter by the quarter members were DQ\u2019d, as of ${AV.fDay(now)}. ${said}.`);
  const x = d3.scaleLinear([0, d3.max(rows, d => Math.max(d.q.p75_days || 0, d.med || 0, d.hi || 0))], [0, f.iw]).nice();
  // Stripes for "still waiting", as the outcome chart draws them.
  const id = 'avd-wait-' + Math.random().toString(36).slice(2, 8);
  const p = f.svg.append('defs').append('pattern').attr('id', id).attr('patternUnits', 'userSpaceOnUse').attr('width', 6).attr('height', 6).attr('patternTransform', 'rotate(45)');
  p.append('rect').attr('width', 6).attr('height', 6).style('fill', 'var(--color-card)');
  p.append('rect').attr('width', 2.5).attr('height', 6).style('fill', 'var(--av-wait)');
  AV.axis(f.g.append('g').attr('transform', `translate(0,${rows.length * rh})`), d3.axisBottom(x).ticks(6).tickSize(-rows.length * rh))
    .call(a => { a.select('.domain').remove(); a.selectAll('.tick line').style('stroke', 'var(--color-border)').style('stroke-opacity', 0.6); });
  f.g.append('text').attr('class', 'av-tick').attr('x', f.iw / 2).attr('y', rows.length * rh + 36).attr('text-anchor', 'middle').text('Days from DQ to interview letter');
  const g = f.g.selectAll(null).data(rows).join('g').attr('transform', (d, i) => `translate(0,${i * rh})`);
  const head = g.append('text').attr('class', 'av-lbl').attr('y', 16);
  head.append('tspan').style('font-weight', 600).text(d => d.q.quarter);
  head.append('tspan').attr('class', 'av-tick').attr('dx', 6).text(d => sub(d));
  const done = g.filter(d => d.med != null);
  done.append('rect').attr('x', d => x(d.q.p25_days)).attr('y', 24).attr('width', d => Math.max(2, x(d.q.p75_days) - x(d.q.p25_days))).attr('height', 22).attr('rx', 3).style('fill', 'var(--av-1)').style('opacity', 0.45);
  done.append('rect').attr('x', 0).attr('y', 30).attr('width', d => x(d.med)).attr('height', 10).attr('rx', 2).style('fill', 'var(--av-1)');
  done.append('circle').attr('cx', d => x(d.med)).attr('cy', 35).attr('r', 5).style('fill', 'var(--av-1)');
  const open = g.filter(d => d.med == null && d.n);
  open.append('rect').attr('x', 0.5).attr('y', 27).attr('width', d => x(d.hi)).attr('height', 16).attr('rx', 2)
    .style('fill', `url(#${id})`).style('stroke', 'var(--av-wait)').style('stroke-width', 1);
  // The figure sits right of the bar where it fits; else under the bar on phones, or at the row's end above it.
  g.each(function (d) {
    const end = d.med != null ? x(Math.max(d.med, d.q.p75_days)) : d.n ? x(d.hi) : 0;
    const t = d3.select(this).append('text').attr('class', 'av-lbl av-num').style('font-weight', 600)
      .style('fill', 'var(--color-fg)').text(val(d));
    const w = t.node().getComputedTextLength();
    if (end + 8 + w <= f.iw) t.attr('x', end + 8).attr('y', 39);
    else if (narrow) t.attr('x', 0).attr('y', 62);
    else t.attr('x', f.iw).attr('y', 16).attr('text-anchor', 'end');
  });
  // A row label too long for the width keeps just the member count.
  head.each(function (d) {
    const fig = this.parentNode.querySelector('.av-num'), beside = fig.getAttribute('text-anchor') === 'end' ? fig.getComputedTextLength() + 12 : 0;
    if (this.getComputedTextLength() + beside > f.iw) d3.select(this).select('.av-tick').text(`${d.q.members} members`);
  });
});

// The bars and the waiting count must agree. The API leaves out quarters with
// fewer than 5 members, so members still waiting from such a quarter get no
// bar: this sentence says how many, and from which months.
dash.draw('dq-wait-rest', (el) => {
  const r = AV.ready(el, ['dq_quarters', 'awaiting_il']); if (!r) return;
  const [qs, waiting] = r, ym = d3.utcFormat('%Y-%m'), shown = new Set();
  for (const q of qs) for (let i = 0; i < 3; i++) shown.add(ym(d3.utcMonth.offset(AV.day(q.quarter_start), i)));
  const total = d3.sum(waiting, m => +m.members_waiting);
  const rest = waiting.filter(m => !shown.has(m.dq_month)).sort((a, b) => a.dq_month.localeCompare(b.dq_month));
  const n = d3.sum(rest, m => +m.members_waiting);
  if (!total) { el.textContent = ''; return; }
  if (!n) { el.textContent = `The bars include all ${total} members DQ\u2019d after the last drop\u2019s reach with no letter logged.`; return; }
  // "November and December 2026": month names, each year said once.
  const byYear = d3.groups(rest, m => m.dq_month.slice(0, 4)).map(([y, ms]) => {
    const names = [...new Set(ms.map(m => AV.fMonth(AV.day(m.dq_month + '-01'))))];
    return (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]) + ' ' + y;
  });
  el.textContent = `The bars show ${total - n} of the ${total} members DQ\u2019d after the last drop\u2019s reach with no letter logged. `
    + `The other ${n}, DQ\u2019d in ${byYear.join(' and ')}, get no bar: a quarter needs at least 5 members to have one.`;
});

// Records are grouped by document-complete month. The cutoff count is not
// a scheduling order or confirmation that a case is still waiting.
dash.draw('awaiting', (el) => {
  const r = AV.ready(el, ['awaiting_il']); if (!r) return;
  const rows = r[0].slice().sort((a, b) => a.dq_month.localeCompare(b.dq_month));
  const max = d3.max(rows, d => +d.members_waiting) || 1;
  el.replaceChildren();
  if (!rows.length) { el.textContent = 'No tracker records meet this cutoff rule.'; return; }
  const t = d3.select(el).append('table').attr('class', 'avd-queue');
  t.append('caption').attr('class', 'sr-only').text('Members DQ\u2019d after the last drop\u2019s reach, with no letter logged, by DQ month.');
  const hr = t.append('thead').append('tr');
  hr.append('th').attr('scope', 'col').text('DQ month');
  hr.append('th').attr('scope', 'col').attr('class', 'avd-queue__bar').text('Records');
  const tr = t.append('tbody').selectAll('tr').data(rows).join('tr');
  tr.append('th').attr('scope', 'row').text(d => AV.fMon(AV.mon(d.dq_month)));
  const bc = tr.append('td').attr('class', 'avd-queue__bar').append('div').attr('class', 'avd-queue__cell');
  bc.append('span').attr('class', 'avd-queue__fill').style('width', d => (100 * d.members_waiting / max) + '%');
  bc.append('span').attr('class', 'av-num').text(d => d.members_waiting);
});

// ---------- Interviews ----------
// The seven outcomes in three tiers. Each keeps its own mark: the check for
// 221(g) later approved, stripes for 221(g) not yet approved, an outline for
// 212(a)(4) refusals, a cross for the travel ban, so colour is never the only cue.
const OUTCOME_TIERS = [
  {tier: 'Approved', cls: 'approved', items: [['Approved at interview', {fill: 'var(--av-1)'}], ['221(g), later approved', {fill: 'var(--av-later)', mark: 'check'}]]},
  {tier: 'Pending or paused', cls: 'pending', items: [['221(g), not yet approved', {fill: 'var(--av-wait)', mark: 'hatch'}], ['Held by the visa pause', {fill: 'var(--av-wait)'}]]},
  {tier: 'Refused', cls: 'refused', items: [['Refused', {fill: 'var(--av-refused)'}], ['Refused under 212(a)(4), public charge', {hollow: 'var(--av-refused)'}], ['Refused under 212(f), travel ban', {fill: 'var(--av-refused)', mark: 'cross'}]]},
];
function outcomeMark(svg, g, sz, s) {
  if (s.mark === 'hatch') {
    let id = svg.attr('data-hatch');
    if (!id) {
      id = 'avd-hatch-' + Math.random().toString(36).slice(2, 8); svg.attr('data-hatch', id);
      const p = svg.append('defs').append('pattern').attr('id', id).attr('patternUnits', 'userSpaceOnUse').attr('width', 5).attr('height', 5).attr('patternTransform', 'rotate(45)');
      p.append('rect').attr('width', 5).attr('height', 5).style('fill', 'var(--av-wait)');
      p.append('rect').attr('width', 2).attr('height', 5).style('fill', 'var(--color-card)').style('opacity', 0.6);
    }
    // A solid outline keeps the striped square's edge at full contrast.
    return g.append('rect').attr('x', 0.5).attr('y', 0.5).attr('width', sz - 1).attr('height', sz - 1).attr('rx', 2)
      .style('fill', `url(#${id})`).style('stroke', 'var(--av-wait)').style('stroke-width', 1);
  }
  if (s.hollow) return g.append('rect').attr('x', 1).attr('y', 1).attr('width', sz - 2).attr('height', sz - 2).attr('rx', 2)
    .style('fill', 'none').style('stroke', s.hollow).style('stroke-width', 2);
  g.append('rect').attr('width', sz).attr('height', sz).attr('rx', 2).style('fill', s.fill);
  const d = s.mark === 'check' ? `M${sz * 0.24} ${sz * 0.52}L${sz * 0.42} ${sz * 0.7}L${sz * 0.77} ${sz * 0.31}`
    : s.mark === 'cross' ? `M${sz * 0.28} ${sz * 0.28}L${sz * 0.72} ${sz * 0.72}M${sz * 0.72} ${sz * 0.28}L${sz * 0.28} ${sz * 0.72}` : null;
  if (d) g.append('path').attr('d', d)
    .style('fill', 'none').style('stroke', 'var(--color-card)').style('stroke-width', Math.max(1.5, sz * 0.12)).style('stroke-linecap', 'round').style('stroke-linejoin', 'round');
}
const outcomeCounts = (rows) => {
  const by = new Map(rows.map(d => [d.outcome, +d.members])), tot = d3.sum(rows, d => +d.members);
  const pct = n => tot ? (100 * n / tot).toFixed(1) + '%' : '–';
  return {tot, pct, tiers: OUTCOME_TIERS.map(t => ({...t, items: t.items.map(([name, s]) => ({name, s, n: by.get(name) || 0})), get n() { return d3.sum(this.items, i => i.n); }}))};
};

// Columns of 10, filled top to bottom then left to right, with a wider gap
// every 5 columns (50 members) and a running count under each fifth column.
dash.draw('waffle', (el) => {
  const r = AV.ready(el, ['outcomes']); if (!r) return;
  const {tot, pct, tiers} = outcomeCounts(r[0]);
  const cells = tiers.flatMap(t => t.items.flatMap(it => Array.from({length: it.n}, () => ({...it, tier: t.tier}))));
  const cols = Math.max(1, Math.ceil(cells.length / 10)), gap = 2, block = 6, blocks = Math.floor((cols - 1) / 5);
  const W = Math.max(240, el.clientWidth || 400);
  const sz = Math.max(8, Math.min(22, Math.floor((W - (cols - 1) * gap - blocks * block) / cols)));
  const cx = c => c * (sz + gap) + Math.floor(c / 5) * block;
  const H = 10 * (sz + gap) + 20;
  const f = AV.frame(el, H, {t: 0, r: 0, b: 0, l: 0},
    `${tot} reported interview outcomes, one square each, in columns of 10. ` + tiers.map(t => `${t.tier}: ${t.n} (${pct(t.n)})`).join('. ') + '.');
  const T = AV.tip(el);
  const g = f.g.selectAll('g.wf').data(cells).join('g').attr('class', 'wf')
    .attr('transform', (d, i) => `translate(${cx(Math.floor(i / 10))},${(i % 10) * (sz + gap)})`);
  g.each(function (d) { outcomeMark(f.svg, d3.select(this), sz, d.s); });
  AV.hover(g.append('rect').attr('width', sz).attr('height', sz).attr('fill', 'transparent'), T,
    d => [d.name, `${d.tier}: ${d.n} of ${tot} members (${pct(d.n)})`]);
  for (let c = 4; c < cols; c += 5)
    f.g.append('text').attr('class', 'av-tick av-num').attr('x', cx(c) + sz / 2).attr('y', 10 * (sz + gap) + 13).attr('text-anchor', 'middle').text((c + 1) * 10);
});

// Three tier cards beside the grid, built from the same marks and counts.
dash.draw('outcome-tiers', (el) => {
  const d = dash.data('outcomes');
  if (d.status !== 'ok') return;
  const {tot, pct, tiers} = outcomeCounts(d.data);
  el.replaceChildren();
  for (const t of tiers) {
    const card = d3.select(el).append('div').attr('class', `avd-tier avd-tier--${t.cls}`);
    const hd = card.append('p').attr('class', 'avd-tier__hd');
    hd.append('span').text(t.tier);
    const v = hd.append('span'); v.append('b').attr('class', 'av-num').text(t.n); v.append('span').attr('class', 'avd-tier__pct').text(' ' + pct(t.n));
    const ul = card.append('ul');
    for (const it of t.items) {
      const li = ul.append('li');
      const sv = li.append('svg').attr('width', 12).attr('height', 12).attr('viewBox', '0 0 12 12').attr('aria-hidden', 'true');
      outcomeMark(sv, sv.append('g'), 12, it.s);
      li.append('span').text(it.name);
      li.append('span').attr('class', 'av-num').text(`${it.n} · ${pct(it.n)}`);
    }
  }
  d3.select(el).append('p').attr('class', 'av-muted').text(`Out of ${tot} outcomes members reported.`);
});

// Fastest to slowest member on a plain day scale, with the median as a dot.
// The site shows medians only, never averages. Both rows are the
// same measure, so both are blue.
dash.draw('passport', (el) => {
  const r = AV.ready(el, ['passport_return']); if (!r) return;
  const rows = r[0].map(d => ({...d, med: +d.median_days, lo: +d.min_days, hi: +d.max_days}));
  const narrow = el.clientWidth < 460, rh = narrow ? 88 : 56;
  const probe = AV.frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
  const many = d => `${d.n} members`;
  const lw = narrow ? 0 : Math.max(AV.measure(probe.svg, rows.map(d => d.method), 'av-lbl'), AV.measure(probe.svg, rows.map(many), 'av-tick')) + 14;
  const f = AV.frame(el, rows.length * rh + 26, {t: 4, r: 18, b: 22, l: lw},
    'Days from interview to passport, by delivery method. ' + rows.map(d => `${d.method}, ${d.n} members: half within ${d.med} days, fastest ${d.lo}, slowest ${d.hi}.`).join(' '));
  const x = d3.scaleLinear([0, d3.max(rows, d => d.hi)], [0, f.iw]).nice();
  const ax = AV.axis(f.g.append('g').attr('transform', `translate(0,${rows.length * rh})`), d3.axisBottom(x).ticks(Math.max(3, Math.floor(f.iw / 70))).tickFormat(d => d + ' d').tickSize(-rows.length * rh));
  ax.select('.domain').remove();
  ax.selectAll('.tick line').attr('stroke-dasharray', '3 3');
  const T = AV.tip(el);
  const g = f.g.selectAll('g.r').data(rows).join('g').attr('transform', (d, i) => `translate(0,${i * rh})`);
  const cy = narrow ? 48 : 26;
  // Each row says how many members it rests on: beside the name on a phone, under it otherwise.
  const name = g.append('text').attr('class', 'av-lbl').attr('x', narrow ? 0 : -10).attr('y', narrow ? 13 : cy - 2).attr('text-anchor', narrow ? 'start' : 'end');
  name.append('tspan').text(d => d.method);
  if (narrow) name.append('tspan').attr('class', 'av-tick').attr('dx', 6).text(many);
  else g.append('text').attr('class', 'av-tick').attr('x', -10).attr('y', cy + 13).attr('text-anchor', 'end').text(many);
  g.append('line').attr('x1', d => x(d.lo)).attr('x2', d => x(d.hi)).attr('y1', cy).attr('y2', cy).style('stroke', 'var(--av-1)').attr('stroke-width', 2);
  g.append('circle').attr('cx', d => x(d.med)).attr('cy', cy).attr('r', 7).style('fill', 'var(--av-1)');
  g.append('text').attr('class', 'av-lbl-m av-num').attr('x', d => x(d.med)).attr('y', cy + 20).attr('text-anchor', 'start').text(d => `Half within ${d.med} d`);
  g.append('text').attr('class', 'av-lbl-m av-num').attr('x', d => x(d.hi)).attr('y', cy - 10).attr('text-anchor', 'end').text(d => `Slowest ${d.hi} d`)
    // On a short line, ending the label at the slowest point would push it off the left edge: start it at 0.
    .each(function (d) { if (x(d.hi) - this.getComputedTextLength() < 0) d3.select(this).attr('x', 0).attr('text-anchor', 'start'); });
  AV.hover(g.append('rect').attr('x', -lw).attr('width', f.iw + lw).attr('height', rh).attr('fill', 'transparent'), T,
    d => [d.method, `Half of members had it back within ${d.med} days (median)`, `Fastest ${d.lo}, slowest ${d.hi} days`, `${d.n} members`]);
});

dash.draw('airports', (el) => {
  const r = AV.ready(el, ['entry_airports']); if (!r) return;
  // Shares are of every member who named a port. Ports fewer than 5 members
  // used arrive added together in one row, which goes last.
  const tot = d3.sum(r[0], d => +d.members);
  const share = v => Math.round(100 * v / tot) + '%';
  const rows = r[0].map(d => ({label: d.airport, value: +d.members, other: d.other === true, color: d.other ? 'var(--color-border-strong)' : undefined}))
    .sort((a, b) => a.other - b.other || b.value - a.value);
  AV.hbars(el, rows, {aria: `Ports of entry used by 5 or more members, and all other ports together, of ${tot} members who named one`, fmt: v => `${v} (${share(v)})`, rowH: 24,
    tip: d => [d.label, `${d.value} of ${tot} members (${share(d.value)})`]});
});

// ---------- Escalations ----------
// One color per step on every escalation chart. "No escalation" is striped
// in the bars and a ring in the dot plot.
const ESC = [{field: 'writ_of_mandamus', name: 'Writ of mandamus', color: AV.C('c1')}, {field: 'demand_letter', name: 'Demand letter', color: AV.C('c2')},
  {field: 'inquiries_expedite_review', name: 'Inquiries, expedite or review', color: AV.C('c3')}, {field: 'no_escalation', name: 'No escalation mentioned', color: AV.C('c4'), stripe: true}];
dash.draw('esc-monthly', (el) => {
  const r = AV.ready(el, ['esc_monthly']); if (!r) return;
  AV.stack(el, r[0], {key: 'month', keys: ESC, pct: true, tipTotal: true, counts: el.dataset.counts === 'true', h: el.dataset.counts === 'true' ? 264 : 240,
    xfmt: k => d3.utcFormat('%b')(AV.mon(k)), tipHead: d => AV.fMon(AV.mon(d.k)),
    aria: 'Share of each month’s spouse I-130 approvals in 2026 by the most formal escalation step'});
});

dash.draw('esc-same', (el) => {
  const r = AV.ready(el, ['esc_same', 'same_queue_medians']); if (!r) return;
  const order = ['No escalation mentioned', 'Inquiries, expedite or review', 'Demand letter', 'Writ of mandamus'];
  const sty = Object.fromEntries(ESC.map(s => [s.name, s]));
  const pts = r[0].map(d => ({s: d.most_formal_step, v: +d.months_waited}));
  const med = Object.fromEntries(r[1].map(d => [d.most_formal_step, d]));
  const steps = order.filter(s => med[s]);
  const rad = 4, gap = 1.5, lh = 16, head = 2 * lh + 4;
  const probe = AV.frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
  const iw = probe.W - 20;
  const x = d3.scaleLinear(d3.extent(pts, d => d.v), [rad + 1, iw - rad - 1]).nice();
  // Lay each row out first, so its height fits its tallest stack of dots.
  let top = 0;
  const rows = steps.map(s => {
    const ps = pts.filter(p => p.s === s).sort((a, b) => a.v - b.v);
    const offs = AV.swarm(ps.map(p => x(p.v)), rad, gap);
    ps.forEach((p, i) => { p.off = offs[i]; });
    const half = d3.max(offs, Math.abs) + rad + 2;
    const row = {s, ps, m: med[s], y: top, cy: top + head + half, half};
    top += head + 2 * half + 14;
    return row;
  });
  const f = AV.frame(el, top + 24, {t: 4, r: 12, b: 22, l: 8}, 'Months from filing to I-130 approval by most formal escalation step, one dot per person');
  // Fewer month labels where they would touch ("12 mo14 mo").
  let nt = Math.max(3, Math.floor(f.iw / 64));
  const room = t => x(t[1]) - x(t[0]);
  while (nt > 3 && room(x.ticks(nt).filter(Number.isInteger)) < 50) nt--;
  AV.axis(f.g.append('g').attr('transform', `translate(0,${top})`), d3.axisBottom(x).tickValues(x.ticks(nt).filter(Number.isInteger)).tickFormat(d => d + ' mo').tickSize(-top)).select('.domain').remove();
  const T = AV.tip(el);
  for (const row of rows) {
    const g = f.g.append('g');
    // Two lines, so no label runs past the edge at 375 px.
    // A card-coloured outline keeps the gridlines from running through the words.
    const halo = t => t.style('paint-order', 'stroke').style('stroke', 'var(--color-card)').style('stroke-width', 5).style('stroke-linejoin', 'round');
    g.append('text').attr('class', 'av-lbl').attr('y', row.y + 13).text(row.s).call(halo);
    g.append('text').attr('class', 'av-lbl-m av-num').attr('y', row.y + 13 + lh).text(`${row.m.members} people${row.m.members < 10 ? ' (few cases)' : ''} · median ${row.m.median_months} months`).call(halo);
    const st = sty[row.s];
    AV.hover(g.selectAll('circle').data(row.ps).join('circle').attr('cx', d => x(d.v)).attr('cy', d => row.cy + d.off).attr('r', rad)
      .style('fill', st.stripe ? 'var(--color-card)' : st.color).style('stroke', st.stripe ? st.color : 'var(--color-card)').style('stroke-width', st.stripe ? 1.75 : 1),
      T, d => [row.s, d.v + ' months from filing to approval']);
    g.append('line').attr('x1', x(row.m.median_months)).attr('x2', x(row.m.median_months)).attr('y1', row.cy - row.half - 2).attr('y2', row.cy + row.half + 2)
      .style('stroke', 'var(--color-fg)').attr('stroke-width', 2.5).attr('stroke-linecap', 'round').style('pointer-events', 'none');
  }
});

dash.draw('esc-ecdf', (el) => {
  const r = AV.ready(el, ['esc_days']); if (!r) return;
  const v = s => r[0].filter(d => d.step === s).map(d => +d.days_to_approval);
  AV.cumshare(el, [{name: 'Demand letter', color: AV.C('c2'), dash: '6 4', v: v('Demand letter')}, {name: 'Writ of mandamus', color: AV.C('c1'), v: v('Writ of mandamus')}],
    {ref: 14, refLabel: '2 weeks', xlabel: 'Days from escalating to approval', aria: 'Time to approval among people who reported approval after escalating'});
});

// How long members had waited when they escalated: one chart per step (data-step), on one shared scale.
dash.draw('esc-wait', (el) => {
  const r = AV.ready(el, ['esc_wait']); if (!r) return;
  const step = el.dataset.step, of = d3.sum(r[0].filter(d => d.step === step), d => +d.approvals);
  const rows = r[0].filter(d => d.step === step).map(d => ({label: d.waited, value: +d.approvals, color: step === 'Demand letter' ? AV.C('c2') : AV.C('c1')}));
  AV.hbars(el, rows, {aria: `${step}: how long members had waited since filing`, fmt: v => `${v} (${Math.round(100 * v / of)}%)`, max: d3.max(r[0], d => +d.approvals), tip: d => [d.label, d.value + ' of ' + of + ' people']});
});

dash.draw('esc-used', (el) => {
  const r = AV.ready(el, ['esc_used']); if (!r) return;
  const rows = r[0].map(d => ({label: d.step, value: 100 * d.approvals_mentioning / d.of_approvals, n: +d.approvals_mentioning, of: +d.of_approvals})).sort((a, b) => b.value - a.value);
  AV.hbars(el, rows, {aria: 'Share of August to December spouse approvals that mentioned each escalation step', fmt: v => Math.round(v) + '%', max: 100, tip: d => [d.label, d.n + ' of ' + d.of + ' approvals mentioned it']});
});

// ---------- I-130s across the US ----------
dash.draw('ir-flow', (el) => {
  const r = AV.ready(el, ['i130_ir']); if (!r) return;
  AV.lines(el, r[0], {key: 'quarter', h: 300, xfmt: AV.qShort, yfmt: AV.short, tipFmt: AV.F, tipHead: d => AV.qLong(d.quarter),
    endLabels: true,
    series: [{field: 'received', name: 'Received', color: AV.C('c2'), dash: '6 4'}, {field: 'approved', name: 'Approved', color: AV.C('c1'), width: 2.5}, {field: 'denied', name: 'Denied', color: AV.C('neutral'), dash: '2 3'}],
    aria: 'Immediate-relative I-130 petitions received, approved and denied by USCIS each quarter'});
});

dash.draw('denial', (el) => {
  const r = AV.ready(el, ['denial_rates']); if (!r) return;
  AV.lines(el, r[0], {key: 'quarter', xfmt: AV.qShort, yfmt: d => d + '%', tipFmt: d => d + '%', ymax: 60, tipHead: d => AV.qLong(d.quarter),
    endLabels: true,
    series: [{field: 'immediate_relative_pct', name: 'Immediate relatives', short: 'Immediate', color: AV.C('c1'), width: 2.5}, {field: 'preference_pct', name: 'Family preference', short: 'Preference', color: AV.C('c2'), dash: '6 4'}],
    aria: 'I-130 denial rate each quarter for immediate-relative and family preference petitions'});
});

// data-scale="count" draws petitions waiting; the default is each office's share.
dash.draw('office', (el) => {
  const r = AV.ready(el, ['i130_office']); if (!r) return;
  const count = el.dataset.scale === 'count';
  const moved = ' A line marks April 2026, when USCIS began moving these petitions from service centers to field offices.';
  const {f, x} = AV.stack(el, r[0], {key: 'quarter', pct: !count, xfmt: AV.qShort, tipHead: d => AV.qLong(d.k), tipTotal: true, h: count ? 300 : 260, mt: 30,
    keys: [{field: 'pending_service_centers', name: 'Service centers', color: AV.C('c1')}, {field: 'pending_field_offices', name: 'Field offices', color: AV.C('c2'), stripe: true}],
    aria: (count ? 'Immediate-relative I-130 petitions waiting for a decision at the end of each quarter, at service centers and at field offices.'
      : 'Share of pending immediate-relative I-130 petitions at service centers and at field offices, each quarter.') + moved});
  // The service-center share collapses here because USCIS moved the petitions
  // to field offices, not because it decided them: mark where the move began.
  const MOVE = 'Apr\u2013Jun 2026';
  if (x.domain().includes(MOVE)) {
    const at = x(MOVE) - x.step() * x.paddingInner() / 2, narrow = (el.clientWidth || 600) < 480;
    f.g.append('line').attr('x1', at).attr('x2', at).attr('y1', -18).attr('y2', f.ih).style('stroke', 'var(--cds-text-secondary)').attr('stroke-width', 1).attr('stroke-dasharray', '3 3').style('pointer-events', 'none');
    f.g.append('text').attr('class', 'av-lbl-m').attr('text-anchor', 'end').attr('x', at - 6).attr('y', -10)
      .text(narrow ? 'Moved to field offices' : 'April 2026: USCIS moves petitions to field offices');
  }
});

// ---------- Family visas ----------
dash.draw('london', (el) => {
  const r = AV.ready(el, ['london_monthly', 'london_median']); if (!r) return;
  const {f, y} = AV.stack(el, r[0], {key: 'month', xfmt: k => AV.fMonS(AV.mon(k)), tipHead: d => AV.fMon(AV.mon(d.k)), tipTotal: true, rm: 96,
    keys: [{field: 'ir1', name: 'IR1', color: AV.C('c1')}, {field: 'cr1', name: 'CR1', color: AV.C('c2'), stripe: true}],
    aria: 'IR1 and CR1 visas issued at the US Embassy London each month'});
  const m = r[1];
  f.g.append('line').attr('x1', 0).attr('x2', f.iw).attr('y1', y(m)).attr('y2', y(m)).style('stroke', 'var(--cds-chart-reference)').attr('stroke-width', 1.5).attr('stroke-dasharray', '5 4').style('pointer-events', 'none');
  f.g.append('text').attr('class', 'av-lbl-m').attr('x', f.iw + 6).attr('y', y(m)).attr('dy', '0.35em').text('median ' + m);
});

dash.draw('world', (el) => {
  const r = AV.ready(el, ['worldwide']); if (!r) return;
  const {f, x} = AV.stack(el, r[0], {key: 'month', xfmt: k => AV.fMonS(AV.mon(k)), tipHead: d => AV.fMon(AV.mon(d.k)), tipTotal: true,
    keys: [{field: 'other_countries', name: 'All other nationals', color: AV.C('c1')}, {field: 'pause_countries', name: '75 pause countries', color: AV.C('c2'), stripe: true}],
    aria: 'Family-based immigrant visas issued worldwide each month, nationals of the 75 pause countries and everyone else'});
  const PAUSE_START = '2026-01';
  const ks = x.domain(), i = ks.indexOf(PAUSE_START);
  if (i >= 0) {
    const x0 = x(PAUSE_START) - x.step() * x.paddingInner() / 2;
    f.g.insert('rect', ':first-child').attr('x', x0).attr('width', f.iw - x0).attr('y', 0).attr('height', f.ih).style('fill', 'var(--cds-chart-muted)').style('opacity', 0.3);
  }
});

dash.draw('fy', (el) => {
  const r = AV.ready(el, ['london_fy']); if (!r) return;
  AV.lines(el, r[0], {key: 'fiscal_year', yfmt: AV.F, tipFmt: AV.F, xfmt: k => 'FY' + k.slice(2), tipHead: d => 'Fiscal year ' + d.fiscal_year, endLabels: true,
    series: [{field: 'london_all_immigrant_visas', name: 'London, all visas', short: 'London', color: AV.C('c1'), width: 2.5}, {field: 'uk_born_immediate_relatives_worldwide', name: 'UK-born relatives', short: 'UK-born', color: AV.C('c2'), dash: '6 4'}],
    aria: 'Immigrant visas issued at London and visas for UK-born immediate relatives worldwide, fiscal years 2015 to 2024'});
});

// ---------- Members vs USCIS ----------
// Quarterly medians as step lines: tracker (blue) over a band for its middle
// half, USCIS (orange, wide, underneath). Quarters with fewer than 10 members get a dashed
// median and no band. Each line is named at its right end.
dash.draw('waits', (el) => {
  const r = AV.ready(el, ['tracker_quarters', 'uscis_median']); if (!r) return;
  const SMALL = 10;
  const tq = r[0].map(d => ({...d, a: AV.day(d.quarter_start), med: +d.median_months, lo: +d.p25_months, hi: +d.p75_months, n: +d.members, small: +d.members < SMALL}));
  const uq = r[1].map(d => ({...d, a: AV.day(d.quarter_start), med: +d.median_months}));
  const names = ['Members', 'USCIS'];
  const probe = AV.frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
  const lastT = tq[tq.length - 1], lastU = uq[uq.length - 1];
  const endText = [`${names[0]} ${lastT.med} mo`, `${names[1]} ${lastU.med} mo`];
  const rw = AV.measure(probe.svg, endText, 'av-lbl') + 14;
  const narrow = el.clientWidth < 560;
  const f = AV.frame(el, 300, {t: 10, r: narrow ? 12 : rw, b: narrow ? 62 : 26, l: AV.measure(probe.svg, ['30 mo']) + 10},
    `Median months from filing to decision by quarter, for London member approvals and nationwide USCIS immediate-relative completions. Latest tracker median ${lastT.med} months; latest USCIS median ${lastU.med} months.`);
  const start = d3.min([...tq, ...uq], d => d.a);
  const stop = d3.utcMonth.offset(d3.max([...tq, ...uq], d => d.a), 3);
  const x = d3.scaleUtc([start, stop], [0, f.iw]);
  const y = d3.scaleLinear([0, d3.max([...tq.filter(d => !d.small).map(d => d.hi), ...tq.map(d => d.med), ...uq.map(d => d.med)]) * 1.08], [f.ih, 0]).nice();
  AV.ygrid(f.g, y, f.iw, d => d + ' mo', 5);
  AV.axis(f.g.append('g').attr('transform', `translate(0,${f.ih})`), d3.axisBottom(x).tickValues(AV.quarterTicks(f.svg, x)).tickFormat(AV.fMonS).tickSize(4));
  const T = AV.tip(el), q1 = d => d3.utcMonth.offset(d.a, 3);
  // Middle-half band, quarter by quarter.
  f.g.selectAll('rect.band').data(tq.filter(d => !d.small)).join('rect').attr('x', d => x(d.a)).attr('width', d => x(q1(d)) - x(d.a))
    .attr('y', d => y(d.hi)).attr('height', d => Math.max(1, y(d.lo) - y(d.hi))).style('fill', 'var(--av-1)').style('opacity', 0.18);
  // w: stroke width; dash(d): dash pattern for one quarter.
  const seg = (rows, color, cls, w, dash) => f.g.selectAll('line.' + cls).data(rows).join('line').attr('class', cls).attr('x1', d => x(d.a)).attr('x2', d => x(q1(d)))
    .attr('y1', d => y(d.med)).attr('y2', d => y(d.med)).style('stroke', color).attr('stroke-width', w).attr('stroke-dasharray', dash);
  // Vertical joins between quarters so each series reads as one step line.
  const join = (rows, color, cls) => f.g.selectAll('line.' + cls).data(rows.slice(1).filter((d, i) => +d.a === +q1(rows[i]))).join('line').attr('class', cls)
    .attr('x1', d => x(d.a)).attr('x2', d => x(d.a)).attr('y1', (d, i) => y(rows[rows.indexOf(d) - 1].med)).attr('y2', d => y(d.med))
    .style('stroke', color).attr('stroke-width', 1.5).attr('stroke-dasharray', d => d.small ? '4 3' : null);
  // When USCIS moved petitions to field offices: the point the two lines part.
  const move = x(AV.day('2026-04-01'));
  f.g.append('line').attr('x1', move).attr('x2', move).attr('y1', 0).attr('y2', f.ih).style('stroke', 'var(--cds-text-secondary)').attr('stroke-width', 1);
  [(narrow ? '' : 'April 2026: ') + 'USCIS moves petitions', 'to field offices'].forEach((t, i) => f.g.append('text').attr('class', 'av-lbl-m').attr('text-anchor', 'end').attr('x', move - 8).attr('y', 12 + i * 16).text(t));
  // USCIS sits underneath as a wide solid line; the tracker line on top has
  // a thin outline in the card colour, so the wide one still shows where they match.
  // A dashed line only ever means fewer than 10 members.
  join(uq, 'var(--av-2)', 'uj');
  const uSeg = seg(uq, 'var(--av-2)', 'u', 7, null);
  seg(tq, 'var(--color-card)', 'tc', 5, null);
  join(tq, 'var(--av-1)', 'tj');
  const tSeg = seg(tq, 'var(--av-1)', 't', 3, d => d.small ? '4 3' : null);
  AV.hover(uSeg, T, d => ['USCIS ' + d.fiscal_quarter, 'Median ' + d.med + ' months, immediate-relative approvals and denials']);
  AV.hover(tSeg, T, d => ['Tracker, ' + AV.fMon(d.a) + ' quarter', 'Median ' + d.med + ' months', d.n + ' members' + (d.small ? ', too few for a middle half' : ', middle half ' + d.lo + ' to ' + d.hi + ' months')]);
  // Name each line at its right end; nudge apart if they would touch. On
  // narrow screens the names go under the axis instead.
  const ends = [{t: endText[0], y: y(lastT.med), x: x(q1(lastT))}, {t: endText[1], y: y(lastU.med), x: x(q1(lastU))}];
  if (narrow) ends.forEach((e, i) => f.g.append('text').attr('class', 'av-lbl').style('fill', 'var(--color-fg)').style('font-weight', 600).attr('x', 0).attr('y', f.ih + 38 + i * 16).text(e.t));
  else {
    ends.sort((a, b) => a.y - b.y);
    if (ends[1].y - ends[0].y < 16) ends[1].y = ends[0].y + 16;
    for (const e of ends) f.g.append('text').attr('class', 'av-lbl').style('fill', 'var(--color-fg)').style('font-weight', 600).attr('x', Math.max(e.x, f.iw) + 8).attr('y', e.y).attr('dy', '0.35em').text(e.t);
  }
});

// Two panels on one time axis: London's spouse visas as a soft orange area
// (top) and members' approvals as a blue line (below), each on its own
// scale so the tracker counts don't flatten against London's.
dash.draw('coverage', (el) => {
  const r = AV.ready(el, ['coverage']); if (!r) return;
  const rows = r[0].map(d => ({...d, t: AV.mon(d.month)}));
  const probe = AV.frame(el, 10, {t: 0, r: 0, b: 0, l: 0}, '');
  const f = AV.frame(el, 300, {t: 18, r: 12, b: 26, l: AV.measure(probe.svg, ['200']) + 10}, 'Spouse visas issued at London each month, and visa approvals members reported to the tracker each month, on separate scales');
  const gapH = 34, topH = (f.ih - gapH) * 0.58, botH = f.ih - gapH - topH, by = topH + gapH;
  const x = d3.scaleUtc(d3.extent(rows, d => d.t), [0, f.iw]);
  const yt = d3.scaleLinear([0, d3.max(rows, d => d.issued || 0)], [topH, 0]).nice();
  const yb = d3.scaleLinear([0, d3.max(rows, d => d.tracker || 0)], [by + botH, by]).nice();
  const grid = (sc, n) => { const a = AV.axis(f.g.append('g'), d3.axisLeft(sc).ticks(n).tickSize(-f.iw)); a.select('.domain').remove(); a.selectAll('.tick text').attr('x', -6); };
  grid(yt, 4); grid(yb, 3);
  AV.axis(f.g.append('g').attr('transform', `translate(0,${f.ih})`), d3.axisBottom(x).tickValues(AV.quarterTicks(f.svg, x)).tickFormat(AV.fMonS).tickSize(4));
  f.g.append('text').attr('class', 'av-lbl').style('fill', 'var(--color-fg)').style('font-weight', 600).attr('x', 0).attr('y', -6).text('Spouse visas issued at London');
  f.g.append('text').attr('class', 'av-lbl').style('fill', 'var(--color-fg)').style('font-weight', 600).attr('x', 0).attr('y', by - 8).text('Visa approvals reported by members');
  const issued = rows.filter(d => d.issued != null), tracked = rows.filter(d => d.tracker != null);
  const lastIssued = issued[issued.length - 1];
  if (lastIssued && lastIssued.t < x.domain()[1]) {
    const x0 = x(lastIssued.t);
    f.g.append('rect').attr('x', x0).attr('width', f.iw - x0).attr('y', 0).attr('height', topH).style('fill', 'var(--color-tint)');
    const t = f.g.append('text').attr('class', 'av-lbl-m').attr('x', x0 + 6).attr('y', 16).text('Not yet published');
    if (t.node().getComputedTextLength() > f.iw - x0 - 8) t.remove();
  }
  f.g.append('path').datum(issued).attr('d', d3.area().x(d => x(d.t)).y0(topH).y1(d => yt(d.issued))).style('fill', 'var(--av-2)').style('opacity', 0.18);
  f.g.append('path').datum(issued).attr('d', d3.line().x(d => x(d.t)).y(d => yt(d.issued))).style('fill', 'none').style('stroke', 'var(--av-2)').attr('stroke-width', 1.5);
  f.g.append('path').datum(tracked).attr('d', d3.line().x(d => x(d.t)).y(d => yb(d.tracker))).style('fill', 'none').style('stroke', 'var(--av-1)').attr('stroke-width', 2.5);
  f.g.selectAll('circle.tr').data(tracked).join('circle').attr('cx', d => x(d.t)).attr('cy', d => yb(d.tracker)).attr('r', 2.5).style('fill', 'var(--av-1)');
  const T = AV.tip(el), w = f.iw / Math.max(1, rows.length - 1);
  AV.hover(f.g.append('g').selectAll('rect').data(rows).join('rect').attr('x', d => x(d.t) - w / 2).attr('width', w).attr('y', 0).attr('height', f.ih).attr('fill', 'transparent'), T,
    d => [AV.fMon(d.t), 'Issued at London: ' + (d.issued == null ? 'not published yet' : AV.F(d.issued)), 'Member-reported visa approvals: ' + (d.tracker == null ? 'before tracker records' : d.tracker)]);
});

// Percent labels: one decimal under 10%, whole numbers above.
const pct = v => (+v === 0 ? '0' : v < 10 ? (+v).toFixed(1) : String(Math.round(v))) + '%';
// State shares keep one decimal throughout: they sit close together.
const pct1 = v => (+v === 0 ? '0' : (+v).toFixed(1)) + '%';
// DHS route shares print as published.
const pctAsIs = v => v + '%';

dash.draw('cats', (el) => {
  const r = AV.ready(el, ['category_shares']); if (!r) return;
  AV.dumbbell(el, r[0].map(d => ({label: d.who_the_visa_is_for, a: +d.members_pct, b: +d.all_london_pct})), {fmt: pct, names: ['of members', 'of all London'],
    aria: 'Share of members and of all London family visas by who the visa is for', tip: d => [d.label, 'Members: ' + d.a + '%', 'All London: ' + d.b + '%']});
});

// ---------- UK-born ----------
dash.draw('uk-years', (el) => {
  const r = AV.ready(el, ['uk_yearly']); if (!r) return;
  AV.lines(el, r[0], {key: 'fiscal_year', yfmt: AV.F, tipFmt: AV.F, xfmt: k => 'FY' + k.slice(2), tipHead: d => 'Fiscal year ' + d.fiscal_year, endLabels: true,
    series: [{field: 'uk_born_green_cards', name: 'New green cards', short: 'Green cards', color: AV.C('c1'), width: 2.5}, {field: 'uk_born_new_citizens', name: 'New citizens', short: 'Citizens', color: AV.C('c2'), dash: '6 4'}],
    aria: 'UK-born new green card holders and new US citizens, fiscal years 2015 to 2024'});
});

dash.draw('uk-cats', (el) => {
  const r = AV.ready(el, ['uk_categories']); if (!r) return;
  AV.dumbbell(el, r[0].map(d => ({label: d.category, a: +d.share_uk_born_pct, b: +d.share_everyone_pct, n: d.uk_born})), {fmt: pctAsIs, 
    aria: 'How new green card holders qualified, as a percentage of each group: UK-born and all countries, fiscal year 2024', tip: d => [d.label, 'UK-born: ' + d.a + '% (' + AV.F(+d.n) + ')', 'All countries: ' + d.b + '%']});
});

// UK-born immediate relatives by route: numbers of people, not shares.
dash.draw('uk-route', (el) => {
  const r = AV.ready(el, ['uk_route']); if (!r) return;
  AV.stack(el, r[0], {key: 'fiscal_year', counts: true, tipTotal: true, h: 264, xfmt: k => 'FY' + k.slice(2), tipHead: d => 'Fiscal year ' + d.k,
    keys: [{field: 'uk_born_visa', name: 'Came on an immigrant visa', color: AV.C('c1')}, {field: 'uk_born_adjusted', name: 'Already in the US', color: AV.C('c2'), stripe: true}],
    aria: 'UK-born spouses, parents and children of US citizens who got a green card each fiscal year, 2015 to 2024: how many came on an immigrant visa and how many were already in the US'});
});

dash.draw('route-rel', (el) => {
  const r = AV.ready(el, ['route_by_relationship']); if (!r) return;
  AV.split(el, r[0].map(d => ({label: d.relationship, a: +d.visa, b: +d.adjusted})), {colors: [AV.C('c1'), AV.C('c2')],
    aria: 'New family green cards from all countries by relationship, fiscal year 2025: share that came on an immigrant visa and share already in the US. ' + r[0].map(d => d.relationship + ', ' + Math.round(100 * d.visa / (+d.visa + +d.adjusted)) + '% immigrant visa').join('. ') + '.',
    tip: d => [d.label, 'Immigrant visa: ' + AV.F(d.a), 'Already in the US: ' + AV.F(d.b)]});
});

dash.draw('states', (el) => {
  const r = AV.ready(el, ['state_shares']); if (!r) return;
  // Rank by the official share, largest first; ties by member share, then name.
  const rows = r[0].map(d => ({label: d.state, a: d.members_pct == null ? null : +d.members_pct, b: +d.uk_born_pct, m: d.members, u: d.uk_born_green_cards}))
    .sort((p, q) => q.b - p.b || q.u - p.u || q.a - p.a || p.label.localeCompare(q.label));
  AV.dumbbell(el, rows, {fmt: pct1,
    aria: 'Share of tracker members and of UK-born new green card holders by state', tip: d => [d.label, d.a == null ? 'Members: fewer than 5' : 'Members: ' + d.a + '% (' + d.m + ')', 'UK-born green cards: ' + d.b + '% (' + AV.F(d.u) + ')']});
});
// ---------- Load and draw ----------
(function () {
  const { state, draws, listeners } = window.dashInternal;
  const widths = new WeakMap();

  // The first and last axis labels are centered on their ticks, so half of one
  // can sit past the edge of the drawing. Move it back inside. Set x, since a
  // page can switch transforms off for readers who ask for less motion.
  function keepInside(el) {
    el.querySelectorAll(':scope > svg').forEach(svg => {
      const s = svg.getBoundingClientRect();
      svg.querySelectorAll('.av-tick').forEach(t => {
        const r = t.getBoundingClientRect();
        const by = r.left < s.left ? s.left - r.left : r.right > s.right ? s.right - r.right : 0;
        if (r.width && by) t.setAttribute('x', (+t.getAttribute('x') || 0) + by);
      });
    });
  }
  function drawOne(el) {
    const fn = draws.get(el.dataset.draw);
    if (!fn) return;
    try {
      fn(el);
      keepInside(el);
      // data-aria: a page's own description of the chart, in the words of
      // its prose, in place of the renderer's generic one.
      const svg = el.dataset.aria && el.querySelector(':scope > svg');
      if (svg) svg.setAttribute('aria-label', el.dataset.aria);
    } catch (e) {
      console.error('av-charts: ' + el.dataset.draw, e);
      el.replaceChildren();
      const p = document.createElement('p'); p.className = 'av-err'; p.textContent = 'This chart couldn’t be drawn.'; el.appendChild(p);
    }
    // With a viewBox the print styles can shrink a drawing that is wider than the
    // paper instead of cutting off its right side.
    el.querySelectorAll(':scope > svg:not([viewBox])').forEach(svg => svg.setAttribute('viewBox', `0 0 ${svg.getAttribute('width')} ${svg.getAttribute('height')}`));
    widths.set(el, el.clientWidth);
  }
  function drawAll() {
    listeners.forEach(fn => fn());
    document.querySelectorAll('[data-draw]').forEach(drawOne);
  }
  function sources() {
    const ids = new Set();
    document.querySelectorAll('[data-source]').forEach(el => el.dataset.source.split(/\s+/).forEach(id => id && ids.add(id)));
    ['ir_latest'].forEach(id => ids.add(id));
    return ids;
  }
  // body: {data, errors} from /api/dashboard or the page's snapshot.
  function apply(body) {
    const data = body.data || {}, errors = body.errors || {};
    AV.dataAsOf = body.as_of || String(body.generated_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    for (const id of sources()) {
      if (id in errors) state[id] = { status: 'error', error: errors[id] };
      else if (id in data) state[id] = { status: 'ok', data: data[id] };
      else state[id] = { status: 'missing' };
    }
  }
  function fail(err) {
    for (const id of sources()) state[id] = { status: 'error', error: String(err) };
    drawAll();
  }

  function start() {
    const snap = document.getElementById('av-snapshot');
    if (snap) {
      let body;
      try { body = JSON.parse(snap.textContent); } catch (e) { console.error('av-charts: snapshot', e); fail(e); return; }
      apply(body);
      // "4 December 2026" wherever the page shows the snapshot date.
      const asOf = body.as_of ? new Date(body.as_of + 'T00:00:00Z') : null;
      document.querySelectorAll('[data-av-asof]').forEach(el => {
        if (!asOf) return;
        el.setAttribute('datetime', body.as_of);
        el.textContent = asOf.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      });
      drawAll();
    } else {
      fetch('/api/dashboard', { headers: { Accept: 'application/json' } })
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(body => {
          apply(body);
          const generated = new Date(body.generated_at || '');
          document.querySelectorAll('[data-dashboard-date]').forEach(stamp => {
            if (Number.isNaN(+generated)) { stamp.textContent = 'Unavailable'; return; }
            stamp.setAttribute('datetime', body.generated_at);
            stamp.textContent = generated.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK time';
          });
          drawAll();
        })
        .catch(err => {
          document.querySelectorAll('[data-dashboard-date]').forEach(stamp => { stamp.textContent = 'Unavailable'; });
          console.error('av-charts: /api/dashboard', err);
          fail(err);
        });
    }

    let t;
    const refit = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        document.querySelectorAll('[data-draw]').forEach(el => {
          if (el.querySelector('svg') && widths.get(el) !== el.clientWidth) drawOne(el);
        });
      }, 150);
    };
    window.addEventListener('resize', refit);

    // Redraw wide charts a little wider than a sheet of paper, the narrowest that keeps
    // two-part charts side by side. The print styles shrink the rest. Then put the
    // screen version back.
    const PAPER = 768, printed = new Set();
    window.addEventListener('beforeprint', () => {
      document.querySelectorAll('[data-draw]').forEach(el => {
        if (el.clientWidth <= PAPER || !el.querySelector(':scope > svg')) return;
        printed.add(el);
        // The reduced-motion styles give everything a tiny transition, which would
        // leave the old width in place while the chart is measured.
        el.style.transition = 'none';
        el.style.width = PAPER + 'px';
        drawOne(el);
      });
    });
    window.addEventListener('afterprint', () => {
      printed.forEach(el => { el.style.removeProperty('width'); drawOne(el); el.style.removeProperty('transition'); });
      printed.clear();
      refit(); // the page can still be settling back to its screen width
    });

    // Axis labels are spaced by measured text width. A chart drawn before the
    // web font loaded measured the narrower fallback font, so redraw once it is in.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => document.querySelectorAll('[data-draw]').forEach(el => { if (el.querySelector('svg')) drawOne(el); }));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

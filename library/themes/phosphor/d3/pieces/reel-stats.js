import {card, grow, flick, fmt, mono, cut, monoW, monoFit, box, frame, stroke, picture, loadImages, brackets, chip, decode, smooth, span} from './_card.js';

// A feed log: one monitor line per reel (up to 5, sorted by the final figure, best on top): a 9:16 monitor feed, the
// file name, its views over time as a stepped signal trace (one scale for all rows) and the final figure counting up.
// A scan bar steps down the rows as they load; at `flagAt` the best reel is targeted: brackets lock round its row,
// trace and figure turn lime and a [ word ] chip lands. The piece draws whatever it is given: whoever supplies the
// figures says where they come from (set `unit` and `note` to match). The default data is a shape, not a measurement.
// Props: title, unit, items [{label, values: [v at step 0, v at step 1, ...]}], images (server paths, by item),
// columns [reel, chart, figure] (column heads), decimals, prefix, suffix, flag, flagAt, drawFor (seconds a trace
// takes to draw), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'Which reels *worked*', unit: 'tail -n5 analytics.log', note: 'Illustrative · not real data', index: '15', field: 'paper', clear: false, flag: 'Worked', flagAt: 1.3, drawFor: .55, decimals: 0, prefix: '', suffix: 'K',
  columns: ['feed', 'signal', 'views'], images: [],
  items: [{label: 'reel_01', values: [20, 34, 41, 46]}, {label: 'reel_02', values: [12, 30, 88, 164]}, {label: 'reel_03', values: [30, 44, 52, 61]}, {label: 'reel_04', values: [18, 22, 27, 30]}, {label: 'reel_05', values: [40, 55, 66, 72]}]};

const TINT = ['plaid', 'shade', 'skin', 'hair', 'wine'];

export async function mount(el, props = defaults) {
  const last = d => d.values[d.values.length - 1] ?? 0;
  const items = (props.items ?? []).slice(0, 5).map((d, i) => ({label: String(d.label ?? '').toLowerCase().replace(/\s+/g, '_'), values: (d.values ?? []).length > 1 ? d.values : [0, ...(d.values ?? [0])], image: props.images?.[i] ?? null, i})).sort((a, b) => last(b) - last(a) || a.i - b.i);
  const n = Math.max(1, items.length), max = Math.max(1, ...items.flatMap(d => d.values)), cols = props.columns ?? defaults.columns;
  const shots = await loadImages(items.map(d => d.image), 200, 356);
  const pg = card(el, props), {ink, body: g, st} = pg;
  const headY = pg.y0 + 30, top = pg.y0 + 48, pitch = Math.min(124, (pg.y1 - top - 8) / n), th = pitch - 20, tw = th * 9 / 16;
  const figSize = 44, figW = Math.max(monoW(fmt(max, props), figSize, 700), monoW(cols[2] ?? '', 28)) + 6, nx = pg.x0 + tw + 34, nameW = 220;
  const cx0 = nx + nameW + 20, cx1 = pg.x1 - figW - 40, ch = Math.min(68, pitch - 40);
  const heads = [mono(g, pg.x0 + 14, headY, String(cols[0] ?? '').toLowerCase(), {size: 28, color: ink.mute}), mono(g, cx0, headY, String(cols[1] ?? '').toLowerCase(), {size: 28, color: ink.mute}), mono(g, pg.x1 - 14, headY, String(cols[2] ?? '').toLowerCase(), {size: 28, anchor: 'end', color: ink.mute})];
  stroke(g, `M${pg.x0} ${top}H${pg.x1}`, ink.line, 2);
  const scan = box(g, pg.x0, top, pg.w, pitch - 4, ink.accent, 0);
  const rows = items.map((d, r) => {
    const cy = top + (r + .5) * pitch + 2, row = g.append('g'), lead = r === 0 && n > 1, K = d.values.length, px = k => cx0 + (cx1 - cx0) * k / (K - 1), py = v => cy + ch / 2 - ch * v / max;
    picture(st, row, {x: pg.x0 + 14, y: cy - th / 2, w: tw, h: th, image: shots[r] ?? null, tint: TINT[d.i % TINT.length], border: false, seed: d.i + 4}); frame(row, pg.x0 + 14, cy - th / 2, tw, th, ink.line, 2);
    const ns = monoFit(d.label, nameW, 32), label = cut(d.label, nameW, ns), name = mono(row, nx, cy + 10, '', {size: ns, color: ink.fg});
    stroke(row, `M${cx0} ${cy + ch / 2}H${cx1}`, ink.line, 1.5).attr('stroke-dasharray', '3 8');
    const cid = st.uid('sig'), clip = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', cx0 - 8).attr('y', cy - ch / 2 - 14).attr('height', ch + 28).attr('width', 0), plot = row.append('g').attr('clip-path', `url(#${cid})`);
    let path = `M${cx0} ${py(d.values[0])}`; for (let k = 1; k < K; k++) path += `H${(px(k - 1) + px(k)) / 2}V${py(d.values[k])}`; path += `H${cx1}`;
    const area = plot.append('path').attr('d', `${path}V${cy + ch / 2}H${cx0}Z`).attr('fill', ink.faint).attr('opacity', .8), trace = stroke(plot, path, ink.fg, 4);
    const head = box(row, 0, py(last(d)) - 7, 14, 14, ink.fg);
    const value = mono(row, pg.x1 - 14, cy + 15, '', {size: figSize, weight: 700, anchor: 'end', color: ink.fg});
    if (r < n - 1) stroke(row, `M${pg.x0} ${cy + pitch / 2}H${pg.x1}`, ink.faint, 1.5);
    return {d, row, name, label, clip, area, trace, head, value, lead, cy};
  });
  const L = rows[0], lock = L?.lead ? brackets(g, pg.x0, L.cy - pitch / 2 + 6, pg.w, pitch - 8, {gap: 6, len: 30}) : null;
  const cp = L?.lead && props.flag ? chip(st, g, nx + (monoW(`[ ${props.flag.toUpperCase()} ]`, 24, 700) + 24) / 2, L.cy + 26, props.flag, {size: 24, filled: true}) : null;
  const drawFor = props.drawFor ?? .55, flagAt = props.flagAt ?? 1.3;
  return {seek(t) {
    pg.seek(t); heads.forEach((h, i) => h.attr('opacity', flick(t, pg.T + i * .04)));
    const f = t >= flagAt ? flick(t, flagAt) : 0, loading = Math.min(n - 1, Math.max(0, Math.floor((t - pg.T) / .12))), idle = t > flagAt + .4;
    scan.attr('opacity', t > pg.T && t < pg.T + n * .12 + .1 ? .16 : idle ? .07 : 0).attr('y', top + 2 + (idle ? Math.floor((t - flagAt) * 2.5) % n : loading) * pitch);
    rows.forEach((r, i) => {
      const at = pg.T + i * .12, q = smooth(span(t, at + .08, drawFor)), hot = r.lead && f > .5;
      r.row.attr('opacity', flick(t, at)); r.name.text(decode(r.label, span(t, at, .35), t, i + 1)).attr('y', r.cy + (hot && cp ? -9 : 10)).attr('fill', hot ? ink.accent : ink.fg).style('font-weight', hot ? 700 : 500);
      r.clip.attr('width', (cx1 - cx0 + 20) * q); r.head.attr('x', cx0 + (cx1 - cx0) * q - 7).attr('opacity', q >= .98 ? 1 : 0).attr('fill', hot ? ink.accent : ink.fg);
      r.trace.attr('stroke', hot ? ink.accent : ink.fg); r.area.attr('fill', hot ? ink.accent : ink.faint).attr('opacity', hot ? .2 : .8);
      r.value.text(fmt(r.d.values[r.d.values.length - 1] * q, props)).attr('fill', hot ? ink.accent : ink.fg);
    });
    if (lock) { const q = grow(t, flagAt, .35), d = (1 - q) * 30; lock.set(pg.x0 - d, L.cy - pitch / 2 + 6 - d, pg.w + 2 * d, pitch - 8 + 2 * d); lock.g.attr('opacity', f); }
    cp?.set(span(t, flagAt + .08, .3));
  }};
}

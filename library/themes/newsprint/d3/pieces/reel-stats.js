import {card, fade, enter, fmt, num, say, rect, dot, slab, picture, loadImages, chip, smooth, span, mix, clamp, sway, C} from './_card.js';

// Which reels worked, on the phone: a dark analytics screen with one row per reel (up to 5, sorted by the final
// figure, best on top): its picture (a 9:16 thumbnail; a halftone when there is no image), its title, a dot meter of
// its views over time that fills left to right (all rows on one scale, so the rows compare) and the final figure
// counting up. Rows spring in one after another; at `flagAt` the best reel's row turns signal red and a white
// badge with the word `flag` pops onto it.
// The piece draws whatever it is given: whoever supplies the figures is responsible for where they come from (set
// `unit` and `note` to match). The default data is a shape, not a measurement, and says so.
// Props: title, unit, items [{label, values: [v at step 0, v at step 1, ...]}], images (server paths, by item),
// columns [reel, chart, figure] (column heads), decimals, prefix, suffix, flag, flagAt, drawFor (seconds a meter
// takes to fill), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'Which reels *worked*', unit: 'Illustrative · views, thousands', note: 'Illustrative · not real data', index: '15', field: 'paper', clear: false, flag: 'Worked', flagAt: 1.3, drawFor: .55, decimals: 0, prefix: '', suffix: 'K',
  columns: ['Reel', 'Over time', 'Views'], images: [],
  items: [{label: 'Reel one', values: [20, 34, 41, 46]}, {label: 'Reel two', values: [12, 30, 88, 164]}, {label: 'Reel three', values: [30, 44, 52, 61]}, {label: 'Reel four', values: [18, 22, 27, 30]}, {label: 'Reel five', values: [40, 55, 66, 72]}]};

const TINT = ['plaid', 'shade', 'skin', 'hair', 'wine'];

export async function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3, n0 = Math.min(5, (props.items ?? []).length);
  const last = d => d.values[d.values.length - 1] ?? 0;
  const items = (props.items ?? []).slice(0, 5).map((d, i) => ({label: d.label ?? '', values: (d.values ?? []).length > 1 ? d.values : [0, ...(d.values ?? [0])], image: props.images?.[i] ?? null, i})).sort((a, b) => last(b) - last(a) || a.i - b.i);
  const n = Math.max(1, n0), max = d3.max(items, d => d3.max(d.values)) || 1, cols = props.columns ?? defaults.columns;
  const Y = pg.y0 - 6, H = pg.y1 - Y + 8, app = g.append('g'); slab(st, app, pg.x0, Y, pg.w, H, {fill: C.night, r: 40});
  const top = Y + 62, pitch = Math.min(128, (Y + H - 14 - top) / n), th = pitch - 22, tw = Math.max(46, th * .62);
  const shots = await loadImages(items.map(d => d.image), Math.round(tw * 3), Math.round(th * 3));
  const nx = pg.x0 + 34 + tw + 24, nameW = 250, mx = nx + nameW + 22, mw = 220, K = Math.max(...items.map(d => d.values.length)), bins = Math.min(12, Math.max(8, K * 2)), step = mw / bins;
  const heads = [say(app, pg.x0 + 34, Y + 42, cols[0], 240, {size: 24, weight: 700, color: C.rule}), say(app, mx, Y + 42, cols[1], mw, {size: 24, weight: 700, color: C.rule}), say(app, pg.x1 - 36, Y + 42, cols[2], 170, {size: 24, weight: 700, color: C.rule, anchor: 'end'})];
  const rad = Math.min(7, step * .36), dh = rad * 2 + 3;
  const rows = items.map((d, r) => {
    const y = top + r * pitch, cy = y + pitch / 2, row = g.append('g'), lead = r === 0 && n0 > 1;
    const bg = rect(row, pg.x0 + 16, y + 5, pg.w - 32, pitch - 10, C.night2, 22);
    picture(st, row, {x: pg.x0 + 34, y: cy - th / 2, w: tw, h: th, image: shots[r] ?? null, tint: TINT[d.i % TINT.length], border: false, radius: 12});
    say(row, nx, cy + 13, d.label, nameW, {size: 36, color: C.card});
    const at = u => { const p = u * (d.values.length - 1), a = Math.floor(p), b = Math.min(d.values.length - 1, a + 1); return mix(d.values[a], d.values[b], p - a); };
    const rowsD = Math.max(3, Math.floor((pitch - 32) / dh)), meter = [];
    for (let i = 0; i < bins; i++) { const lit = Math.max(1, Math.round(at(i / (bins - 1)) / max * rowsD)); meter.push(Array.from({length: rowsD}, (_, j) => ({c: dot(row, mx + (i + .5) * step, cy + rowsD * dh / 2 - (j + .5) * dh, rad, C.card).attr('opacity', .12), on: j < lit, head: j === lit - 1}))); }
    const value = num(row, pg.x1 - 36, cy + 17, '', {size: 48, anchor: 'end', color: C.card});
    const flag = lead && props.flag ? chip(row, pg.x0 + 24, y + 12, String(props.flag).toUpperCase(), {anchor: 'start', size: 24, fill: C.card, color: C.crimson}) : null;
    return {d, row, bg, meter, value, flag, lead, cy};
  });
  const drawFor = props.drawFor ?? .55, flagAt = props.flagAt ?? 1.3;
  return {seek(t) {
    pg.seek(t); enter(app, t, pg.T - .12, 500, Y + H / 2, {tilt: 3, dy: 130, from: .85}); heads.forEach(h => h.attr('opacity', fade(t, pg.T)));
    const f = fade(t, flagAt, .14), bump = Math.sin(clamp(span(t, flagAt, .35)) * Math.PI);
    rows.forEach((r, i) => {
      const at = .16 + i * .09, q = smooth(span(t, at + .1, drawFor)), hot = r.lead && f > .5;
      enter(r.row, t, at, 500, r.cy, {tilt: 3, dx: 300, dy: 0, from: .85, rest: r.lead ? -bump * 1.4 : 0, seed: i});
      if (r.lead) r.bg.attr('fill', hot ? ink.hot : C.night2);
      r.meter.forEach((col, b) => { const on = clamp(q * r.meter.length - b), wave = Math.max(0, Math.sin(t * 6 - b * .7 - i)) ** 8; col.forEach(d => d.c.attr('opacity', d.on && on > 0 ? Math.max(.12, on) : .12).attr('fill', d.on && d.head && !hot ? C.crimson : C.card).attr('r', rad * (d.head && on >= 1 ? 1 + wave * .45 : 1))); });
      r.value.text(fmt(r.d.values[r.d.values.length - 1] * q, props));
      if (r.flag) enter(r.flag.g, t, flagAt + .04, r.flag.cx, r.flag.cy, {tilt: 25, dy: -40, from: .2, rest: -5 + sway(t, 1, 3) * 1.5});
    });
  }};
}

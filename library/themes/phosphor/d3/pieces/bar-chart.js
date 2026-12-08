import {card, grow, fade, flick, fmt, decimalsOf, mono, cut, monoFit, meter, reticle, box, stroke, span, C} from './_card.js';

// VU meters: one tall column of LED cells per item lights up cell by cell, a peak-hold marker riding above it; the
// channel that matters burns lime and a reticle locks on it, the others read in grey. Values over, names under.
// Props: title, unit, items [{label, value}], highlight (index; the largest by default), decimals, prefix, suffix,
// note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'Reach by *format*', unit: 'scan reach --by format', note: 'Illustrative data · thousand views', index: '01', field: 'paper', clear: false, highlight: null, prefix: '', suffix: 'K',
  items: [{label: 'Photo', value: 18}, {label: 'Carousel', value: 34}, {label: 'Story', value: 26}, {label: 'Reel', value: 72}, {label: 'Live', value: 41}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g} = pg, items = props.items, p = {...props, decimals: decimalsOf(items.map(d => d.value), props)};
  const n = items.length, max = Math.max(...items.map(d => d.value), 1), hi = props.highlight ?? items.findIndex(d => d.value === Math.max(...items.map(e => e.value)));
  const base = pg.y1 - 66, top = pg.y0 + 118, H = base - top, cells = 18, ax = pg.x0 + 62, col = (pg.x1 - ax) / n, bw = Math.min(112, col * .64);
  for (let i = 0; i <= 4; i++) { const y = base - H * i / 4; stroke(g, `M${ax - 12} ${y}H${pg.x1}`, ink.faint, 1.5).attr('stroke-dasharray', '3 9'); mono(g, ax - 22, y + 9, String(Math.round(max * i / 4)), {size: 24, anchor: 'end', color: ink.mute}); }
  const cols = items.map((d, i) => {
    const hot = i === hi, cx = ax + col * (i + .5), x = cx - bw / 2, m = meter(g, x, top, bw, H, cells, {vertical: true, gap: 6, color: hot ? ink.accent : ink.sub});
    const peak = box(g, x - 4, base, bw + 8, 5, hot ? ink.fg : ink.sub, 0), vs = monoFit(fmt(max, p), col - 10, hot ? 52 : 38, 24, 700);
    const value = mono(g, cx, 0, '', {size: vs, weight: hot ? 700 : 500, anchor: 'middle', color: hot ? ink.accent : ink.fg});
    const name = mono(g, cx, base + 46, cut(d.label.toLowerCase(), col - 12, 26), {size: 26, anchor: 'middle', color: hot ? ink.accent : ink.sub});
    return {d, hot, m, peak, value, name, x, v: d.value / max};
  });
  stroke(g, `M${ax - 12} ${base + 12}H${pg.x1}`, ink.line, 2);
  const lock = cols[hi] ? reticle(g, cols[hi].x - 12, base - H * cols[hi].v - 84, bw + 24, H * cols[hi].v + 150) : null;
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .08));
    cols.forEach((c, i) => {
      const at = pg.T + i * .06, q = grow(t, at, .6), idle = t > at + .6 && !c.hot ? Math.max(0, Math.sin(t * 5 + i * 2.1)) * .045 : 0;
      c.m.set(Math.max(0, c.v * q - idle), {moving: q < .98}); const py = base - H * c.v * grow(t, at, .42) - 12;
      c.peak.attr('y', py).attr('opacity', fade(t, at, .1));
      c.value.attr('y', py - 16).text(fmt(c.d.value * q, p)).attr('opacity', flick(t, at));
      c.name.attr('opacity', flick(t, at + .1));
    });
    lock?.set(span(t, pg.T + .75, .35));
  }};
}

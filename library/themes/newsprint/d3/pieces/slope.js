import {card, fade, grow, sway, enter, fmt, decimalsOf, fig, num, say, rect, dot, slab, path, chip, span, mix, POP, measure, C, F} from './_card.js';

// Before and after as sliders: one app card per item with a long track; a hollow ghost marks the old value, then the
// knob springs along to the new one leaving a trail, its figure counting as it travels, and a change badge pops on
// the card. The item that matters slides in signal red, the rest in ink.
// Props: title, unit, from, to (the two state names, shown as chips), items [{label, a, b}], highlight (index; the
// biggest rise by default), decimals, prefix, suffix, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'What *changed* after the edit', unit: 'Illustrative · percent watched to the end', note: 'Illustrative data', index: '07', field: 'paper', clear: false, highlight: null, from: 'Raw', to: 'Edited', prefix: '', suffix: '%',
  items: [{label: 'Reels', a: 22, b: 61}, {label: 'Stories', a: 35, b: 44}, {label: 'Lives', a: 48, b: 39}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3, items = props.items, n = items.length, p = {...props, decimals: decimalsOf(items.flatMap(d => [d.a, d.b]), props)};
  const hi = props.highlight ?? d3.maxIndex(items, d => d.b - d.a), keys = g.append('g'), ky = pg.y0 + 22;
  const from = chip(keys, pg.x0, ky, props.from, {anchor: 'start', size: 28, fill: C.fog, color: C.ink});
  path(keys, `M${from.x + from.w + 18} ${ky}h56m-18 -16l18 16l-18 16`, {stroke: ink.fg, width: 7});
  chip(keys, from.x + from.w + 94, ky, props.to, {anchor: 'start', size: 28, fill: ink.hot});
  const top = pg.y0 + 64, pitch = Math.min(204, (pg.y1 - top + 8) / n), h = pitch - 16, max = d3.max(items.flatMap(d => [d.a, d.b])) || 1;
  const x = d3.scaleLinear().domain([0, max * 1.04]).range([pg.x0 + 44, pg.x1 - 60]), tight = h < 128;
  const rows = items.map((d, i) => {
    const y = top + i * pitch, row = g.append('g'), hot = i === hi, c = hot ? ink.hot : C.ink, ty = y + h - (tight ? 30 : 44), nz = tight ? 32 : 44;
    slab(st, row, pg.x0, y, pg.w, h, {r: 30});
    const name = say(row, pg.x0 + 34, y + (tight ? 40 : 60), d.label, 300, {size: nz});
    fig(row, pg.x1 - 220, y + (tight ? 38 : 56), `antes ${fmt(d.a, p)}`, {size: 26, anchor: 'end', color: C.umber});
    rect(row, pg.x0 + 34, ty - 8, pg.w - 68, 16, C.stone, 8);
    const trail = rect(row, 0, ty - 8, 0, 16, c, 8, .45);
    const ghost = dot(row, x(d.a), ty, 15, C.card).attr('stroke', C.mute).attr('stroke-width', 6);
    const knob = row.append('g'); dot(knob, 0, ty, 22, c).attr('stroke', C.card).attr('stroke-width', 6).style('filter', `drop-shadow(0 4px 4px color-mix(in srgb, ${C.ink} 35%, transparent))`);
    const val = num(row, pg.x1 - 34, y + (tight ? 44 : 68), '', {size: tight ? 42 : 58, anchor: 'end', color: c});
    const nw = Math.min(300, measure(name.text(), nz, {font: F.grot, weight: 800, track: -.01}));
    const up = d.b >= d.a, badge = chip(row, pg.x0 + 34 + nw + 20, y + (tight ? 29 : 45), `${up ? '▲' : '▼'} ${fmt(Math.abs(d.b - d.a), {decimals: p.decimals})}`, {anchor: 'start', size: 24, fill: hot ? ink.hot : up ? C.ink : C.mute});
    return {d, row, trail, ghost, knob, val, badge, cy: y + h / 2, i};
  });
  return {seek(t) {
    pg.seek(t); enter(keys, t, pg.T - .08, pg.x0 + 140, ky, {tilt: 6, dx: -90, dy: 0});
    rows.forEach(r => {
      const at = pg.T + r.i * .13, go = at + .45, e = POP(span(t, go, .8)), v = mix(r.d.a, r.d.b, e), shown = mix(r.d.a, r.d.b, grow(t, go, .5));
      enter(r.row, t, at, 500, r.cy, {tilt: 4, dy: 90, from: .8, seed: r.i});
      const kx = x(v) + sway(t, r.i, 3) * 2 * fade(t, go + .8, .2);
      r.knob.attr('transform', `translate(${kx.toFixed(1)} 0)`); r.trail.attr('x', Math.min(x(r.d.a), kx)).attr('width', Math.abs(kx - x(r.d.a)));
      r.ghost.attr('opacity', fade(t, at + .15)); r.val.text(fmt(shown, p));
      enter(r.badge.g, t, go + .4, r.badge.cx, r.badge.cy, {tilt: 25, dy: 0, from: .1, rest: sway(t, r.i, 2.5) * 2});
    });
  }};
}

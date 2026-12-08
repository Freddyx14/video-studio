import {card, fade, grow, pop, sway, enter, fmt, decimalsOf, num, fig, say, rect, dot, slab, path, mix, C} from './_card.js';

// A trend on a phone: a dark app surface springs up with the live figure counting in big white digits, a thick red
// line draws across it point by point (each point pops as the line passes), the last point keeps pulsing, and a
// white notification drops over it with the change since the start.
// Props: title, unit, values [...], labels [first, last] (x-axis ends), caption (beside the figure), decimals,
// prefix, suffix, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'Views keep *climbing*', unit: 'Illustrative · thousand views a week', note: 'Illustrative data', index: '02', field: 'paper', clear: false, prefix: '', suffix: 'K', caption: 'this week',
  labels: ['Week 1', 'Week 12'], values: [12, 14, 13, 18, 22, 21, 27, 33, 31, 40, 48, 61]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3, v = props.values, n = v.length, p = {...props, decimals: decimalsOf(v, props)};
  const Y = pg.y0, H = pg.y1 - Y + 4, app = g.append('g');
  slab(st, app, pg.x0, Y, pg.w, H, {fill: C.night, r: 46});
  rect(app, 500 - 66, Y + 18, 132, 30, C.night2, 15);
  const big = num(app, pg.x0 + 42, Y + 178, '', {size: 120, color: C.card});
  const cap = fig(app, pg.x0 + 46, Y + 224, props.caption ?? '', {size: 28, color: C.rule});
  const base = Y + H - 82, top = Y + 258, xa = pg.x0 + 52, xb = pg.x1 - 64;
  const x = d3.scaleLinear().domain([0, n - 1]).range([xa, xb]), y = d3.scaleLinear().domain([Math.min(0, d3.min(v)), d3.max(v) || 1]).range([base, top]);
  for (let i = 0; i < 4; i++) path(app, `M${pg.x0 + 40} ${mix(base, top, i / 3)}H${pg.x1 - 40}`, {stroke: C.night2, width: 4});
  const cid = st.uid('draw'), clip = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', 0).attr('height', 1000), plot = app.append('g').attr('clip-path', `url(#${cid})`);
  plot.append('path').attr('d', d3.area().x((d, i) => x(i)).y0(base).y1(d => y(d))(v)).attr('fill', ink.hot).attr('opacity', .22);
  path(plot, d3.line().x((d, i) => x(i)).y(d => y(d))(v), {stroke: ink.hot, width: 11});
  const pts = v.map((d, i) => dot(app, x(i), y(d), 0, C.card));
  const halo = dot(app, x(n - 1), y(v[n - 1]), 0, 'none').attr('stroke', ink.hot).attr('stroke-width', 5), end = dot(app, x(n - 1), y(v[n - 1]), 0, ink.hot).attr('stroke', C.card).attr('stroke-width', 6);
  const ends = [fig(app, pg.x0 + 42, base + 52, props.labels?.[0] ?? '', {color: C.rule}), fig(app, pg.x1 - 42, base + 52, props.labels?.[1] ?? '', {anchor: 'end', color: C.rule})];
  const toast = app.append('g'), tw = 370, tx = pg.x1 - tw - 26, ty = Y + 70, diff = v[n - 1] - v[0];
  slab(st, toast, tx, ty, tw, 118, {r: 26}); rect(toast, tx + 18, ty + 27, 64, 64, ink.hot, 16);
  path(toast, `M${tx + 34} ${ty + 74}L${tx + 66} ${ty + 44}M${tx + 44} ${ty + 44}h22v22`, {stroke: C.card, width: 7});
  say(toast, tx + 100, ty + 58, `${diff < 0 ? '−' : '+'}${fmt(Math.abs(diff), p)}`, tw - 120, {size: 42, weight: 900});
  say(toast, tx + 100, ty + 94, `since ${String(props.labels?.[0] ?? 'the start').toLowerCase()}`, tw - 118, {size: 26, weight: 700, color: C.umber});
  return {seek(t) {
    pg.seek(t); enter(app, t, pg.T - .08, 500, Y + H / 2, {tilt: 4, dy: 120, from: .8});
    const q = grow(t, pg.T + .12, .85), xq = xa + (xb - xa) * q;
    clip.attr('width', xq + 7); big.text(fmt(mix(v[0], v[n - 1], q), p)); cap.attr('opacity', fade(t, pg.T + .2));
    pts.forEach((c, i) => c.attr('r', i < n - 1 && xq >= x(i) - 2 ? 7 * pop(t, pg.T + .14 + .5 * i / n, .35) : 0));
    const done = pg.T + .72, pulse = (Math.max(0, t - done) * .9) % 1;
    end.attr('r', 17 * pop(t, done)); halo.attr('r', t > done ? 18 + 36 * pulse : 0).attr('opacity', t > done ? 1 - pulse : 0);
    ends.forEach((e, i) => e.attr('opacity', fade(t, pg.T + .15 + i * .5)));
    enter(toast, t, done + .22, tx + tw / 2, ty + 58, {tilt: 8, dy: -130, rest: sway(t, 1, 2.1) * 1.2});
  }};
}

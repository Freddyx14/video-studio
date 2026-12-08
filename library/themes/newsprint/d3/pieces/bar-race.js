import {card, fade, grow, sway, enter, fmt, num, say, path, pill, stubPath, rubber, smooth, span, mix, clamp, tone, C} from './_card.js';

// A queue of tickets that re-sorts itself: each item is a ticket whose stub shows its current place and whose
// progress pill grows with the figures; as the figures change the tickets hop past one another to their new places.
// At `flagAt` the leader turns signal red and a rubber stamp slams onto it. No figures are printed unless
// `showValues` is set: the default data is a shape, not a measurement, and whoever turns figures on is responsible
// for where they come from (set `note` to match).
// Props: title, unit, items [{label, values: [v at step 0, v at step 1, ...]}], times (when each step is reached, s;
// the first is when the pills grow), showValues, decimals, prefix, suffix, flag, flagAt, colors (pill fills by item,
// kit colour names; ink by default), note, index, field, clear.
export const meta = {duration: 4.5, live: true};
export const defaults = {title: 'Which reels *worked*', unit: 'Illustrative · relative views', note: 'Illustrative · not real data', index: '14', field: 'paper', clear: false, flag: 'Worked', flagAt: .85, showValues: false, prefix: '', suffix: '', decimals: 0, times: [.15, .45, .7, .9], colors: null,
  items: [{label: 'Reel 01', values: [30, 42, 48, 52]}, {label: 'Reel 02', values: [52, 58, 63, 66]}, {label: 'Reel 03', values: [22, 30, 55, 96]}, {label: 'Reel 04', values: [44, 47, 50, 53]}, {label: 'Reel 05', values: [60, 62, 64, 70]}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3, items = props.items, n = items.length, K = Math.max(...items.map(d => d.values.length)), times = props.times ?? Array.from({length: K}, (_, k) => .2 + k * .3);
  const val = (d, k) => d.values[Math.min(k, d.values.length - 1)], max = d3.max(items, d => d3.max(d.values)) || 1;
  const pitch = Math.min(140, (pg.y1 - pg.y0 + 10) / n), h = pitch - 14, STUB = 118;
  const ranks = Array.from({length: K}, (_, k) => { const order = items.map((_, i) => i).sort((a, b) => val(items[b], k) - val(items[a], k) || a - b), r = []; order.forEach((i, pos) => r[i] = pos); return r; });
  const lead = ranks[K - 1].indexOf(0), flagAt = props.flagAt ?? 1.1;
  let stamp = null;
  const rows = items.map((d, i) => {
    const row = g.append('g'), inner = row.append('g'), x = pg.x0, top = -h / 2;
    const bg = path(inner, stubPath(x, top, pg.w, h, STUB, {r: 22, n: 13}), {fill: C.card}).attr('filter', st.url('lift'));
    const stub = path(inner, `M${x + STUB} ${top + 20}V${-top - 20}`, {stroke: C.rule, width: 4, dash: '3 10'});
    const place = num(inner, x + STUB / 2, 18, '', {size: Math.min(54, h * .5), anchor: 'middle'});
    const nx = x + STUB + 30, valW = props.showValues ? 150 : 0, flagW = i === lead && props.flag ? 250 : 0, room = pg.w - STUB - 66 - valW;
    const name = say(inner, nx, -5, d.label, room - flagW, {size: Math.min(40, h * .37)});
    const color = props.colors?.[i % props.colors.length] ? tone(props.colors[i % props.colors.length]) : C.ink;
    const bar = pill(inner, nx, 14, room, Math.min(26, h * .22), {color, track: C.stone});
    const value = props.showValues ? num(inner, x + pg.w - 28, 16, '', {size: 44, anchor: 'end'}) : null;
    if (i === lead && props.flag) stamp = rubber(inner, pg.x1 - valW - 140, -18, props.flag, {size: Math.min(30, h * .27), color: C.card, rot: -6});
    return {d, i, row, inner, bg, stub, place, name, bar, value, color};
  });
  rows[lead].row.raise();        // the leader stays on top while tickets cross
  return {seek(t) {
    pg.seek(t);
    let k = 0; while (k < K - 1 && t >= times[k + 1]) k++;
    const k1 = Math.min(K - 1, k + 1), u = k1 > k ? smooth(span(t, times[k], times[k1] - times[k])) : 0, intro = grow(t, times[0] - .05, .45), f = fade(t, flagAt, .15);
    rows.forEach(r => {
      const v = mix(val(r.d, k), val(r.d, k1), u), pos = mix(ranks[k][r.i], ranks[k1][r.i], u), moved = ranks[k][r.i] - ranks[k1][r.i], hop = Math.sin(u * Math.PI) * Math.sign(moved);
      r.row.attr('transform', `translate(${(hop * 14).toFixed(1)} ${(pg.y0 + (pos + .5) * pitch).toFixed(1)})`);
      const hot = r.i === lead && f > .5;
      enter(r.inner, t, pg.T - .1 + r.i * .06, 500, 0, {tilt: 5, dx: -260, dy: 0, from: .8, rest: hop * 2 + sway(t, r.i, 1.8) * .35 + (r.i === lead ? Math.sin(clamp(span(t, flagAt, .35)) * Math.PI) * -1.6 : 0), seed: r.i});
      r.bg.attr('fill', hot ? ink.hot : C.card); r.name.attr('fill', hot ? C.card : C.ink); r.place.attr('fill', hot ? C.card : C.ink).text(ranks[u > .5 ? k1 : k][r.i] + 1); r.stub.attr('stroke', hot ? C.card : C.rule);
      r.bar.bar.attr('fill', hot ? C.card : r.color); r.bar.set(v / max * intro);
      r.value?.attr('fill', hot ? C.card : C.ink).text(fmt(v * intro, props));
    });
    stamp?.set(span(t, flagAt + .08, .24));
  }};
}

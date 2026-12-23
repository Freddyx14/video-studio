import {card, grow, flick, fmt, mono, cut, monoFit, monoW, box, meter, stroke, chip, tone, smooth, span, mix, C} from './_card.js';

// A live process monitor: one row per item with a segmented load meter beside a fixed rank column. As the figures
// change the meters step up and down and the rows jump past each other to their new ranks; at `flagAt` the top process
// is selected (inverted lime row) and a [ word ] chip locks on. No figures unless `showValues`: the default data is a
// shape, not a measurement; whoever turns figures on says where they come from in `note`.
// Props: title, unit, items [{label, values: [v at step 0, v at step 1, ...]}], times (when each step is reached, s;
// the first is when the meters fill), showValues, decimals, prefix, suffix, flag, flagAt, colors (meter colour by
// item, kit colour names), note, index, field, clear.
export const meta = {duration: 4.5, live: true};
export const defaults = {title: 'Which reels *worked*', unit: 'top --reels --live', note: 'Illustrative · not real data', index: '14', field: 'paper', clear: false, flag: 'Worked', flagAt: .85, showValues: false, prefix: '', suffix: '', decimals: 0, times: [.15, .45, .7, .9], colors: null,
  items: [{label: 'reel_01.mp4', values: [30, 42, 48, 52]}, {label: 'reel_02.mp4', values: [52, 58, 63, 66]}, {label: 'reel_03.mp4', values: [22, 30, 55, 96]}, {label: 'reel_04.mp4', values: [44, 47, 50, 53]}, {label: 'reel_05.mp4', values: [60, 62, 64, 70]}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, items = props.items, n = items.length, K = Math.max(...items.map(d => d.values.length)), times = props.times ?? Array.from({length: K}, (_, k) => .2 + k * .3);
  const val = (d, k) => d.values[Math.min(k, d.values.length - 1)], max = Math.max(...items.flatMap(d => d.values)) || 1;
  const ranks = Array.from({length: K}, (_, k) => { const order = items.map((_, i) => i).sort((a, b) => val(items[b], k) - val(items[a], k) || a - b), r = []; order.forEach((i, pos) => r[i] = pos); return r; });
  const lead = ranks[K - 1].indexOf(0), top = pg.y0 + 58, pitch = Math.min(118, (pg.y1 - top - 66) / n), h = pitch - 14;
  const names = items.map(d => d.label.toLowerCase()), ns = monoFit([...names].sort((a, b) => b.length - a.length)[0], 330, 32), nameW = Math.min(330, Math.max(...names.map(s => monoW(s, ns))));
  const xm = pg.x0 + 96 + nameW + 24, valW = props.showValues ? monoW(fmt(max, props), 32, 700) + 22 : 0, mw = pg.x1 - 16 - xm - valW, cells = Math.max(8, Math.floor(mw / 21));
  mono(g, pg.x0 + 14, pg.y0 + 34, '#', {size: 26, color: ink.mute}); mono(g, pg.x0 + 96, pg.y0 + 34, 'proceso', {size: 26, color: ink.mute}); mono(g, xm, pg.y0 + 34, 'carga', {size: 26, color: ink.mute});
  stroke(g, `M${pg.x0} ${pg.y0 + 48}H${pg.x1}`, ink.line, 2);
  for (let k = 0; k < n; k++) mono(g, pg.x0 + 14, top + (k + .5) * pitch + 12, String(k + 1).padStart(2, '0'), {size: 32, weight: 700, color: ink.mute});
  const rows = items.map((d, i) => {
    const row = g.append('g'), col = props.colors?.[i % props.colors.length] ? tone(props.colors[i % props.colors.length]) : ink.sub;
    const sel = i === lead ? box(row, pg.x0 + 76, -h / 2, pg.w - 76, h, ink.accent, 0) : null;
    const name = mono(row, pg.x0 + 96, 11, cut(names[i], 330, ns), {size: ns, color: ink.fg});
    const mh = Math.min(46, h * .6), m = meter(row, xm, -mh / 2, mw, mh, cells, {color: col});
    const value = props.showValues ? mono(row, pg.x1 - 14, 11, '', {size: 32, weight: 700, anchor: 'end', color: ink.fg}) : null;
    return {d, row, sel, name, m, value, col, i};
  });
  const cp = props.flag ? chip(st, g, pg.x1 - (monoW(`[ ${props.flag.toUpperCase()} ]`, 32, 700) + 36) / 2, pg.y1 - 28, props.flag, {size: 32, filled: true}) : null;
  const log = mono(g, pg.x0, pg.y1 - 18, '', {size: 28, color: ink.sub}), flagAt = props.flagAt ?? 1.1;
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1));
    let k = 0; while (k < K - 1 && t >= times[k + 1]) k++;
    const k1 = Math.min(K - 1, k + 1), u = k1 > k ? smooth(span(t, times[k], times[k1] - times[k])) : 0, intro = grow(t, Math.max(pg.T, times[0]), .45), f = flick(t, flagAt, .3);
    log.text(`> muestra ${String(k + 1).padStart(2, '0')}/${String(K).padStart(2, '0')}${k < K - 1 ? ' ...' : ' listo'}`);
    rows.forEach(r => {
      const v = mix(val(r.d, k), val(r.d, k1), u), pos = mix(ranks[k][r.i], ranks[k1][r.i], u), moving = (u > 0 && u < 1) || intro < .98, isLead = r.i === lead, on = isLead && f > .5;
      r.row.attr('transform', `translate(0 ${(top + (pos + .5) * pitch).toFixed(1)})`).attr('opacity', flick(t, pg.T + r.i * .05));
      r.sel?.attr('opacity', isLead ? f : 0); r.name.attr('fill', on ? C.night : ink.fg).style('font-weight', on ? 700 : 500);
      const lit = Math.round(v / max * intro * r.m.n); r.m.cells.forEach((c, j) => c.attr('fill', j < lit ? (on ? C.night : moving && j === lit - 1 ? ink.fg : r.col) : on ? C.wine : ink.faint));
      r.value?.text(fmt(v * intro, props)).attr('fill', on ? C.night : ink.fg);
    });
    cp?.set(span(t, flagAt + .15, .3));
  }};
}

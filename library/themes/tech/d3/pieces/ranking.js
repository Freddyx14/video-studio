import {card, heavy, figure, fillFor, colorFor, C, STEP, glass, bar, label, mono, up, span, snap, glide, spring, fit, pad, fx} from './_card.js';

// A ranked list as frosted glass rows: a glowing rank dot with a Space Mono number, the name in heavy capitals, the value
// on the right, and a rounded gradient bar under each name sized by value. Rows slide up and settle one after another,
// bars fill with a glowing head.
export const meta = {duration: 6};
export const defaults = {title: 'Top formats', unit: 'Average watch time, seconds', clear: false,
  items: [{label: 'Tutorials', value: 48}, {label: 'Reviews', value: 41}, {label: 'Vlogs', value: 33}, {label: 'Shorts', value: 22}, {label: 'Live', value: 17}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, items = (props.items ?? []).slice(0, 6), n = Math.max(1, items.length);
  const max = Math.max(1e-9, ...items.map(d => d.value)), y0 = 250, pitch = Math.min(124, 640 / n), x0 = 70, x1 = 930, rh = pitch - 14;
  const nameSize = Math.min(rh * .36, 50, fit(items.map(d => up(d.label)).sort((a, b) => b.length - a.length)[0] ?? 'X', 520, 50, {track: .01}));
  const rows = items.map((d, i) => {
    const y = y0 + pitch * i, gg = root.append('g');
    glass(st, gg, {x: x0, y, w: x1 - x0, h: rh, r: Math.min(34, rh / 2), shadow: false});
    gg.append('circle').attr('cx', x0 + 46).attr('cy', y + rh / 2).attr('r', 24).attr('fill', colorFor(d, i, props.tones)).attr('opacity', .25);
    gg.append('circle').attr('cx', x0 + 46).attr('cy', y + rh / 2).attr('r', 7).attr('fill', colorFor(d, i, props.tones)).attr('filter', fx('glow'));
    mono(gg, x0 + 82, y + rh * .56, pad(i + 1), {size: 20, color: C.dim});
    const name = heavy(gg, x0 + 140, y + rh * .5, up(d.label), nameSize);
    const val = heavy(gg, x1 - 36, y + rh * .5, '', nameSize, {anchor: 'end', color: i ? C.dim : C.white});
    const b = bar(st, gg, {x: x0 + 140, y: y + rh * .66, w: x1 - 36 - x0 - 140, h: Math.max(10, rh * .12), color: null, glow: i === 0});
    return {d, gg, val, b, q: d.value / max, at: T + i * STEP * .8};
  });
  return {seek(t) {
    c.seek(t);
    for (const r of rows) {
      const a = glide(span(t, r.at, STEP * 3)), s = spring(span(t, r.at, STEP * 4)), q = snap(span(t, r.at + STEP, STEP * 6));
      r.gg.attr('opacity', a).attr('transform', `translate(0 ${((1 - s) * 40).toFixed(1)})`);
      r.b.set(q * r.q); r.val.selectAll('tspan').text(figure(r.d.value, q));
    }
  }};
}

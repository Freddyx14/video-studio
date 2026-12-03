import {card, heavy, short, figure, fillFor, C, STEP, label, rule, fx, up, span, snap, settle, glide, fit} from './_card.js';

// Bars as rounded gradient columns: each bar rises from the baseline with a soft spring (left to right, staggered),
// the tallest one glows, its value counts up above it in heavy tabular type. Faint rounded grid, tracked labels.
export const meta = {duration: 6};
export const defaults = {title: 'Weekly views', unit: 'Thousands of views', clear: false,
  items: [{label: 'W1', value: 12}, {label: 'W2', value: 18}, {label: 'W3', value: 15}, {label: 'W4', value: 27}, {label: 'W5', value: 34}, {label: 'W6', value: 46}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, items = props.items ?? [], n = Math.max(1, items.length);
  const max = Math.max(1e-9, ...items.map(d => d.value)), best = items.findIndex(d => d.value === max);
  const x0 = 90, x1 = 910, base = 810, top = 340, slot = (x1 - x0) / n, bw = Math.min(110, slot * .66);
  const grid = [0, 1, 2, 3].map(k => rule(root, x0, base - (base - top) * k / 3, x1, base - (base - top) * k / 3, {width: 2, color: C.rule, glow: false}));
  const vSize = Math.min(50, fit(short(max), bw * 1.3, 50)), lSize = Math.min(20, fit(items.map(d => up(d.label)).sort((a, b) => b.length - a.length)[0] ?? 'X', slot * .9, 20, {track: .2}));
  const bars = items.map((d, i) => {
    const x = x0 + slot * i + (slot - bw) / 2, h = Math.max(14, (base - top) * d.value / max);
    const g = root.append('g').attr('filter', i === best ? fx('glow') : null);
    const rect = g.append('rect').attr('x', x).attr('width', bw).attr('rx', Math.min(22, bw / 2)).attr('fill', fillFor(st, d, i, props.tones));
    const val = heavy(root, x + bw / 2, base - h - 24, '', vSize, {anchor: 'middle', color: i === best ? C.white : C.dim});
    const lab = label(root, x + bw / 2, base + 46, up(d.label), {size: lSize, anchor: 'middle', track: .2, color: i === best ? C.white : C.dim});
    return {d, x, h, rect, val, lab, at: T + .2 + i * STEP * .6, top: i === best};
  });
  return {seek(t) {
    c.seek(t);
    grid.forEach((g, k) => { g.draw(snap(span(t, T + k * .06, STEP * 4))); g.node.attr('opacity', .6); });
    for (const b of bars) {
      const a = span(t, b.at, STEP * 4), e = settle(a), hh = Math.max(0, b.h * e);
      b.rect.attr('y', base - hh).attr('height', hh).attr('opacity', a > 0 ? (b.top ? 1 : .85) : 0);
      b.val.attr('opacity', glide(a * 2)).attr('y', base - hh - 24).selectAll('tspan').text(figure(b.d.value, snap(a)));
      b.lab.attr('opacity', .9 * glide(span(t, b.at, .4)));
    }
  }};
}

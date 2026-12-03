import {C, span, ease, POP} from '../../kit.js';
import {lerp} from './_dense.js';
import {tool, rrD, put, REG} from './_tool.js';

// EDITORIAL drawing: a potted seedling as a printed illustration. Cream ink outline, flat stone and cream fills offset against it, ink hairline hatching for shade, ONE gold
// spot colour on the new leaf. Two small leaves are drawn first; then the gold leaf unfurls from the tip. Fig. 1 + leader + italic caption underneath.
export const meta = {duration: 4, live: true};
export const defaults = {dur: 4};

// a leaf in its own space: base at the origin, tip along +x, L long, h = fullness
function leaf(T, parent, L, h, o) {
  const g = parent.append('g'), a = `C${.22 * L} ${-.46 * h * L} ${.72 * L} ${-.4 * h * L} ${L} 0`, b = `C${.72 * L} ${.4 * h * L} ${.22 * L} ${.46 * h * L} 0 0`, t0 = o.t0;
  T.shape(g, `M0 0${a}${b}`, {fill: o.fill, reg: REG, t0, t1: t0 + .6, f0: t0 + .5});
  T.hatch(g, `M0 0L${L} 0${b}Z`, [-4, -4, L + 4, h * L * .5], {gap: o.gap ?? 7, t0: t0 + .5, t1: t0 + 1.0});
  T.shape(g, `M${.05 * L} 0L${.9 * L} 0`, {stroke: C.ink, t0: t0 + .3, t1: t0 + .8});
  if (o.veins) { let d = ''; for (const k of [.3, .5, .7]) d += `M${k * L} 0L${(k + .13) * L} ${-.2 * h * L}M${k * L} 0L${(k + .13) * L} ${.2 * h * L}`; T.shape(g, d, {stroke: C.ink, t0: t0 + .5, t1: t0 + 1.0}); }
  return g;
}

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj;
  const plant = g.append('g'), tip = plant.append('g');
  const STEM = 'M-8 16C-13 -30 -3 -70 -6 -108Q0 -120 6 -108C3 -70 13 -30 8 16Z';
  T.shape(plant, STEM, {fill: C.wine, reg: REG, t0: .75, t1: 1.35, f0: 1.25});
  const l1 = leaf(T, plant, 78, .9, {t0: 1.05, fill: C.stone}), l2 = leaf(T, plant, 70, .9, {t0: 1.2, fill: C.stone});
  put(l1, -3, -56, 1, -158); put(l2, 3, -76, 1, -24);
  // soil and pot
  T.shape(g, 'M-80 18C-52 -2 52 -2 80 18Z', {fill: C.ink, t0: .45, t1: .9, f0: .9});
  const POT = 'M-86 40L-72 168Q-70 180 -58 180H58Q70 180 72 168L86 40Z';
  T.shape(g, POT, {fill: C.stone, reg: REG, t0: .15, t1: .95, f0: 1.0});
  T.hatch(g, 'M14 40H86L72 168Q70 180 58 180H20Z', [-90, 36, 90, 184], {t0: 1.0, t1: 1.6});
  T.shape(g, 'M-79 78H79M-76 142H76', {stroke: C.ink, t0: .8, t1: 1.4});
  [-48, -24, 0, 24, 48].forEach((x, i) => T.shape(g, `M${x} 100L${x + 8} 110L${x} 120L${x - 8} 110Z`, {fill: C.wine, stroke: null, t0: 1, t1: 1.2, f0: 1.1 + i * .05, fd: .3}));
  T.shape(g, rrD(-100, 14, 200, 36, 15), {fill: C.surface, reg: REG, t0: .3, t1: 1.0, f0: 1.0});
  T.hatch(g, rrD(-100, 14, 200, 36, 15), [-100, 12, 100, 52], {gap: 14, t0: 1.1, t1: 1.6, op: .3});
  // the new leaf: the ONE gold spot colour
  const sprout = tip.append('g');
  leaf(T, sprout, 112, .95, {t0: 1.9, fill: C.accent, veins: true, gap: 6});
  T.note({dot: [38, -152], to: [150, -34], part: 'new leaf', caption: 'A seedling, leaf by leaf.'});

  return {seek(t) {
    T.frame(t);
    plant.attr('transform', `rotate(${(Math.sin(t * 2.1) * .8).toFixed(2)} 0 16)`);
    put(tip, -.5, -104, 1, 0);
    const k = POP(span(t, 1.9, .95), 1.3), rot = lerp(-100, -52, ease(span(t, 1.9, 1.1)));
    put(sprout, 0, 0, Math.max(.001, k), rot);
  }};
}

import {C, F, text, span, clamp} from '../../kit.js';
import {tool, circD, rrD, put, REG} from './_tool.js';

// EDITORIAL drawing: a compass as a printed illustration. Cream ink outline, flat stone bezel and cream dial offset against it, hatching for the shade side, ONE gold spot
// colour: the north half of the needle, which swings round on a damped spring and settles. Fig. 1 + leader + italic caption underneath.
export const meta = {duration: 4, live: true};
export const defaults = {dur: 4};
const CY = 14;

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj, c = g.append('g').attr('transform', `translate(0 ${CY})`);
  T.shape(g, circD(0, -168, 15), {fill: C.stone, reg: REG, t0: .1, t1: .6, f0: .9});
  T.shape(g, circD(0, -168, 7), {stroke: C.ink, sw: 2, t0: .5, t1: .8});
  T.shape(g, rrD(-15, -156, 30, 26, 8), {fill: C.stone, reg: REG, t0: .15, t1: .7, f0: 1.0});
  const ringD = circD(0, 0, 144) + circD(0, 0, 118);
  T.shape(c, ringD, {fill: C.stone, ew: true, reg: REG, stroke: null, t0: .1, f0: 1.0});
  T.shape(c, circD(0, 0, 144), {t0: .1, t1: 1.0, fill: null});
  T.shape(c, circD(0, 0, 118), {t0: .35, t1: 1.1, fill: C.surface, reg: REG, f0: 1.0});
  T.hatch(c, 'M0 -144A144 144 0 0 1 0 144A118 118 0 0 0 0 -118Z', [-150, -150, 150, 150], {gap: 7, t0: 1.0, t1: 1.7, op: .7});
  let d = ''; for (let i = 0; i < 72; i++) { const a = i * Math.PI * 2 / 72, L = i % 18 === 0 ? 17 : i % 6 === 0 ? 15 : 8, r1 = 108, r2 = r1 - L; d += `M${(Math.sin(a) * r1).toFixed(1)} ${(-Math.cos(a) * r1).toFixed(1)}L${(Math.sin(a) * r2).toFixed(1)} ${(-Math.cos(a) * r2).toFixed(1)}`; }
  T.shape(c, d, {stroke: C.ink, sw: 2, t0: .9, t1: 1.6});
  [['N', 0, -70, C.wine, 36], ['E', 70, 0, C.ink, 28], ['S', 0, 70, C.ink, 28], ['O', -70, 0, C.ink, 28]].forEach(([s, x, y, col, size], i) =>
    T.fade(text(c, x, y + size * .34, s, {font: F.head, size, color: col, anchor: 'middle'}), 1.3 + i * .08, .35));
  [45, 135, 225, 315].forEach((a, i) => { const r = a * Math.PI / 180, x = Math.sin(r) * 74, y = -Math.cos(r) * 74; T.shape(c, `M${x} ${y - 7}L${x + 5} ${y}L${x} ${y + 7}L${x - 5} ${y}Z`, {fill: C.ink, stroke: null, t0: 1.4, f0: 1.4 + i * .06, fd: .4}); });
  // needle: north half gold (focal), south half wine
  const needle = c.append('g');
  T.shape(needle, 'M0 -104L15 0L-15 0Z', {fill: C.accent, reg: [3, 3], t0: 1.1, t1: 1.6, f0: 1.5});
  T.shape(needle, 'M0 104L15 0L-15 0Z', {fill: C.wine, reg: [3, 3], t0: 1.2, t1: 1.7, f0: 1.6});
  T.hatch(needle, 'M0 -104L15 0H0Z', [-20, -108, 20, 4], {gap: 5, t0: 1.6, t1: 1.9, op: .8});
  T.shape(needle, circD(0, 0, 13), {fill: C.surface, t0: 1.3, t1: 1.8, f0: 1.7}); T.shape(needle.parent ? c : c, circD(0, 0, 4), {fill: C.ink, stroke: null, t0: 1.7, f0: 1.8, fd: .3});
  T.note({dot: [64, -68], to: [130, -50], part: 'aguja', caption: 'Vayas donde vayas, busca el norte.'});

  return {seek(t) {
    T.frame(t);
    const u = clamp((t - 1.8) / 1.25), tgt = 38, a0 = tgt - 170, s = u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-3.4 * u * 1.25) * Math.cos(9 * u * 1.25);
    put(needle, 0, 0, 1, a0 + (tgt - a0) * s);
  }};
}

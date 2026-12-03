import {C, span, POP} from '../../kit.js';
import {lerp} from './_dense.js';
import {tool, rrD, circD, put, REG} from './_tool.js';

// EDITORIAL drawing: a magnifying glass over a checklist row as a printed illustration. Cream ink outline, flat stone rim and cream tile offset against it, hairline hatching for
// shade, ONE gold spot colour: the check mark. The lens slides over the row and enlarges it (the row is drawn again, bigger, inside the lens). Fig. 1 + leader + caption.
export const meta = {duration: 4, live: true};
export const defaults = {dur: 4};
const R = 104, MAG = 1.7, BOX = [-118, 0], START = [60, 44];
const CHECK = 'M-134 5L-126 -1L-118 8L-100 -14L-92 -8L-118 22Z';

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj.append('g').attr('transform', 'translate(26 -34)');
  // the checklist row (drawn twice: once in the scene, once enlarged in the lens)
  function row(parent, mag) {
    const sw = mag ? 2 : 3;
    T.shape(parent, rrD(-170, -62, 340, 124, 24), {fill: C.surface, reg: REG, sw, t0: .5, t1: 1.2, f0: 1.1});
    T.hatch(parent, rrD(-170, -62, 340, 124, 24), [40, -62, 170, 62], {gap: mag ? 9 : 7, t0: 1.2, t1: 1.8, op: mag ? .4 : .5});
    T.shape(parent, rrD(-146, -28, 56, 56, 15), {fill: C.wine, reg: REG, sw, t0: .9, t1: 1.4, f0: 1.3});
    T.shape(parent, 'M-60 -16H98M-60 16H52', {stroke: C.ink, sw: mag ? 1.5 : 2, sop: .75, t0: 1.2, t1: 1.8});
    T.shape(parent, CHECK, {fill: C.accent, reg: [2, 2], sw, t0: 1.4, t1: 1.9, f0: 1.8});
  }
  row(g, false);
  const lens = g.append('g'), clipG = lens.append('g').attr('clip-path', T.clip(circD(0, 0, R - 15))), mag = clipG.append('g'); row(mag, true);
  // handle (rotated 45 degrees, behind the rim)
  const hd = lens.append('g').attr('transform', 'rotate(45)');
  T.shape(hd, rrD(R + 22, -13, 112, 26, 13), {fill: C.wine, reg: REG, t0: .3, t1: 1.0, f0: .95});
  T.hatch(hd, rrD(R + 22, -13, 112, 26, 13), [R + 20, -14, R + 136, 14], {gap: 6, color: C.surface, op: .35, t0: 1.0, t1: 1.5});
  T.shape(hd, rrD(R - 6, -17, 32, 34, 9), {fill: C.stone, reg: REG, t0: .2, t1: .8, f0: .9});
  T.shape(hd, `M${R + 6} -10V10M${R + 16} -10V10`, {stroke: C.ink, sw: 2, t0: .9, t1: 1.2});
  T.shape(hd, circD(R + 140, 0, 10), {fill: C.stone, t0: .6, t1: 1.1, f0: 1.0});
  // rim
  T.shape(lens, circD(0, 0, R) + circD(0, 0, R - 15), {fill: C.stone, stroke: null, ew: true, reg: REG, t0: .1, f0: .9});
  T.shape(lens, circD(0, 0, R), {t0: .1, t1: 1.0, fill: null}); T.shape(lens, circD(0, 0, R - 15), {t0: .3, t1: 1.1, fill: null});
  T.hatch(lens, `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${R - 15} ${R - 15} 0 0 0 0 ${-(R - 15)}Z`, [0, -R, R, R], {gap: 6, t0: 1.1, t1: 1.7, op: .7});
  T.shape(lens, 'M-76 -62A96 96 0 0 1 -34 -90', {stroke: C.surface, sop: .9, t0: 1.0, t1: 1.5});
  T.note({dot: [-165, -107], to: [0, -86], part: 'lens 1.7x', anchor: 'middle', caption: 'Look closer, and it checks out.'});

  return {seek(t) {
    T.frame(t);
    const k = POP(span(t, 1.75, 1.0), 1.15), x = lerp(START[0], BOX[0], k), y = lerp(START[1], BOX[1], k);
    put(lens, x, y, 1, 0);
    mag.attr('transform', `scale(${MAG}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`);
  }};
}

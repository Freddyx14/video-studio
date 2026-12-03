import {C, stage, span} from '../../kit.js';
import {pace, spline, resample, wobble, pen, note, inkW, setup, noise} from './_ink.js';

// A pair of curly brackets, drawn top to bottom, that frame an area between them (about 700 px wide, 430 tall). ~2 s.
export const meta = {duration: 2.6, live: true};
export const defaults = {dur: 2.6, cx: 540, cy: 960, scale: 1, seed: 7, settleAt: 1.55, tone: 'surface', label: 'Fig. 1'};

const BR = [[30, -214], [10, -202], [0, -178], [-2, -140], [-3, -96], [-7, -54], [-20, -21], [-42, -4], [-66, 0], [-42, 4], [-20, 21], [-7, 54], [-3, 96], [-2, 140], [0, 178], [10, 202], [30, 214]];
// brace width: swells along the long stems, thin at the hooks and almost a hair at the point
const wfn = (seed, w1) => u => { const stems = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.04)), .55), pt = 1 - .62 * Math.exp(-Math.pow((u - .5) / .07, 2)); return Math.max(2.4, (2.5 + w1 * stems * pt + 4 * Math.exp(-Math.pow(u / .03, 2))) * (1 + .1 * noise(u, seed, 1.4))); };

export function mount(el, props = defaults) {
  const {st, p, root, place} = setup(el, props, stage, defaults), S = p.seed;
  const mk = (dir, seed) => resample(wobble(spline(BR.map(([x, y]) => ({x: dir * (310 - x), y})), 14), seed, 3, .9), 200);
  const left = mk(-1, S), right = mk(1, S + 4);
  const col = C[p.tone] ?? C.surface, a = pen(root, st, {color: col}), b = pen(root, st, {color: col}), nt = note(root, {x: 0, y: 268, x0: 0, y0: 226, str: p.label, color: col, anchor: 'middle'}), w1 = wfn(S, 17), w2 = wfn(S + 4, 16);
  return {seek(t) { place(t); a.set(left, w1, pace(span(t, .1, .95), S)); b.set(right, w2, pace(span(t, .28, .95), S + 1)); nt.set(span(t, 1.4, .5)); }};
}

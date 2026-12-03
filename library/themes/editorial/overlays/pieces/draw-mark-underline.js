import {C, stage, span} from '../../kit.js';
import {TAU, pace, resample, wobble, pen, note, inkW, setup, noise} from './_ink.js';

// A wavy double underline, drawn left to right under an invisible word: two brush strokes, the second a beat later and a touch shorter. ~2 s, ~700 px wide.
export const meta = {duration: 2.6, live: true};
export const defaults = {dur: 2.6, cx: 540, cy: 960, scale: 1, seed: 5, settleAt: 1.5, tone: 'surface', label: 'Fig. 2'};

const wave = (x0, x1, y0, amp, len, ph, tilt, seed) => { const pts = [];
  for (let i = 0; i <= 110; i++) { const x = x0 + (x1 - x0) * i / 110, u = i / 110; pts.push({x, y: y0 + tilt * (x - x0) + amp * (1 + .3 * noise(u, seed)) * Math.sin(x / len * TAU + ph + 1.3 * Math.sin(x * .009 + seed))}); }
  return resample(wobble(pts, seed, 2.2, .8), 200); };

export function mount(el, props = defaults) {
  const {st, p, root, place} = setup(el, props, stage, defaults), S = p.seed;
  const l1 = wave(-345, 350, -20, 12, 78, 0, .012, S), l2 = wave(-318, 306, 28, 10, 70, 1.7, .006, S + 3);
  const col = C[p.tone] ?? C.surface, a = pen(root, st, {color: col}), b = pen(root, st, {color: col}), nt = note(root, {x: 262, y: 104, x0: 300, y0: 38, str: p.label, color: col});
  const w1 = inkW({w0: 3, w1: 15, peak: .28, tail: 2.4, blob: 4, seed: S}), w2 = inkW({w0: 3, w1: 13, peak: .22, tail: 2.2, blob: 3.5, seed: S + 2});
  return {seek(t) { place(t); a.set(l1, w1, pace(span(t, .1, .78), S)); b.set(l2, w2, pace(span(t, .62, .7), S + 1)); nt.set(span(t, 1.45, .5)); }};
}

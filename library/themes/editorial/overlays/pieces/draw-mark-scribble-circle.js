import {C, stage, span} from '../../kit.js';
import {TAU, smooth, pace, resample, wobble, pen, note, inkW, setup} from './_ink.js';

// A loose elliptical scribble: one stroke that starts thin, swells, overshoots past its own start and curls inside to close. ~2 s, ~700 px wide.
export const meta = {duration: 2.6, live: true};
export const defaults = {dur: 2.6, cx: 540, cy: 960, scale: 1, seed: 11, settleAt: 1.6, tone: 'accent', label: 'note'};

export function mount(el, props = defaults) {
  const {st, p, root, place} = setup(el, props, stage, defaults), S = p.seed, pts = [], tilt = -.12, a0 = -2.5, turns = 1.09;
  for (let i = 0; i <= 160; i++) { const s = i / 160 * turns, a = a0 + s * TAU, f = 1 + .08 * smooth(s / 1.05) - .16 * smooth((s - .96) / .17) + .015 * Math.sin(a * 3 + S), x = Math.cos(a) * 330 * f, y = Math.sin(a) * 150 * f;
    pts.push({x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt)}); }
  const path = resample(wobble(pts, S, 4, .9), 260), col = C[p.tone] ?? C.accent, pn = pen(root, st, {color: col}), nt = note(root, {x: 300, y: -214, x0: 236, y0: -112, str: p.label, color: col}), w = inkW({w0: 3, w1: 19, peak: .3, tail: 2.2, blob: 5, seed: S});
  return {seek(t) { place(t); pn.set(path, w, pace(span(t, .1, 1.35), S)); nt.set(span(t, 1.5, .5)); }};
}

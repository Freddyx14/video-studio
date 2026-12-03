import {C, stage, span, hash, POP} from '../../kit.js';
import {TAU, pace, spline, resample, wobble, pen, note, inkW, setup} from './_ink.js';

// A hand-inked curved arrow (flat ink, proof-reader note): one brush stroke that swells, loops once and lands in a tapered head of two flicked barbs. ~2 s, centred ~700 px wide.
export const meta = {duration: 2.6, live: true};
export const defaults = {dur: 2.6, cx: 540, cy: 960, scale: 1, seed: 3, settleAt: 1.55, tone: 'accent', label: 'see note'};

const CTRL = [[-340, 96], [-262, 4], [-160, -70], [-40, -62], [52, -12], [58, 70], [-4, 84], [-26, 16], [40, -52], [150, -84], [250, -72], [336, -26]].map(([x, y]) => ({x, y}));

export function mount(el, props = defaults) {
  const {st, p, root, place} = setup(el, props, stage, defaults), S = p.seed;
  const body = resample(wobble(spline(CTRL, 18), S, 3.5), 220), tip = body[body.length - 1], back = body[body.length - 8];
  const ang = Math.atan2(tip.y - back.y, tip.x - back.x);
  const barb = (sgn, len, seed) => { const a = ang + Math.PI + sgn * (.5 + .06 * hash(seed, S)), b = a - sgn * .12;
    return resample(spline([{x: tip.x - 2, y: tip.y}, {x: tip.x + Math.cos(b) * len * .55, y: tip.y + Math.sin(b) * len * .55}, {x: tip.x + Math.cos(a) * len, y: tip.y + Math.sin(a) * len}], 14), 40); };
  const b1 = barb(1, 92, 7), b2 = barb(-1, 80, 8);
  const col = C[p.tone] ?? C.accent, strokes = [pen(root, st, {color: col}), pen(root, st, {color: col}), pen(root, st, {color: col})], nt = note(root, {x: -250, y: 168, x0: -332, y0: 104, str: p.label, color: col});
  const wBody = inkW({w0: 3, w1: 20, peak: .3, tail: 11, blob: 5, seed: S}), wBarb = inkW({w0: 15, w1: 14, peak: .12, tail: 2.5, blob: 0, seed: S + 1, wob: .08});
  return {seek(t) {
    place(t);
    strokes[0].set(body, wBody, pace(span(t, .1, 1.05), S));
    strokes[1].set(b1, wBarb, pace(span(t, 1.12, .28), S + 1)); strokes[2].set(b2, wBarb, pace(span(t, 1.24, .28), S + 2)); nt.set(span(t, 1.55, .5));
  }};
}

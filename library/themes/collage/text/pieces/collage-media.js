import {stage} from '../../kit.js';
import {C, F, sheet, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, tapeStrip} from './_fx.js';
import {grain} from './_collage.js';

// MEDIA PLACEHOLDER, collage CUTAWAY (fills the frame, so nothing sits on the speaker's face): a torn white photo print on a kraft sheet on the
// card table, four tape corners, a ransom-note label and a play scrap. Everything slams in with overshoot. Swap the print for real media.
// Props: label (ransom words), color (tomato|sun|sky|pink), life, seed.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'SCREEN RECORDING', color: 'sun'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, seed = props.seed ?? seedOf(props.label ?? 'm'); grain(st);
  const fill = {tomato: C.crimson, sun: C.sun, sky: C.sky, pink: C.pink}[props.color ?? 'sun'], kraft = st.root.append('g'), photo = st.root.append('g'), play = st.root.append('g');
  sheet(st, kraft, 900, 1000, {fill: C.clay, torn: 'tblr', seed: seed + 2, lift: 1}); sheet(st, photo, 800, 880, {fill: '#26211C', torn: 'tblr', seed: seed + 5, lift: 2});
  const pl = play.append('g'); pl.append('circle').attr('r', 120).attr('fill', fill).attr('stroke', C.card).attr('stroke-width', 10); pl.append('path').attr('d', 'M-34 -56 L64 0 L-34 56 Z').attr('fill', fill === C.sun || fill === C.pink ? C.ink : '#FFFFFF');
  const plan = planWord(props.label ?? defaults.label, {seed}), size = Math.min(110, 760 / plan.w100 * 100), word = makeWord(st, st.root, plan, size, {x: W / 2, y: H / 2 + 560, rot: -3, len: 5});
  const tapes = [[-390, -430, -35], [390, -430, 35], [-390, 430, 35], [390, 430, -35]].map(([dx, dy, r], i) => ({t: tapeStrip(st, st.root, W / 2 + dx, H / 2 + dy - 30, r, {w: 120, h: 34, fill: i % 2 ? C.blush : C.sun}), i}));
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .5) : {dx: 0, dy: 0, r: 0, op: 1}, a = spring(fr, 1, 6), b = spring(fr, 3, 6), c = spring(fr, 6, 5);
    a ? put(kraft, W / 2 + f.dx, H / 2 - 30 + f.dy, 3 + a.e * 10 + f.r, (a.u < 1 ? .4 + .6 * a.u : 1) + a.e * .3, f.op) : kraft.attr('display', 'none');
    b ? put(photo, W / 2 + f.dx, H / 2 - 30 + f.dy, -2 - b.e * 9 + f.r, (a ? (b.u < 1 ? .4 + .6 * b.u : 1) : 0) + b.e * .45, f.op) : photo.attr('display', 'none');
    c ? put(play, W / 2 + f.dx, H / 2 - 30 + f.dy, c.e * 25, (c.u < 1 ? .1 + .9 * c.u : 1) + c.e * .7, f.op) : play.attr('display', 'none');
    tapes.forEach(k => k.t.seek(fr, 9 + k.i * 2, outF)); word.seek(fr, 11, {step: 1, outF});
  }};
}

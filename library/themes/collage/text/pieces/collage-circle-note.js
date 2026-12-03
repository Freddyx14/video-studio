import {stage} from '../../kit.js';
import {C, spring, frame, FPS, hash, planWord, makeWord, seedOf, handCircle, tapeStrip} from './_fx.js';

// CIRCLE NOTE, collage OVERLAY (top band): a wobbly hand-drawn tomato ring snaps around a box region (cx, cy, w, h) with an elastic pop, then a
// ransom-note label slams in beside it (above-left by default) with a tape strip. Use it to circle a thing on screen and name it.
// Props: label, cx, cy, w, h (the region to ring; keep inside x 70-1010, y 250-590), x, y (label centre), size (glyph px), life (s), seed.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'THIS ONE', cx: 700, cy: 470, w: 330, h: 120, x: 330, y: 330, size: 92};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), raw = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(raw);
  const cx = props.cx ?? 700, cy = props.cy ?? 470, w = props.w ?? 330, h = props.h ?? 120, x = props.x ?? 330, y = props.y ?? 330;
  const plan = planWord(raw, {seed, rotMax: 7}), size = Math.min(props.size ?? 92, 560 / plan.w100 * 100);
  const wrapG = st.root.append('g'), ring = handCircle(st, wrapG, {cx, cy, w, h}, {seed, pad: 16, color: C.crimson, width: 9});
  const word = makeWord(st, st.root, plan, size, {x, y, rot: -4, len: 5});
  const tape = tapeStrip(st, st.root, x - plan.w100 * size / 200 - 6, y - size * .55, -35, {w: 100, h: 32, fill: C.sun});
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), s = a ? 1 + a.e * .28 : 1;
    wrapG.attr('transform', `translate(${cx} ${cy}) rotate(${a ? (a.e * 6).toFixed(2) : 0}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`);
    ring.seek(fr, 1, 5, outF); word.seek(fr, 6, {step: 1, outF}); tape.seek(fr, 9, outF);
  }};
}

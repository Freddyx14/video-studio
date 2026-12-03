import {stage} from '../../kit.js';
import {C, FPS, frame, handCircle, handArrow, planWord, makeWord, seedOf} from './_fx.js';

// POINTER: draws attention to a spot: a hand-drawn teal ring snaps around (tx, ty), a dashed arrow whips to it from a ransom-note
// label that slams in with overshoot. Props: label, tx, ty (target), x, y (label centre), size, life.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'LOOK', tx: 830, ty: 520, x: 300, y: 340, size: 100};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), raw = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(raw), tx = props.tx ?? 830, ty = props.ty ?? 520, x = props.x ?? 300, y = props.y ?? 340;
  const plan = planWord(raw, {seed}), size = Math.min(props.size ?? 100, 520 / plan.w100 * 100), w = makeWord(st, st.root, plan, size, {x, y, rot: -5, len: 5});
  const ring = handCircle(st, st.root, {cx: tx, cy: ty, w: 170, h: 170}, {seed, pad: 14, color: C.crimson, width: 8});
  const sx = x + plan.w100 * size / 200 * .6, sy = y + size * .7, arrow = handArrow(st, st.root, [sx, sy], [(sx + tx) / 2 - 80, (sy + ty) / 2 + 60], [tx - 85, ty - 50], {color: C.ink, seed, width: 7});
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) { const fr = frame(t); w.seek(fr, 1, {step: 1, outF}); arrow.seek(fr, 7, 4, outF); ring.seek(fr, 10, 4, outF); }};
}

import {stage, wrap, measure} from '../../kit.js';
import {C, F, sheet, text, put, spring, frame, FPS, fall, hash, seedOf, handArrow, tapeStrip} from './_fx.js';

// ARROW NOTE, collage OVERLAY (top band): a torn yellow sticky note with a handwritten-style line of text slaps on with overshoot, taped at the top,
// and a dashed hand-drawn arrow whips from it to a target spot (tx, ty) that rings with a small tomato dot.
// Props: note (text, 1-3 short lines), x, y (note centre; y 270-500), tx, ty (what the arrow points at), size (px >= 44), paper ('sun'|'pink'|'cream'), life (s), seed.
export const meta = {duration: 3, live: true};
export const defaults = {note: 'look right here', x: 330, y: 400, tx: 830, ty: 540, size: 56};

const PAPER = {sun: C.sun, pink: C.pink, cream: C.paper};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), note = String(props.note ?? defaults.note), seed = props.seed ?? seedOf(note), size = Math.max(44, props.size ?? 56), o = {font: F.italic, weight: 700};
  const lines = wrap(note, size, 420, o).slice(0, 3), nw = Math.max(...lines.map(l => measure(l, size, o))), W = Math.min(560, nw + 80), H = lines.length * size * 1.15 + 70;
  const x = Math.min(1010 - W / 2, Math.max(70 + W / 2, props.x ?? 330)), y = Math.min(590 - H / 2, Math.max(250 + H / 2, props.y ?? 400)), tx = props.tx ?? 830, ty = props.ty ?? 540, tilt = -3;
  const g = st.root.append('g'); sheet(st, g, W, H, {fill: PAPER[props.paper] ?? C.sun, torn: 'b', seed: seed + 3, lift: 2});
  lines.forEach((l, i) => text(g, 0, -H / 2 + 52 + size * .3 + i * size * 1.15, l, {font: F.italic, weight: 700, size, anchor: 'middle', color: C.ink}));
  const tape = tapeStrip(st, st.root, x, y - H / 2 + 4, tilt + 3, {w: 120, h: 34, fill: C.pink});
  const p0 = [x + W / 2 - 20, y + H / 2 - 10], arrow = handArrow(st, st.root, p0, [(p0[0] + tx) / 2 - 40, Math.max(p0[1], ty) + 80], [tx - 40, ty - 10], {color: C.ink, seed, width: 7});
  const dot = st.root.append('circle').attr('r', 20).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 8);
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), tt = outF != null ? (fr - outF) / FPS : 0, f = tt > 0 ? fall(tt, .6) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) g.attr('display', 'none'); else put(g, x + f.dx, y + f.dy, tilt + a.e * 10 + (hash(fr % 3, seed) - .5), 1 + a.e * .4, f.op);
    tape.seek(fr, 3, outF); arrow.seek(fr, 5, 5, outF);
    const d = spring(fr, 10, 5), df = tt > 0 ? fall(tt, .2) : {dy: 0, op: 1};
    if (!d || df.op <= .01) dot.attr('display', 'none'); else dot.attr('display', null).attr('cx', tx).attr('cy', ty + df.dy).attr('r', 26 * (1 + d.e * .6)).attr('opacity', df.op);
  }};
}

import {stage} from '../../kit.js';
import {C, FPS, frame, planWord, makeWord, seedOf} from './_fx.js';

// STRIKE: the old word slams in, a thick teal marker scribble whips across it, the old word is knocked off the table and the
// correct word slams in bigger with overshoot. Props: from, to, y, size, swap (s when the strike lands), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {from: 'average', to: '*unfair*', y: 360, size: 105, swap: 1.1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), A = String(props.from ?? defaults.from), B = String(props.to ?? defaults.to), seed = props.seed ?? seedOf(A + B), y = props.y ?? 360, swap = Math.round((props.swap ?? 1.1) * FPS);
  const pa = planWord(A, {seed}), pb = planWord(B, {seed: seed + 9}), sa = Math.min(props.size ?? 105, 860 / pa.w100 * 100), sb = Math.min((props.size ?? 105) * 1.25, 900 / pb.w100 * 100);
  const wa = makeWord(st, st.root, pa, sa, {x: 540, y: y - 60, rot: -3, len: 5}), wb = makeWord(st, st.root, pb, sb, {x: 540, y: y + 105, rot: 2, len: 5});
  const W = pa.w100 * sa / 100 + 70, pen = st.root.append('path').attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 16).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const zig = [[-W / 2, -20], [W / 2, -70], [-W / 2 + 30, 10], [W / 2 + 20, -30], [-W / 2, 40], [W / 2, 0]].map(p => [540 + p[0], y - 60 + p[1] * .9]);
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), u = Math.min(1, Math.max(0, (fr - swap) / 3)), n = u * (zig.length - 1), k = Math.min(zig.length - 1, Math.floor(n));
    wa.seek(fr, 1, {step: 1, outF: swap + 5});
    const pts = zig.slice(0, k + 1); if (k < zig.length - 1) pts.push([zig[k][0] + (zig[k + 1][0] - zig[k][0]) * (n - k), zig[k][1] + (zig[k + 1][1] - zig[k][1]) * (n - k)]);
    pen.attr('d', u > 0 ? 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') : '').attr('opacity', fr > swap + 4 ? Math.max(0, .93 - (fr - swap - 4) / 4) : .93);
    wb.seek(fr, swap + 4, {step: 1, outF});
  }};
}

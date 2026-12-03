import {stage} from '../../kit.js';
import {C, spring, frame, FPS, fall, hash, planWord, makeWord, seedOf} from './_fx.js';

// UNDERLINE, collage OVERLAY (top band, default y 400): a ransom-note word slams in, then a chunky marker stroke sweeps left to right under it,
// overshoots the end of the word and snaps back, with a thinner second pass retracing it. Shaken off at life.
// Props: word (use *stars* to mark scraps that print in tomato), x, y (centre of the word), size (glyph px), color (marker, default tomato), life (s), seed.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'this part', x: 540, y: 400, size: 120};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), raw = String(props.word ?? defaults.word), seed = props.seed ?? seedOf(raw), color = props.color ?? C.crimson;
  const plan = planWord(raw, {seed, avoid: ['teal', 'deep'], rotMax: 6}), size = Math.min(props.size ?? 120, 900 / plan.w100 * 100), W = plan.w100 * size / 100;
  const x = props.x ?? 540, y = Math.min(540, Math.max(300, props.y ?? 400)), uy = y + size * .62;
  const pen = st.root.insert('path', ':first-child').attr('fill', 'none').attr('stroke', color).attr('stroke-width', Math.max(18, size * .2)).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('opacity', .94);
  const pen2 = st.root.append('path').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 7).attr('stroke-linecap', 'round');
  const word = makeWord(st, st.root, plan, size, {x, y, rot: -2, len: 5});
  const xa = Math.max(78, x - W / 2 - 24), xb = Math.min(1002, x + W / 2 + 24), N = 28;
  const line = (p, off, dir) => { const pts = []; for (let i = 0; i <= N * 1.2; i++) { const u = i / N; if (u > p) break; const xx = dir > 0 ? xa + (xb - xa) * u : xb - (xb - xa) * u; pts.push([xx, uy + off + Math.sin(u * 5 + seed) * 5 + (u - .5) * -12]); } return pts.length > 1 ? 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') : ''; };
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t); word.seek(fr, 1, {step: 1, outF});
    const a = spring(fr, 6, 5), b = spring(fr, 10, 4), tt = outF != null ? (fr - outF) / FPS : 0, f = tt > 0 ? fall(tt, .5) : {dy: 0, op: 1, dx: 0, r: 0};
    const jy = (hash(fr % 3, seed) - .5) * 3;
    pen.attr('d', a ? line(1 - a.e, jy, 1) : '').attr('opacity', f.op * .94).attr('transform', `translate(${f.dx.toFixed(1)} ${f.dy.toFixed(1)}) rotate(${(f.r * .3).toFixed(2)} ${x} ${uy})`);
    pen2.attr('d', b ? line(Math.min(1, b.u), 22, -1) : '').attr('opacity', f.op).attr('transform', `translate(${f.dx.toFixed(1)} ${f.dy.toFixed(1)})`);
  }};
}

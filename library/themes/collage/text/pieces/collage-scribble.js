import {stage} from '../../kit.js';
import {C, hash, spring, frame, FPS, fall, planWord, makeWord, seedOf, paperDefs} from './_fx.js';

// SCRIBBLE, collage (OVERLAY top band, see-through): a rough hand-drawn tomato scribble is scrubbed back and forth, stroke by stroke
// (stepped at 12 fps, overshooting both ends like a real marker), then a ransom-note word slams on top of it. Both are shaken off at life.
// Props: word, x (centre), y (centre, 232-600), size (letter size), life (s), seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {word: 'Important', x: 540, y: 340, size: 130};

const f1 = n => (+n).toFixed(1);
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), word = String(props.word ?? defaults.word), seed = props.seed ?? seedOf(word), x = props.x ?? 540, y = props.y ?? 340;
  const plan = planWord(word, {seed, avoid: ['teal', 'deep']}), size = Math.max(48, Math.min(props.size ?? 130, 860 / plan.w100 * 100)), W = plan.w100 * size / 100;
  const sc = st.root.append('g'), path = sc.append('path').attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', size * .3).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('opacity', .95);
  const word_ = makeWord(st, st.root, plan, size, {x, y, rot: -2, len: 5});
  const N = 7, hh = size * .9, pts = [];
  for (let i = 0; i <= N * 2 - 1; i++) { const row = Math.floor(i / 2), left = (i % 2 === 0) !== (row % 2 === 1); const over = 18 + hash(i, seed) * 34;
    pts.push([x + (left ? -1 : 1) * (W / 2 + over), y - hh / 2 + (row + (i % 2)) / N * hh + (hash(i + 30, seed) - .5) * 10]); }
  const life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS);
  return {seek(t) {
    const fr = frame(t), tt = (fr - outF) / FPS, f = tt > 0 ? fall(tt, .5) : {dx: 0, dy: 0, r: 0, op: 1}, q = Math.min(1, Math.max(0, (fr - 1) / 7)) * (pts.length - 1);
    if (fr < 1 || f.op <= .01) sc.attr('display', 'none');
    else {
      const k = Math.floor(q), part = [...pts.slice(0, k + 1)]; if (k < pts.length - 1) { const a = pts[k], b = pts[k + 1], u = q - k; part.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
      path.attr('d', 'M' + part.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L'));
      const e = spring(fr, 8, 5), jit = (hash(fr % 3, seed + 5) - .5) * 4;
      sc.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(f.dx + jit)} ${f1(f.dy)}) rotate(${(f.r + (e ? e.e * 1.5 : 0)).toFixed(2)} ${x} ${y}) translate(${x} ${y}) scale(${(1 + (e ? e.e * .05 : 0)).toFixed(3)} ${(1 + (e ? e.e * .12 : 0)).toFixed(3)}) translate(${-x} ${-y})`);
    }
    word_.g.attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('display', f.op <= .01 ? 'none' : null);
    word_.seek(fr, 4, {step: 1, outF});
  }};
}

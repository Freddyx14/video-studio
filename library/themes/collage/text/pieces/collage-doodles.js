import {stage} from '../../kit.js';
import {C, hash, paperDefs, frame, FPS, fall, stick} from './_fx.js';

// DOODLES, collage (OVERLAY top band, see-through): a row of four hand-drawn dashed doodles (star, lightning bolt, spiral, heart) on paper
// stickers pops in one after another with an elastic overshoot, wobbles at 12 fps, and is shaken off at life.
// Props: y (centre, 232-600, default 370), life (s), seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {y: 370, seed: 2};

const f1 = n => (+n).toFixed(1);
const P = pts => 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L');
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), y = props.y ?? 370, seed = props.seed ?? 2, J = (k, a = 5) => (hash(k, seed) - .5) * a;
  const star = P([...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 36 : 78; return [Math.cos(a) * r + J(i), Math.sin(a) * r + J(i + 9)]; })) + 'Z';
  const bolt = P([[14, -86], [-46, 8], [-6, 8], [-24, 86], [48, -24], [8, -24]].map((p, i) => [p[0] + J(i + 20), p[1] + J(i + 30)])) + 'Z';
  const spiral = P([...Array(80)].map((_, i) => { const a = i / 79 * Math.PI * 7, r = 6 + i / 79 * 66; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  const heart = P([...Array(48)].map((_, i) => { const t = i / 48 * Math.PI * 2; return [16 * Math.pow(Math.sin(t), 3) * 4.6, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 4.6 + 6]; })) + 'Z';
  const defs = [[star, C.sun, C.ink], [bolt, C.sun, C.ink], [spiral, null, C.sky], [heart, C.pink, C.crimson]];
  const life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS), xs = [165, 387, 623, 855];
  const items = defs.map(([d, fill, ink], i) => {
    const g = st.root.append('g').attr('filter', pp.lift1), b = g.append('g');
    b.append('path').attr('d', d).attr('fill', fill ?? 'none').attr('stroke', C.card).attr('stroke-width', fill ? 18 : 24).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    if (fill) b.append('path').attr('d', d).attr('fill', fill);
    b.append('path').attr('d', d).attr('fill', 'none').attr('stroke', ink).attr('stroke-width', 7).attr('stroke-dasharray', '17 12').attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    return {g, x: xs[i], rot: (hash(i, seed + 7) - .5) * 16, i};
  });
  return {seek(t) {
    const fr = frame(t);
    items.forEach(({g, x, rot, i}) => {
      const p = stick(fr, 1 + i * 3, 6); if (!p) { g.attr('display', 'none'); return; }
      const ft = (fr - outF - i) / FPS, f = ft > 0 ? fall(ft, hash(i, seed + 3)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (f.op <= .01) { g.attr('display', 'none'); return; }
      const pose = (fr + i) % 3, w = (hash(pose, i + 90) - .5) * 5;
      g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(x + f.dx)} ${f1(y + f.dy + (hash(pose, i + 80) - .5) * 5)}) rotate(${(rot + w + p.rot * 2 + f.r).toFixed(2)}) scale(${(p.sc * 1.1).toFixed(3)})`);
    });
  }};
}

import {stage} from '../../kit.js';
import {C, hash, tornPath, paperDefs, frame, FPS, fall, stick} from './_fx.js';

// CORNER SCRAPS, collage (OVERLAY, see-through): two clusters of small cut paper shapes (star, arrow, triangle, disc, diamond, torn bar)
// pop in at the top left and top right corners of the frame (y 232-520, never near the speaker's face), overshoot, then jitter at 12 fps like
// stop-motion, and are shaken off at the end.
// Props: life (s), seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {seed: 4};

const PAL = [C.crimson, C.sun, C.sky, C.pink, C.paper, C.clay];
const f1 = n => (+n).toFixed(1);
const poly = pts => 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
function shape(kind, r, s) {
  const j = (k, a = .09) => 1 + (hash(k, s) - .5) * 2 * a;
  if (kind === 'star') return poly([...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? .46 : 1) * r * j(i); return [Math.cos(a) * rr, Math.sin(a) * rr]; }));
  if (kind === 'arrow') return poly([[-r, -r * .26], [r * .1, -r * .26], [r * .1, -r * .62], [r, 0], [r * .1, r * .62], [r * .1, r * .26], [-r, r * .26]].map(p => [p[0] * j(p[0] + 3), p[1] * j(p[1] + 5)]));
  if (kind === 'tri') return poly([0, 1, 2].map(i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 3, rr = r * 1.05 * j(i + 9); return [Math.cos(a) * rr, Math.sin(a) * rr]; }));
  if (kind === 'disc') return poly([...Array(11)].map((_, i) => { const a = i / 11 * Math.PI * 2, rr = r * .86 * j(i + 20, .06); return [Math.cos(a) * rr, Math.sin(a) * rr]; }));
  if (kind === 'diamond') return poly([[0, -r * 1.05], [r * .72, 0], [0, r * 1.05], [-r * .72, 0]].map(p => [p[0] * j(p[1] + 7), p[1] * j(p[0] + 8)]));
  return tornPath(-r * 1.1, -r * .3, r * 2.2, r * .6, {seed: s, amp: 2.4, step: 9});
}
const KINDS = ['star', 'arrow', 'tri', 'disc', 'diamond', 'bar'];
const SPOTS = [[0, 0, 1], [-84, -78, .72], [92, -62, .62], [-70, 86, .66], [78, 84, .8], [-4, -108, .5]];

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), seed = props.seed ?? 4, life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS), items = [];
  [[170, 390, 1], [910, 390, -1]].forEach(([cx, cy, side], c) => SPOTS.forEach(([ox, oy, sz], i) => {
    const s = seed * 31 + c * 7 + i, kind = KINDS[(i + c * 2) % KINDS.length], r = 80 * sz, col = PAL[(i * 2 + c + Math.floor(hash(2, s) * 3)) % PAL.length];
    const g = st.root.append('g').attr('filter', pp.lift1), body = g.append('g'), d = shape(kind, r, s);
    body.append('path').attr('d', d).attr('fill', col).attr('stroke', C.card).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
    body.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .42);
    items.push({g, x: cx + ox * side * .95, y: cy + oy, rot: (hash(3, s) - .5) * 60, s, f0: 1 + c + i * 2});
  }));
  return {seek(t) {
    const fr = frame(t);
    items.forEach(({g, x, y, rot, s, f0}, k) => {
      const p = stick(fr, f0, 6); if (!p) { g.attr('display', 'none'); return; }
      const ft = (fr - outF - (k % 5)) / FPS, f = ft > 0 ? fall(ft, hash(k, seed)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (f.op <= .01) { g.attr('display', 'none'); return; }
      const pose = (fr + k) % 3, jx = (hash(pose, s + 40) - .5) * 7, jy = (hash(pose, s + 50) - .5) * 7, jr = (hash(pose, s + 60) - .5) * 8;
      g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(x + jx + f.dx)} ${f1(y + jy + f.dy)}) rotate(${(rot + jr + p.rot * 2 + f.r).toFixed(2)}) scale(${(p.sc * (1 + (p.sc - 1) * .4)).toFixed(3)})`);
    });
  }};
}

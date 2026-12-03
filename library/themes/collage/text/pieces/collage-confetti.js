import {stage} from '../../kit.js';
import {C, hash, paperDefs, frame, FPS, stick} from './_fx.js';

// CONFETTI, collage (OVERLAY, see-through): 24 cut paper confetti scraps (rectangles, triangles, discs, strips) in the brand colours burst up
// from the top band, flutter and fall in 12 fps steps, and fade out before they reach the speaker's head (they never go below y ~560).
// Fully deterministic (hash). Props: count (18-30), life (s), seed, y (burst height, default 290).
export const meta = {duration: 3, live: true};
export const defaults = {count: 24, seed: 3, y: 330};

const PAL = [C.crimson, C.sun, C.sky, C.pink, C.paper, C.clay, C.card];
const f1 = n => (+n).toFixed(1);
const poly = pts => 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const SH = [r => poly([[-r, -r * .6], [r, -r * .5], [r * .9, r * .6], [-r * .95, r * .5]]), r => poly([[0, -r], [r, r * .8], [-r * .9, r * .7]]),
  r => poly([...Array(9)].map((_, i) => [Math.cos(i / 9 * 6.283) * r * (.85 + (i % 3) * .08), Math.sin(i / 9 * 6.283) * r * (.85 + (i % 2) * .1)])), r => poly([[-r * 1.5, -r * .28], [r * 1.5, -r * .22], [r * 1.45, r * .3], [-r * 1.5, r * .24]])];

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), seed = props.seed ?? 3, n = Math.max(18, Math.min(30, props.count ?? 24)), y0 = props.y ?? 330, life = props.life ?? meta.duration, items = [];
  for (let i = 0; i < n; i++) {
    const s = seed * 53 + i, r = 24 + hash(1, s) * 16, g = st.root.append('g').attr('filter', pp.lift1), b = g.append('g'), d = SH[Math.floor(hash(2, s) * SH.length)](r);
    b.append('path').attr('d', d).attr('fill', PAL[Math.floor(hash(3, s) * PAL.length)]).attr('stroke', C.card).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
    b.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4);
    items.push({g, b, s, x0: 110 + hash(4, s) * 860, vx: (hash(5, s) - .5) * 200, vy: -(110 + hash(6, s) * 170), spin: (hash(7, s) - .5) * 900, sw: 6 + hash(8, s) * 6, f0: Math.floor(hash(9, s) * 4)});
  }
  return {seek(t) {
    const fr = frame(t), T = fr / FPS;
    items.forEach(({g, b, s, x0, vx, vy, spin, sw, f0}, i) => {
      const p = stick(fr, f0 + 1, 5); if (!p || T > life) { g.attr('display', 'none'); return; }
      const tt = Math.max(0, (fr - f0) / FPS), x = x0 + vx * tt + Math.sin(tt * sw + s) * 26, y = y0 + hash(10, s) * 40 + vy * tt + 280 * tt * tt;
      const op = Math.max(0, Math.min(1, (590 - y) / 120)) * Math.min(1, (life - T) / .3);
      if (op <= .01) { g.attr('display', 'none'); return; }
      const flip = Math.cos(tt * sw * 1.3 + s);
      g.attr('display', null).attr('opacity', op >= .999 ? null : op.toFixed(2)).attr('transform', `translate(${f1(x)} ${f1(Math.max(y, 240))}) rotate(${(spin * tt).toFixed(1)}) scale(${(p.sc * 1).toFixed(3)} ${(p.sc * (.55 + .45 * Math.abs(flip))).toFixed(3)})`);
    });
  }};
}

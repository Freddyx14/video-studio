import {stage} from '../../kit.js';
import {C, paperDefs, put, spring, frame, FPS, fall, seedOf, hash, f1} from './_fx.js';

// HEART BURST, collage OVERLAY (see-through, top band above the speaker's head, y ~ 235-590): a big tomato paper heart slams in with an elastic
// overshoot, then 7 small paper hearts and stars (tomato, sun, pink, sky) pop out of it, fly sideways and up, and tumble away
// fading out before they reach the speaker. The heart is shaken off at `life`. Props: x (540), y (400), life, seed.
export const meta = {duration: 3, live: true};
export const defaults = {x: 540, y: 400};

const HEART = 'M0 40C-60 -5 -62 -55 -30 -55C-12 -55 0 -42 0 -30C0 -42 12 -55 30 -55C62 -55 60 -5 0 40Z';
const grow = a => Math.max(0, 1 - 1.25 * a.e);
const starPath = (r, seed) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 2, rr = (i % 2 ? r * .46 : r) * (.92 + hash(i, seed) * .16); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return 'M' + p.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L') + 'Z'; };
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), x = props.x ?? 540, y = props.y ?? 400, seed = props.seed ?? 7;
  const cut = (parent, d, fill, sw = 9) => { parent.append('path').attr('d', d).attr('fill', fill).attr('stroke', C.card2).attr('stroke-width', sw).attr('stroke-linejoin', 'round'); parent.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4); };
  const big = st.root.append('g'), bi = big.append('g').attr('transform', 'scale(2.5)').attr('filter', pp.lift2); cut(bi, HEART, C.crimson, 5);
  big.append('path').attr('d', 'M-98 -70Q-120 -100 -80 -112Q-60 -112 -52 -92Q-70 -96 -98 -70Z').attr('fill', C.card2).attr('opacity', .8);
  const cols = [C.crimson, C.sun, C.pink, C.sky, C.crimson, C.sun, C.pink];
  const bits = cols.map((c, i) => { const g = st.root.append('g').attr('filter', pp.lift1), heart = i % 2 === 0, r = 52 + hash(i, seed) * 16; cut(g, heart ? HEART : starPath(r * 1.25, seed + i), c, heart ? 6 : 6);
    if (heart) g.attr('data-s', 1); const a = -Math.PI + (i + .5) / 7 * Math.PI + (hash(i, seed + 2) - .5) * .25, v = 640 + hash(i, seed + 3) * 260;
    return {g, heart, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .45 - 40, spin: (hash(i, seed + 4) - .5) * 700, s: heart ? .95 + hash(i, seed + 5) * .35 : 1}; });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null, B0 = 4;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, hash(3, seed)) : {dx: 0, dy: 0, r: 0, op: 1}, a = spring(fr, 1, 7);
    if (!a) big.attr('display', 'none'); else put(big, x + f.dx, y + f.dy, -6 + a.e * 14 + f.r, Math.max(.2, grow(a)) * (a.u < 1 ? 1 : (fr % 2 ? 1.03 : .985)), f.op);
    bits.forEach(b => {
      const tt = (fr - B0) / FPS, p = spring(fr, B0, 4); if (!p || tt > 1) { b.g.attr('display', 'none'); return; }
      const op = 1 - Math.min(1, Math.max(0, (tt - .3) / .3)); if (op <= .01) { b.g.attr('display', 'none'); return; }
      put(b.g, x + b.vx * tt, y + b.vy * tt + 700 * tt * tt, b.spin * tt, b.s * Math.max(.2, grow(p)), op);
    });
  }};
}

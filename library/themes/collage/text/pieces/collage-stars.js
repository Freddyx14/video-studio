import {stage} from '../../kit.js';
import {C, paperDefs, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, f1, tapeStrip} from './_fx.js';

// STAR RATING, collage OVERLAY (see-through, top band above the speaker's head, y ~ 280-580): five hand-cut paper stars in a row pop on one after
// another (0.17 s apart, elastic overshoot, spinning wobble). The first `rating` stars are sun yellow and tomato, the rest are pale
// kraft. A ransom-note label slams on under them with a tomato tape strip. Shaken off at `life`.
// Props: rating (1-5, default 5), label, x (540), y (row centre, 365), life, seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {rating: 5, label: 'LOVED IT'};

const grow = a => Math.max(0, 1 - 1.25 * a.e);
const starPath = (r, seed) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 2, rr = (i % 2 ? r * .47 : r) * (.94 + hash(i, seed) * .12); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return 'M' + p.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L') + 'Z'; };
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), x = props.x ?? 540, y = props.y ?? 365, rating = Math.max(0, Math.min(5, Math.round(+(props.rating ?? defaults.rating)))), label = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(label);
  const stars = [0, 1, 2, 3, 4].map(i => { const g = st.root.append('g').attr('filter', pp.lift1), on = i < rating, d = starPath(80, seed + i * 3), fill = on ? (i % 2 ? C.crimson : C.sun) : C.fog;
    g.append('path').attr('d', d).attr('fill', fill).attr('stroke', C.card2).attr('stroke-width', 9).attr('stroke-linejoin', 'round'); g.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4);
    if (!on) g.append('path').attr('d', d).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-opacity', .35).attr('stroke-width', 3).attr('stroke-dasharray', '9 8');
    return {g, i}; });
  const plan = planWord(label, {seed}), size = Math.min(96, 780 / plan.w100 * 100), ly = y + 170, word = makeWord(st, st.root, plan, size, {x, y: ly, rot: -2, len: 5});
  const tp = tapeStrip(st, st.root, x - plan.w100 * size / 200 - 20, ly - size * .6, -28, {w: 120, h: 34, fill: C.crimson}), outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t);
    stars.forEach(({g, i}) => {
      const a = spring(fr, 1 + i * 2, 6), ex = outF != null && fr > outF + i ? (fr - outF - i) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a) { g.attr('display', 'none'); return; }
      put(g, x + (i - 2) * 185 + f.dx, y + f.dy, (hash(i, seed) - .5) * 10 + a.e * 40 + f.r, Math.max(.15, grow(a)), f.op);
    });
    word.seek(fr, 1 + 5 * 2 + 1, {step: 1, outF}); tp.seek(fr, 13, outF);
  }};
}

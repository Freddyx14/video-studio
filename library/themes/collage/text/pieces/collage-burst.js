import {stage} from '../../kit.js';
import {C, paperDefs, f1, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash} from './_fx.js';

// BURST: a torn starburst of teal paper over a kraft one spins and slams in (scale overshoots to ~1.6x, spin rings out), the
// ransom-note word lands on it a beat later with its own slam, spikes keep a 12 fps jitter. Props: word, x, y, size, life, seed.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'NEW!', x: 540, y: 370, size: 110};

const star = (n, r0, r1, seed) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = (i % 2 ? r0 : r1) * (.9 + hash(i, seed) * .2); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return 'M' + p.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L') + 'Z'; };
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), raw = String(props.word ?? defaults.word), seed = props.seed ?? seedOf(raw), x = props.x ?? 540, y = props.y ?? 370, pp = paperDefs(st);
  const plan = planWord(raw, {seed, avoid: ['teal', 'deep']}), size = Math.min(props.size ?? 120, 380 / plan.w100 * 100), R = Math.max(170, plan.w100 * size / 200 + 80);
  const mk = (fill, r0, r1, sd, lift) => { const g = st.root.append('g'), d = star(13, r0, r1, sd); g.append('path').attr('d', d).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 9).attr('stroke-linejoin', 'round').attr('filter', lift); g.append('path').attr('d', d).attr('fill', fill); g.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4); return g; };
  const back = mk(C.clay, R * .72, R, seed + 1, pp.lift2), front = mk(C.crimson, R * .66, R * .88, seed + 5, pp.lift1), word = makeWord(st, st.root, plan, size, {x, y, len: 5});
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .6) : {dx: 0, dy: 0, r: 0, op: 1}, j = fr % 2 ? 1.5 : -1.5;
    const a = spring(fr, 1, 6), b = spring(fr, 3, 6);
    a ? put(back, x + f.dx, y + f.dy, -14 + (a.u < 1 ? (1 - a.u) * -150 : 0) + a.e * 40 + j + f.r, (a.u < 1 ? .15 + .85 * a.u : 1) + a.e * .3, f.op) : back.attr('display', 'none');
    b ? put(front, x + f.dx, y + f.dy, 9 + (b.u < 1 ? (1 - b.u) * 120 : 0) - b.e * 35 - j + f.r, (b.u < 1 ? .1 + .9 * b.u : 1) + b.e * .3, f.op) : front.attr('display', 'none');
    word.seek(fr, 6, {step: 1, outF});
  }};
}

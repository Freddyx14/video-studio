import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, f1} from './_fx.js';

// FOLLOW BUTTON, collage OVERLAY (see-through, top band above the speaker's head, y ~ 325-495): a torn tomato paper button spelling FOLLOW in
// ransom-note scraps slams in with overshoot, a hand-drawn cursor arrow slides in, taps it (the button squashes for one frame, short ink
// sparks fly) and it flips to a white FOLLOWING button with a sky-blue tick that springs out of the squash. Shaken off at `life`.
// Props: word (FOLLOW), done (FOLLOWING), x (540), y (410), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {word: 'FOLLOW', done: 'FOLLOWING'};

const grow = a => Math.max(0, 1 - 1.25 * a.e);
const CURSOR = 'M0 0L0 46L12 35L21 56L31 51L22 31L38 31Z';
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 410, W = 760, H = 170, seed = props.seed ?? seedOf(String(props.word ?? 'f'));
  const w1 = String(props.word ?? defaults.word), w2 = String(props.done ?? defaults.done);
  const btn = st.root.append('g'), A = btn.append('g'), B = btn.append('g');
  sheet(st, A, W, H, {fill: C.crimson, torn: 'tblr', seed: seed + 1, lift: 2}); sheet(st, B, W, H, {fill: C.card, torn: 'tblr', seed: seed + 4, lift: 2});
  const p1 = planWord(w1, {seed, avoid: ['teal', 'deep']}), p2 = planWord(w2, {seed: seed + 9, avoid: ['white', 'sky']});
  const s1 = Math.min(84, 540 / p1.w100 * 100), s2 = Math.min(84, 470 / p2.w100 * 100);
  const wa = makeWord(st, A, p1, s1, {x: 0, y: 0, rot: -1, len: 5}), wb = makeWord(st, B, p2, s2, {x: 55, y: 0, rot: 1, len: 5});
  const tick = B.append('g').attr('transform', 'translate(-300 0)'); tick.append('circle').attr('r', 46).attr('fill', C.sky).attr('stroke', C.card2).attr('stroke-width', 7);
  tick.append('path').attr('d', 'M-22 2L-6 20L24 -18').attr('fill', 'none').attr('stroke', '#FFFFFF').attr('stroke-width', 11).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const cur = st.root.append('g'), cp = cur.append('path').attr('d', CURSOR).attr('fill', C.card).attr('stroke', C.ink).attr('stroke-width', 4.5).attr('stroke-linejoin', 'round').attr('transform', 'scale(1.7)');
  void cp;
  const sparks = st.root.append('g').attr('stroke', C.ink).attr('stroke-width', 8).attr('stroke-linecap', 'round'), lines = [0, 1, 2, 3, 4, 5].map(i => sparks.append('line'));
  const tx = x + 235, ty = y + 40, outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, hash(3, seed)) : {dx: 0, dy: 0, r: 0, op: 1}, a = spring(fr, 1, 6);
    if (!a) { btn.attr('display', 'none'); cur.attr('display', 'none'); sparks.attr('display', 'none'); return; }
    const sq = fr === 13 ? [1.06, .84] : [1, 1], sc = Math.max(.3, 1 - .5 * a.e);
    btn.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(x + f.dx)} ${f1(y + f.dy)}) rotate(${(-2 + a.e * 8 + f.r).toFixed(2)}) scale(${(sc * sq[0]).toFixed(3)} ${(sc * sq[1]).toFixed(3)})`);
    const done = fr >= 14; A.attr('display', done ? 'none' : null); B.attr('display', done ? null : 'none');
    if (!done) wa.seek(fr, 3, {step: 1});
    else { const b = spring(fr, 14, 6); b && B.attr('transform', `scale(${(1 + b.e * .12).toFixed(3)} ${(1 - b.e * .22).toFixed(3)})`); wb.seek(fr, 14, {step: 1}); tick.attr('transform', `translate(-300 0) scale(${b ? grow(b).toFixed(3) : 1}) rotate(${b ? (b.e * 25).toFixed(1) : 0})`); }
    const c = spring(fr, 7, 6);
    if (!c) cur.attr('display', 'none');
    else { const press = fr === 13 || fr === 14 ? .82 : 1, lag = fr < 13 ? 1 : 0;
      cur.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(tx + f.dx + (c.u < 1 ? (1 - c.u) * 190 : 0) + c.e * 70)} ${f1(ty + f.dy + (c.u < 1 ? (1 - c.u) * 250 : 0) + c.e * 70 + lag * 0)}) rotate(${(-12 + f.r).toFixed(1)}) scale(${press})`); }
    const q = (fr - 14) / 4;
    if (q < 0 || q >= 1) sparks.attr('display', 'none');
    else { sparks.attr('display', null).attr('opacity', (1 - q).toFixed(2)).attr('transform', `translate(${f1(tx + 6 + f.dx)} ${f1(ty + 6 + f.dy)})`);
      lines.forEach((l, i) => { const an = -Math.PI * (.05 + .9 * i / 5) - .3, r0 = 50 + 22 * q, r1 = r0 + 26; l.attr('x1', f1(Math.cos(an) * r0)).attr('y1', f1(Math.sin(an) * r0)).attr('x2', f1(Math.cos(an) * r1)).attr('y2', f1(Math.sin(an) * r1)); }); }
  }};
}

import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip} from './_fx.js';

// COMMENT CARD, collage OVERLAY (see-through, lives in the clear band above the speaker's head, y ~ 240-590): a torn white paper comment card with a
// pink circle avatar scrap, the commenter's name and the comment itself in ransom-note scraps (own paper and typeface per letter),
// a tomato heart and a tape strip. The card slaps in from above with an elastic overshoot, the avatar, name, comment and heart pop on
// in turn, and the whole card is shaken off the table at `life`. A long comment wraps to two lines.
// Props: name, comment, x (centre, 540), y (centre, 410), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {name: 'Alex', comment: 'This changed everything for me'};

const HEART = 'M0 40C-60 -5 -62 -55 -30 -55C-12 -55 0 -42 0 -30C0 -42 12 -55 30 -55C62 -55 60 -5 0 40Z';
const grow = a => Math.max(0, 1 - 1.25 * a.e);
function fitRows(str, seed, maxW, size0, minS) {
  const ws = String(str).split(/\s+/).filter(Boolean); let rows = [ws.join(' ')], plans = [planWord(rows[0], {seed})], size = Math.min(size0, maxW / plans[0].w100 * 100);
  if (size < minS && ws.length > 1) { const k = Math.ceil(ws.length / 2); rows = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; plans = rows.map((r, i) => planWord(r, {seed: seed + i * 61})); size = Math.min(size0, ...plans.map(p => maxW / p.w100 * 100)); }
  return {rows, plans, size: Math.max(44, size)};
}

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 410;
  const name = String(props.name ?? defaults.name), comment = String(props.comment ?? defaults.comment), seed = props.seed ?? seedOf(name + comment);
  const cm = fitRows(comment, seed + 7, 570, 76, 54), np = planWord(name, {seed, rotMax: 5}), nSize = Math.min(52, 330 / np.w100 * 100), n = cm.rows.length, h = 150 + n * 104, L = -240, top = -h / 2 + 64;
  const g = st.root.append('g');
  sheet(st, g, 900, h, {fill: C.card, torn: 'tblr', seed: seed + 2, lift: 2});
  const av = g.append('g'); av.append('circle').attr('r', 76).attr('fill', C.card2); av.append('circle').attr('r', 68).attr('fill', C.pink);
  av.append('circle').attr('cy', -16).attr('r', 25).attr('fill', C.card); av.append('path').attr('d', 'M-48 52Q-48 12 0 12Q48 12 48 52Z').attr('fill', C.card);
  const nameW = makeWord(st, g, np, nSize, {x: L + np.w100 * nSize / 200, y: top, rot: -1, len: 5});
  const rowsW = cm.plans.map((p, i) => makeWord(st, g, p, cm.size, {x: L + p.w100 * cm.size / 200, y: top + 105 + i * 104, rot: (i ? 1 : -1) * .8, len: 5}));
  const heart = g.append('g'); heart.append('path').attr('d', HEART).attr('fill', C.crimson).attr('stroke', C.card2).attr('stroke-width', 9).attr('stroke-linejoin', 'round');
  const tp = tapeStrip(st, g, -395, -h / 2 + 8, -32, {w: 120, h: 34, fill: C.blush}), tp2 = tapeStrip(st, g, 395, -h / 2 + 8, 30, {w: 110, h: 32, fill: C.sun});
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null, tilt = (hash(1, seed) - .5) * 4;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, hash(3, seed)) : {dx: 0, dy: 0, r: 0, op: 1}, a = spring(fr, 1, 6);
    if (!a) { g.attr('display', 'none'); return; }
    put(g, x + f.dx, y + f.dy - (a.u < 1 ? (1 - a.u) * 240 : 0) - a.e * 30, tilt + a.e * 7 + f.r, Math.max(.3, 1 - .45 * a.e), f.op);
    const b = spring(fr, 4, 5); b ? put(av, -350, -h / 2 + 105, b.e * 14, grow(b)) : av.attr('display', 'none');
    nameW.seek(fr, 5, {step: 1}); rowsW.forEach((w, i) => w.seek(fr, 8 + i * 4, {step: 0, jit: 5}));
    const c = spring(fr, 9 + n * 2 + 6, 5), bt = fr % 2 ? 1.03 : .98; c ? put(heart, 385, h / 2 - 58, -8 + c.e * 20, .72 * grow(c) * (c.u < 1 ? 1 : bt)) : heart.attr('display', 'none');
    tp.seek(fr, 3); tp2.seek(fr, 4);
  }};
}

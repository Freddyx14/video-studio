import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip} from './_fx.js';
import {grain} from './_collage.js';

// POLAROID PILE, collage CUTAWAY (full frame, hides the speaker): 2-4 torn white polaroid frames with dark placeholder photos (swap for real
// pictures), a tape strip each and a caption in ransom-note scraps. They are dropped onto the table one after another from close to the
// camera (elastic overshoot, spin wobble), overlapping like a pile. Shaken off at `life`.
// Props: captions [2-4 short strings], life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {captions: ['Day one', 'The big moment', 'Almost there', 'Worth it']};

const SPOTS = {2: [[330, 800, -6], [750, 1110, 6]], 3: [[330, 640, -7], [760, 940, 6], [340, 1260, -4]], 4: [[320, 520, -7], [760, 660, 6], [330, 1130, 5], [760, 1290, -6]]};
function fitRows(str, seed, maxW, size0, minS) {
  const ws = String(str).split(/\s+/).filter(Boolean); let rows = [ws.join(' ') || ' '], plans = [planWord(rows[0], {seed})], size = Math.min(size0, maxW / plans[0].w100 * 100);
  if (size < minS && ws.length > 1) { const k = Math.ceil(ws.length / 2); rows = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; plans = rows.map((r, i) => planWord(r, {seed: seed + i * 61})); size = Math.min(size0, ...plans.map(pl => maxW / pl.w100 * 100)); }
  return {rows, plans, size: Math.max(44, size)};
}
export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), H = st.H, caps = [].concat(props.captions ?? defaults.captions).map(String).slice(0, 4), n = Math.max(2, caps.length), seed = props.seed ?? seedOf(caps.join()); grain(st);
  while (caps.length < n) caps.push('');
  const spots = SPOTS[n], dy0 = (H - 1920) / 2;
  const cards = caps.map((c, i) => {
    const g = st.root.append('g'); sheet(st, g, 480, 590, {fill: C.card, torn: 'tblr', seed: seed + i * 7, lift: 2});
    g.append('rect').attr('x', -210).attr('y', -265).attr('width', 420).attr('height', 400).attr('fill', '#2C2620');
    g.append('circle').attr('cx', -90 + hash(i, seed) * 60).attr('cy', -170).attr('r', 42).attr('fill', [C.sun, C.pink, C.sky, C.crimson][i % 4]);
    g.append('path').attr('d', 'M-210 135L-210 20L-100 -50L0 40L90 -20L210 60L210 135Z').attr('fill', [C.clay, C.crimson, C.sun, C.stone][(i + 1) % 4]).attr('opacity', .9);
    const cm = fitRows(c || ' ', seed + i * 17, 400, 66, 54), ws = cm.plans.map((pl, j) => c ? makeWord(st, g, pl, cm.size, {x: 0, y: 215 + (j - (cm.rows.length - 1) / 2) * 72, rot: (hash(j, seed + i) - .5) * 3, len: 5}) : null);
    const tp = tapeStrip(st, g, 0, -295, (hash(i, seed + 2) - .5) * 16, {w: 130, h: 36, fill: i % 2 ? C.sun : C.blush});
    return {g, ws, tp, x: spots[i][0], y: spots[i][1] + dy0, rot: spots[i][2]};
  });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t);
    cards.forEach((c, i) => {
      const f0 = 1 + i * 5, a = spring(fr, f0, 7), ex = outF != null && fr > outF + i * 2 ? (fr - outF - i * 2) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a) { c.g.attr('display', 'none'); return; }
      put(c.g, c.x + f.dx, c.y + f.dy - a.e * 110, c.rot + a.e * 16 * (i % 2 ? -1 : 1) + f.r, 1 + a.e * .38, f.op);
      c.ws.forEach(w => w?.seek(fr, f0 + 4, {step: 0, jit: 4})); c.tp.seek(fr, f0 + 3);
    });
  }};
}

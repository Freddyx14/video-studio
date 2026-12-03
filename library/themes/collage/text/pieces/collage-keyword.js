import {C, stage, hash} from '../../kit.js';
import {planWord, makeWord, frame, tapeStrip, handCircle, seedOf, FPS} from './_collage.js';

// One word slammed over footage in ransom-note scraps (own paper, typeface, tilt per letter), elastic stepped 12 fps slam,
// stop-motion boil, scraps shake off at the end. See-through; keeps the middle of the frame clear. A phrase of 2+ words may wrap to two lines.
// Props: word, x (centre), y (centre of the letters), size (letter size, shrinks to fit), life, seed, tape (false), circle (false), boil.
export const meta = {duration: 3.2, live: true};
export const defaults = {word: 'Effortless', x: 540, y: 330, size: 150, tape: false, circle: false, boil: 1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 330, wMax = 2 * Math.min(x - 70, 1010 - x) - 20;
  const raw = String(props.word ?? defaults.word), seed = props.seed ?? seedOf(raw), ws = raw.split(/\s+/).filter(Boolean);
  let rows = [raw]; const one = planWord(raw, {seed});
  if (ws.length > 1 && wMax / one.w100 * 100 < (props.size ?? 150) * .62) { const k = Math.ceil(ws.length / 2); rows = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; }
  const plans = rows.map((r, i) => planWord(r, {seed: seed + i * 61})), size = Math.min(props.size ?? 150, ...plans.map(p => wMax / p.w100 * 100)), pitch = size * 1.4;
  const words = plans.map((p, i) => makeWord(st, st.root, p, size, {x, y: y + (i - (rows.length - 1) / 2) * pitch, rot: (hash(i, seed + 3) - .5) * 4, boil: props.boil ?? 1}));
  const bw = Math.max(...words.map(w => w.w)), tp = props.tape ? [tapeStrip(st, st.root, x - bw / 2 + 6, y - size * .72, -30, {fill: C.blush, w: 100, h: 30})] : [];
  const ring = props.circle ? handCircle(st, st.root, {cx: x, cy: y, w: bw, h: size * 1.2 + (rows.length - 1) * pitch}, {seed, color: C.crimson}) : null;
  const stepF = plans[0].real.length <= 9 ? 2 : 1, life = props.life ?? meta.duration, outF = Math.round((life - .85) * FPS), arrive = words[0].arrive(stepF);
  return {seek(t) {
    const fr = frame(t); let f0 = 0;
    words.forEach(w => { w.seek(fr, f0, {step: stepF, outF}); f0 += w.arrive(stepF) - 4; });
    tp.forEach(s => s.seek(fr, arrive - 2, outF)); ring?.seek(fr, arrive + 2, 8, outF);
  }};
}

import {stage, hash} from '../../kit.js';
import {planWord, makeWord, frame, seedOf, FPS} from './_collage.js';

// A short phrase as small ransom-note scraps, word by word, near the bottom of the frame (inside x 60-1020). Each word pops in on the
// stepped 12 fps clock with a small elastic slam; the scraps boil quietly and shake off at the end. See-through.
// Props: text, start (s before the first word), y (centre of the last line, default 1560), size (letter size, shrinks to fit), every (s per word), life, seed, boil.
export const meta = {duration: 3.6, live: true};
export const defaults = {text: 'cut, paste, repeat', start: 0, y: 1560, size: 62, every: .25, boil: .8};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), words = String(props.text ?? defaults.text).split(/\s+/).filter(Boolean), seed = props.seed ?? seedOf(props.text ?? ''), maxW = 940, gap = 20;
  const plans = words.map((w, i) => planWord(w, {seed: seed + i * 37, rotMax: 7}));
  let size = props.size ?? 62, lines;
  for (;; size *= .94) {   // wrap into at most 3 lines at this size
    lines = []; let cur = [], cw = 0;
    plans.forEach((p, i) => { const w = p.w100 * size / 100; if (cur.length && cw + gap + w > maxW) { lines.push(cur); cur = []; cw = 0; } cur.push(i); cw += (cur.length > 1 ? gap : 0) + w; });
    lines.push(cur);
    if (size < 34 || (lines.length <= 3 && Math.max(...plans.map(p => p.w100 * size / 100)) <= maxW)) break;
  }
  const pitch = size * 1.5, yLast = props.y ?? 1560, placed = [];
  lines.forEach((ln, li) => {
    const tot = ln.reduce((s, i) => s + plans[i].w100 * size / 100, 0) + gap * (ln.length - 1); let cx = 540 - tot / 2;
    ln.forEach(i => { const w = plans[i].w100 * size / 100; placed.push({i, x: cx + w / 2, y: yLast - (lines.length - 1 - li) * pitch}); cx += w + gap; });
  });
  const ws = placed.map(p => makeWord(st, st.root, plans[p.i], size, {x: p.x, y: p.y, rot: (hash(p.i, seed) - .5) * 4, boil: props.boil ?? .8}));
  const every = Math.max(1, Math.round((props.every ?? .25) * FPS)), f0 = Math.round((props.start ?? 0) * FPS), life = props.life ?? meta.duration, outF = Math.round((life - .85) * FPS);
  return {seek(t) {
    const fr = frame(t);
    ws.forEach((w, j) => w.seek(fr, f0 + placed[j].i * every, {step: 0, jit: 1, outF}));
  }};
}

import {C, stage, hash} from '../../kit.js';
import {planWord, makeWord, frame, grain, tapeStrip, handCircle, handArrow, seedOf, FPS} from './_collage.js';

// RANSOM-NOTE TITLE: 1-3 lines, every letter a separate cut-out scrap (own paper, typeface, size, tilt, cut edge) that slams in on a
// stepped 12 fps clock with an elastic overshoot, then boils like stop-motion. *Marked* words are teal scraps. Optional torn tape,
// a dashed hand-drawn ring and arrow around the marked word. Holds its last state unless `life` is given (scraps then shake off).
// Props: lines [..] (*marked*), field (paper|stone|blush|ink), tape (true), circle (false), arrow (false), seed, boil (1), life.
export const meta = {duration: 4.5, live: true};
export const defaults = {lines: ['Make', 'it *loud*'], field: 'paper', tape: true, circle: false, arrow: false, boil: 1};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field ?? 'paper'}), {W, H, sq} = st; grain(st);
  const arr = [].concat(props.lines ?? defaults.lines).slice(0, 3), seed = props.seed ?? seedOf(arr.join('|'));
  const plans = arr.map((s, i) => planWord(s, {seed: seed + i * 101, avoid: st.field.dark ? ['ink'] : ['cream']}));
  const wMax = W - 2 * 84, hMax = (sq ? .78 : .62) * H, n = arr.length;
  const size = Math.min(sq ? 168 : 230, ...plans.map(p => wMax / p.w100 * 100), hMax / (n * 1.42));
  const pitch = size * 1.42, cy = H * (sq ? .5 : .47), y0 = cy - (n - 1) * pitch / 2;
  const words = plans.map((p, i) => makeWord(st, st.root, p, size, {x: W / 2 + (hash(i, seed) - .5) * 24, y: y0 + i * pitch, rot: (hash(i, seed + 8) - .5) * 3, boil: props.boil ?? 1}));
  const bw = Math.max(...words.map(w => w.w)), top = y0 - size * .7, bot = y0 + (n - 1) * pitch + size * .7;
  const tapes = props.tape === false ? [] : [tapeStrip(st, st.root, W / 2 - bw / 2 - 12, top + 4, -34, {fill: C.blush}), tapeStrip(st, st.root, W / 2 + bw / 2 + 12, bot - 4, -34, {fill: C.clay})];
  const mi = words.findIndex(w => w.plan.markedX), mw = mi >= 0 ? words[mi] : words[words.length - 1], box = mw.box(mi >= 0);
  const ring = props.circle ? handCircle(st, st.root, box, {seed, color: C.crimson}) : null;
  const arrow = props.arrow ? handArrow(st, st.root, [W / 2 - bw / 2 + 30, bot + size * .75], [W / 2 - bw / 2 + 10, bot + size * .1], [box.cx - box.w / 2 + 30, box.cy + box.h / 2 + 18], {seed, color: C.ink}) : null;
  const stepF = plans.every(p => p.real.length <= 9) ? 2 : 1;
  const starts = []; let f = 2; words.forEach(w => { starts.push(f); f += w.arrive(stepF) - 5; });
  const endF = f + 4, outF = props.life ? Math.max(6, Math.round((props.life - .85) * FPS)) : null;
  return {seek(t) {
    const fr = frame(t);
    words.forEach((w, i) => w.seek(fr, starts[i], {step: stepF, outF}));
    tapes.forEach((tp, i) => tp.seek(fr, endF - 3 + i * 2, outF));
    ring?.seek(fr, endF + 1, 8, outF); arrow?.seek(fr, endF + 5, 7, outF);
  }};
}

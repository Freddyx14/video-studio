import {stage} from '../../kit.js';
import {C, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf} from './_fx.js';

// TORN DIVIDER, collage (OVERLAY, see-through): a long torn kraft paper strip rips across the top band (default y 300) from left to
// right, overshoots its mark, a ransom-note word slams onto it, then the whole strip is shaken off. Stays inside x 70-1010, above the speaker's head.
// Props: word, y (centre, 232-600), size (letter size), life (s), seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {word: 'Chapter two', y: 330, size: 112};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), word = String(props.word ?? defaults.word), seed = props.seed ?? seedOf(word), y = props.y ?? 330;
  const plan = planWord(word, {seed, avoid: ['kraft', 'sand', 'news']}), size = Math.max(44, Math.min(props.size ?? 112, 800 / plan.w100 * 100));
  const base = st.root.append('g'), sB = strip(st, base, ' ', {size: 10, minW: 940, fill: C.clay, seed: seed + 2, padY: size * 1.5, lift: 2}), w = makeWord(st, base, plan, size, {x: 0, y: 0, len: 5});
  const life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS);
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), tt = (fr - outF) / FPS, f = tt > 0 ? fall(tt, .62) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || f.op <= .01) { base.attr('display', 'none'); return; }
    const x = 540 + a.e * 260 - (a.u < 1 ? Math.pow(1 - a.u, 3) * 1300 : 0) + f.dx;
    put(base, x, y + f.dy, -1.5 + a.e * 5 + f.r, 1, f.op);
    w.seek(fr, 4, {step: 1});
  }};
}

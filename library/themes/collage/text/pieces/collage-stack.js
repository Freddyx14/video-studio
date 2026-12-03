import {C, stage, hash} from '../../kit.js';
import {sheet} from '../../overlays/pieces/_paper.js';
import {planWord, makeWord, frame, pop, grain, tapeStrip, handCircle, handArrow, seedOf, FPS} from './_collage.js';

// 2-4 short words, each its own big ransom-note word, stacked at different tilts on a torn sand sheet over a kraft one, held with
// torn tape; dashed hand-drawn arrows lead the eye from word to word and a ring circles the *marked* (teal) word.
// Stepped 12 fps slams with elastic overshoot, boil, shake-off at `life`. Props: words [..] (*marked*), field, tape, arrows, circle, seed, boil, life.
export const meta = {duration: 5, live: true};
export const defaults = {words: ['Cut', 'paste', '*repeat*'], field: 'paper', tape: true, arrows: true, circle: true, boil: 1};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field ?? 'paper'}), {W, H, sq} = st; grain(st);
  const arr = [].concat(props.words ?? defaults.words).slice(0, 4), seed = props.seed ?? seedOf(arr.join('|')), n = arr.length;
  const plans = arr.map((s, i) => planWord(s, {seed: seed + i * 71, avoid: ['sand', 'cream']}));
  const sw = Math.min(900, W - 130), pad = 74, inner = sw - 2 * pad - 24, shMax = H - (sq ? 150 : 420);
  let sizes = plans.map((p, i) => Math.min(sq ? 190 : 260, inner * (.76 + .24 * hash(i, seed)) / p.w100 * 100));
  const rowH = s => s * 1.38; let tot = sizes.reduce((a, s) => a + rowH(s), 0); const k = Math.min(1, (shMax - 2 * pad) / tot); sizes = sizes.map(s => s * k); tot *= k;
  const sh = tot + 2 * pad, cy = H / 2 + (sq ? 0 : -30), top = cy - sh / 2;
  const kraft = st.root.append('g'), sand = st.root.append('g');
  sheet(st, kraft, sw + 34, sh + 30, {fill: C.clay, torn: 'tblr', seed: seed + 3, lift: 1, grain: .6});
  sheet(st, sand, sw, sh, {fill: C.stone, torn: 'tblr', seed: seed + 9, lift: 1, grain: .6});
  const place = (g, rot, fr, f0) => { const p = pop(fr, f0, 7); if (!p) { g.attr('display', 'none'); return; } g.attr('display', null).attr('transform', `translate(${W / 2} ${cy}) rotate(${(rot + p.rot * .3).toFixed(2)}) scale(${(1 + (p.sc - 1) * .35).toFixed(4)})`); };
  let y = top + pad; const rows = [];
  const words = plans.map((p, i) => {
    const s = sizes[i], rh = rowH(s), cyr = y + rh / 2, free = Math.max(0, inner - p.w100 * s / 100), off = (hash(i, seed + 5) - .5) * free * .9, rot = (i % 2 ? 1 : -1) * (1.6 + hash(i, seed + 6) * 2.4);
    y += rh; const w = makeWord(st, st.root, p, s, {x: W / 2 + off, y: cyr, rot, boil: props.boil ?? 1}); rows.push({cy: cyr, left: W / 2 + off - p.w100 * s / 200, right: W / 2 + off + p.w100 * s / 200, rh}); return w;
  });
  const left = W / 2 - sw / 2;
  const tapes = props.tape === false ? [] : [tapeStrip(st, st.root, left + 40, top + 14, -38, {fill: C.blush}), tapeStrip(st, st.root, left + sw - 40, top + sh - 14, -38, {fill: C.clay, w: 110})];
  const arrows = []; if (props.arrows !== false) for (let i = 0; i < n - 1; i++) {
    const a = rows[i], b = rows[i + 1], r = i % 2 === 0;
    const x0 = r ? Math.max(left + 24, a.left - 14) : Math.min(left + sw - 24, a.right + 14), x1 = r ? Math.max(left + 24, b.left - 8) : Math.min(left + sw - 24, b.right + 8);
    arrows.push(handArrow(st, st.root, [x0, a.cy + a.rh * .12], [r ? Math.max(left + 8, Math.min(x0, x1) - 26) : Math.min(left + sw - 8, Math.max(x0, x1) + 26), (a.cy + b.cy) / 2 + 8], [x1, b.cy - b.rh * .1], {seed: seed + i, color: i % 2 ? C.crimson : C.ink}));
  }
  const mi = words.findIndex(w => w.plan.markedX), ring = props.circle !== false && mi >= 0 ? handCircle(st, st.root, words[mi].box(true), {seed, color: C.crimson, pad: 20}) : null;
  const starts = []; let f = 7; words.forEach(w => { starts.push(f); f += w.arrive(2) - 4; });
  const outF = props.life ? Math.max(6, Math.round((props.life - .9) * FPS)) : null;
  return {seek(t) {
    const fr = frame(t);
    place(kraft, 2.3, fr, 0); place(sand, -1.2, fr, 2);
    if (outF != null && fr > outF) { const o = Math.max(0, 1 - (fr - outF) / FPS / .7); [kraft, sand].forEach(g => g.attr('opacity', o.toFixed(2))); }
    words.forEach((w, i) => w.seek(fr, starts[i], {step: 2, outF}));
    tapes.forEach((tp, i) => tp.seek(fr, f - 2 + i * 2, outF));
    arrows.forEach((a, i) => a.seek(fr, starts[i + 1] - 2, 6, outF)); ring?.seek(fr, f + 2, 8, outF);
  }};
}

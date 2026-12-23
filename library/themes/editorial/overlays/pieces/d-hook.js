import {C, F, stage, text, label, span, clamp, ease, RISE, POP, MAIN, hash, measure, fit} from '../../kit.js';
import {glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// Hook for th4-merlot-dense: a merlot card rolls into the top slot (above the speaker's head, y 245-645). A big gold "5" ticks up from 0 while
// "visual / power / words" rise word by word, five gold pips light one after another, an underline draws, the italic line "learn absolutely
// anything" rises under it and the light beam crosses the card. The card rolls up and away at the end. Times: seconds from the overlay start.
export const meta = {duration: 3.0, live: true};
export const defaults = {dur: 3.0, t: {n: .1, visual: .3, power: .62, words: .96, learn: 1.62, any: 1.9}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, T = {...defaults.t, ...(props.t ?? {})};
  const CX = 540, CY = 382, W = 900, H = 400, K = .72;
  const card = glass(st, st.root, W, H, {r: 56}); const g = card.g, cid = st.uid('hk'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -W / 2).attr('y', -H / 2).attr('width', W).attr('height', H).attr('rx', 56);
  const inner = g.append('g').attr('clip-path', `url(#${cid})`);
  const bg = st.defs.append('linearGradient').attr('id', `${cid}-b`).attr('x1', 0).attr('x2', 1); [[0, 0], [.5, .16], [1, 0]].forEach(([o, a]) => bg.append('stop').attr('offset', o).attr('stop-color', C.cream).attr('stop-opacity', a));
  const beam = inner.append('rect').attr('width', 200).attr('height', 700).attr('y', -350).attr('fill', `url(#${cid}-b)`);
  const big = text(inner, -300, 100, '0', {font: F.grot, weight: 900, size: 290, anchor: 'middle', color: C.accent});
  const bigRing = ring(g, C.accent, 5), bigBurst = burst(g, 12, C.glow, 5);
  const words = [['palabras', T.visual, -100, -72, C.cream, F.head], ['clave', T.power, -100, 20, C.cream, F.head], ['visuales', T.words, -100, 112, C.accent, F.italic]].map(([s, at, x, y, col, font]) => {
    const w = measure(s, 100, {font}), id = st.uid('wm'); st.defs.append('clipPath').attr('id', id).append('rect').attr('x', x - 6).attr('y', y - 92).attr('width', w + 40).attr('height', 130);
    const c = inner.append('g').attr('clip-path', `url(#${id})`), tx = text(c, x, y, s, {font, size: 100, color: col}); return {tx, at, y};
  });
  const ul = rr(inner, -100, 134, 1, 6, 3, C.accent);
  const pips = Array.from({length: 5}, (_, i) => { const n = inner.append('g'); n.append('circle').attr('r', 12).attr('fill', C.accent); xf(n, -318 + (i - 2) * 62 + 62 * 2 - 62 * 2 + 0, 215); return n; });
  const learn = text(inner, 0, 172, 'para aprender lo que quieras', {font: F.italic, size: 40, anchor: 'middle', color: C.rose});
  const sp = [0, 1, 2].map(i => twinkle(g, i ? C.rose : C.glow));
  return {seek(t) {
    const rin = RISE(span(t, 0, .42)), rout = ease(span(t, p.dur - .35, .35)), op = clamp(rin * 1.6) * (1 - rout);
    g.attr('opacity', op.toFixed(3)); xf(g, CX, CY - (1 - rin) * 150 - rout * 160, K * (.92 + .08 * rin));
    const nq = clamp(span(t, T.n, .75)); big.text(String(Math.round(5 * ease(nq)))); const hit = POP(span(t, T.n + .7, .35), 2.4); big.attr('transform', `translate(0 ${((1 - hit) * -30).toFixed(1)})`);
    bigRing.set(span(t, T.n + .75, .6), -300, 0, 100, 300); bigBurst.set(span(t, T.n + .78, .5), -300, 0, 150, 250);
    words.forEach(w => { const q = RISE(span(t, w.at, .34)); w.tx.attr('transform', `translate(0 ${((1 - q) * 130).toFixed(1)})`); });
    ul.attr('width', 380 * MAIN(span(t, T.words + .2, .5)));
    pips.forEach((n, i) => { const k = POP(span(t, T.n + .3 + i * .15, .3), 2.2); xf(n, -300 + (i - 2) * 50, 140, k); n.attr('opacity', clamp(span(t, T.n + .3 + i * .15, .05))); });
    const lq = RISE(span(t, T.learn, .4)); learn.attr('opacity', clamp(lq * 1.5)).attr('transform', `translate(0 ${((1 - lq) * 30).toFixed(1)})`);
    beam.attr('transform', `translate(${(-600 + 1500 * span(t, .2, 2.2)).toFixed(1)} 0) rotate(14)`);
    sp.forEach((s, i) => s.set(((t * .9 + i * .3) % 1), -380 + i * 380, -150 + (i % 2) * 300, 1, i * 30));
  }};
}

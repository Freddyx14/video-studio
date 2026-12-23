import {C, F, stage, text, label, span, clamp, ease, RISE, POP, MAIN, measure} from '../../kit.js';
import {glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// "First, open up chat, Claude or muse. Doesn't matter which one": a merlot card in the top slot with three app tiles (generic glyphs, no logos)
// that light up as each name is said, then an equals sign draws between them and a "works with any" chip lands with a check.
// Times: seconds from the overlay start.
export const meta = {duration: 3.45, live: true};
export const defaults = {dur: 3.45, t: {head: .2, a: .62, b: 1.15, c: 1.45, any: 1.95, chk: 2.45}};
const TILES = [['Chat', 'M-22 -14 H22 V14 H2 L-10 26 V14 H-22Z'], ['Claude', 'M0 -26 L7 -7 L26 0 L7 7 L0 26 L-7 7 L-26 0 L-7 -7Z'], ['Muse', 'M-26 12 L-12 -22 L0 4 L12 -22 L26 12']];

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, T = {...defaults.t, ...(props.t ?? {})};
  const CX = 540, CY = 382, W = 900, H = 400, K = .72, g0 = st.root.append('g');
  const card = glass(st, g0, W, H, {r: 56}); const g = card.g, cid = st.uid('op'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -W / 2).attr('y', -H / 2).attr('width', W).attr('height', H).attr('rx', 56);
  const inner = g.append('g').attr('clip-path', `url(#${cid})`);
  const bg = st.defs.append('linearGradient').attr('id', `${cid}-b`).attr('x1', 0).attr('x2', 1); [[0, 0], [.5, .14], [1, 0]].forEach(([o, a]) => bg.append('stop').attr('offset', o).attr('stop-color', C.cream).attr('stop-opacity', a));
  const beam = inner.append('rect').attr('width', 200).attr('height', 700).attr('y', -350).attr('fill', `url(#${cid}-b)`);
  label(inner, -W / 2 + 56, -H / 2 + 62, 'ABRE UN CHAT', {size: 30, color: C.rose, font: F.mono, weight: 500, track: .18}); const dline = rr(inner, -W / 2 + 56, -H / 2 + 80, 1, 4, 2, C.accent);
  const tiles = TILES.map(([name, glyph], i) => { const t = g.append('g'), x = (i - 1) * 270, bw = 232, bh = 214; const tg = glass(st, t, bw, bh, {r: 46, fill: C.wine, light: C.umber}); const gl = t.append('g'); xf(gl, 0, -28);
    gl.append('circle').attr('r', 50).attr('fill', C.cream); pathD(gl, glyph, {stroke: C.deep, sw: 7, fill: i === 1 ? C.deep : 'none'}); text(t, 0, 76, name, {font: F.head, size: 50, anchor: 'middle', color: C.cream}); const hl = rr(t, -bw / 2, -bh / 2, bw, bh, 46, 'none', {stroke: C.accent, sw: 6}).attr('opacity', 0); const h = ring(g, C.accent, 4), b = burst(g, 10, C.glow, 4); return {t, x, tg, hl, h, b, gl}; });
  const eq = [-135, 135].map(x => pathD(g, `M${x - 11} -12H${x + 11}M${x - 11} 6H${x + 11}`, {stroke: C.rose, sw: 6}));
  const anyc = glass(st, g, 470, 70, {r: 35, fill: C.accent, light: C.glow, op: 1}); text(anyc.g, 20, 14, 'cualquiera sirve', {font: F.italic, size: 44, anchor: 'middle', color: C.deep}); const ck = pathD(anyc.g, 'M-190 2 L-174 20 L-146 -16', {stroke: C.deep, sw: 8});
  const sp = [0, 1, 2].map(i => twinkle(g, i ? C.rose : C.glow));
  return {seek(t) {
    const rin = RISE(span(t, 0, .42)), rout = ease(span(t, p.dur - .35, .35)), op = clamp(rin * 1.6) * (1 - rout);
    g0.attr('opacity', op.toFixed(3)); xf(g, CX, CY - (1 - rin) * 150 - rout * 160, K * (.92 + .08 * rin)); dline.attr('width', 260 * RISE(span(t, T.head, .6)));
    tiles.forEach((tl, i) => { const at = [T.a, T.b, T.c][i], k = POP(span(t, at - .3, .45), 1.8), on = span(t, at, .2), pulse = span(t, T.any, .5);
      xf(tl.t, tl.x, -10 - 8 * Math.sin(clamp(span(t, at, .35)) * Math.PI) + (1 - k) * 60, (.4 + .6 * k) * (1 + .1 * on - .1 * span(t, at + .4, .3) * on)); tl.t.attr('opacity', clamp(k * 3)); tl.hl.attr('opacity', on * (1 - .5 * span(t, at + .5, .3)));
      tl.h.set(span(t, at, .6), tl.x, -10, 100, 220); tl.b.set(span(t, at + .02, .5), tl.x, -10, 110, 170); });
    eq.forEach((e, i) => draw(e, span(t, T.any - .1 + i * .1, .25), 120)); const ak = RISE(span(t, T.any, .45)); anyc.g.attr('opacity', clamp(ak * 1.6)); xf(anyc.g, 20 + 0, 158 + (1 - ak) * 40, .9 + .1 * ak); draw(ck, span(t, T.chk, .3), 70);
    beam.attr('transform', `translate(${(-600 + 1500 * span(t, .2, 2.6)).toFixed(1)} 0) rotate(14)`); sp.forEach((s, i) => s.set(((t * .9 + i * .3) % 1), -340 + i * 340, -160 + (i % 2) * 300, 1, i * 30));
  }};
}

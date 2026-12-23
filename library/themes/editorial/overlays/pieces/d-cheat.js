import {C, F, text, label, span, clamp, ease, RISE, POP, MAIN, hash, measure} from '../../kit.js';
import {scene, glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// Item 5 for th4-merlot-dense: "visual cheat sheet". A prompt strip types "your subject"; a cream one-pager flips up and its four blocks fill in
// (key terms chips, numbered steps, a bar chart that grows, a remember list), a "1 page" badge stamps on, gold highlighter sweeps run over the
// key lines ("the key information you need") and a check stamp closes it. Times: seconds from the overlay start.
export const meta = {duration: 7.6, live: true};
export const defaults = {num: 5, title: 'Visual cheat sheet', sub: 'VISUAL POWER WORD', dur: 7.6, expandAt: 2.0, collapseAt: 7.1,
  t: {type: 2.3, sheet: 3.3, blocks: 3.6, page: 4.05, hl: 5.5, done: 6.85}};

export function mount(el, props = defaults) {
  return scene(el, {...defaults, ...props}, (st, cg, p) => {
    const T = {...defaults.t, ...(props.t ?? {})}, SX = 540, SY = 1050, SW = 800, SH = 860;
    const bar = glass(st, cg, 880, 100, {r: 50}); label(bar.g, -400, -28, 'PEDIDO', {size: 20, color: C.rose, font: F.mono, weight: 500, track: .16});
    const ptxt = text(bar.g, -392, 22, '', {font: F.sans, weight: 600, size: 46, color: C.cream}); const caret = rr(bar.g, 0, -24, 4, 48, 2, C.cream); const PROMPT = 'Hoja resumen de cualquier tema';
    const sheet = cg.append('g'); const card = glass(st, sheet, SW, SH, {r: 44, fill: C.cream, light: C.stone, op: 1, edge: .5});
    const L = -SW / 2, Tp = -SH / 2; const ink = C.ink;
    const head = rr(card.g, L + 18, Tp + 18, SW - 36, 130, 30, C.wine); text(card.g, L + 52, Tp + 82, 'HOJA RESUMEN', {font: F.grot, weight: 900, size: 44, color: C.cream, track: .04}); text(card.g, L + 54, Tp + 126, 'tu tema, en una página', {font: F.italic, size: 38, color: C.rose});
    const badge = sheet.append('g'); rr(badge, -76, -34, 152, 68, 34, C.accent); text(badge, 0, 14, '1 PÁGINA', {font: F.grot, weight: 900, size: 32, anchor: 'middle', color: C.deep, track: .04}); const badgeB = burst(cg, 10, C.glow, 5), badgeR = ring(cg, C.accent, 4);
    const blk = (x, y, w, h, title) => { const g = card.g.append('g'); rr(g, 0, 0, w, h, 26, C.stone); text(g, 24, 46, title, {font: F.grot, weight: 900, size: 32, color: C.wine, track: .02}); xf(g, x, y); return g; };
    const BW = 372, BH = 304, X1 = L + 18, X2 = L + 18 + BW + 20, Y1 = Tp + 168, Y2 = Tp + 168 + BH + 20;
    const b1 = blk(X1, Y1, BW, BH, 'TÉRMINOS'), b2 = blk(X2, Y1, BW, BH, 'PASOS'), b3 = blk(X1, Y2, BW, BH, 'DE UN VISTAZO'), b4 = blk(X2, Y2, BW, BH, 'RECUERDA');
    const chips = [['Término 1', 24, 74, 150], ['Término 2', 188, 74, 150], ['Idea', 24, 140, 130], ['Regla', 168, 140, 90], ['Ejemplo', 24, 206, 150], ['Razón', 188, 206, 90]].map(([s, x, y, w], i) => { const g = b1.append('g'); rr(g, 0, 0, w + 20, 52, 26, i % 3 === 1 ? C.rose : i % 3 === 2 ? C.accent : C.wine); text(g, (w + 20) / 2, 36, s, {font: F.sans, weight: 700, size: 24, anchor: 'middle', color: i % 3 === 0 ? C.cream : C.deep}); xf(g, x, y); return g; });
    const steps = [0, 1, 2].map(i => { const g = b2.append('g'); g.append('circle').attr('r', 24).attr('fill', C.wine); text(g, 0, 11, String(i + 1), {font: F.grot, weight: 900, size: 28, anchor: 'middle', color: C.cream}); rr(g, 44, -12, 200 - i * 36, 14, 7, C.umber, {op: .8}); rr(g, 44, 10, 150 - i * 26, 12, 6, C.muted, {op: .8}); xf(g, 50, 98 + i * 68); return g; });
    const bars = [.45, .75, .6, .95].map((v, i) => { const r = rr(b3, 40 + i * 78, 270, 52, 10, 12, i === 3 ? C.accent : C.wine); return {r, v}; });
    const base3 = rr(b3, 24, 272, BW - 48, 3, 1.5, C.umber).attr('opacity', .6);
    const rem = [0, 1, 2].map(i => { const g = b4.append('g'); g.append('path').attr('d', sparkD(16)).attr('fill', C.accent); rr(g, 34, -10, 250 - i * 40, 16, 8, C.wine, {op: .85}); rr(g, 34, 14, 190 - i * 30, 12, 6, C.muted, {op: .8}); xf(g, 38, 96 + i * 68); return g; });
    const hls = [[b1, 14, 82, 170], [b2, 100, 90, 180], [b3, 20, 250, 332], [b4, 66, 90, 220]].map(([b, x, y, w]) => { const r = rr(b, x, y, 1, 26, 13, C.accent).attr('opacity', .55); return {r, x, y, w}; });
    const stampG = cg.append('g'); stampG.append('circle').attr('r', 78).attr('fill', C.accent).attr('stroke', C.deep).attr('stroke-width', 5); pathD(stampG, 'M-34 4 L-10 30 L38 -26', {stroke: C.deep, sw: 14}); const stampR = ring(cg, C.accent, 5), stampB = burst(cg, 12, C.glow, 5);
    const sp = [0, 1, 2].map(i => twinkle(cg, i ? C.rose : C.glow));
    return {seek(t, e, A) {
      const bq = RISE(span(t, T.type - .45, .45)) * e; bar.g.attr('opacity', clamp(bq * 2)); xf(bar.g, 540, 570 - (1 - bq) * 40, .94 + .06 * bq);
      const shown = PROMPT.slice(0, Math.round(PROMPT.length * span(t, T.type, .95))); ptxt.text(shown); caret.attr('x', -392 + measure(shown, 46, {font: F.sans, weight: 600}) + 4).attr('opacity', Math.floor(A * 2.4) % 2 ? .2 : 1);
      const sq = RISE(span(t, T.sheet, .6)) * e, fl = Math.sin(A * 1.5) * 5; sheet.attr('opacity', clamp(sq * 2)); sheet.attr('transform', `translate(${SX} ${(SY + (1 - sq) * 140 + fl).toFixed(1)}) rotate(${((1 - sq) * -6 + Math.sin(A * .8) * .7).toFixed(2)}) scale(${(.9 + .1 * sq).toFixed(4)})`);
      [b1, b2, b3, b4].forEach((b, i) => { const k = POP(span(t, T.blocks + i * .12, .4), 1.5); b.attr('opacity', clamp(span(t, T.blocks + i * .12, .1))); const bx = [X1, X2, X1, X2][i], by = [Y1, Y1, Y2, Y2][i]; xf(b, bx + (1 - k) * 0, by + (1 - k) * 30, .94 + .06 * k); });
      chips.forEach((c, i) => c.attr('opacity', RISE(span(t, T.blocks + .15 + i * .07, .3)))); steps.forEach((s, i) => s.attr('opacity', RISE(span(t, T.blocks + .3 + i * .12, .3))));
      bars.forEach((b, i) => { const g = MAIN(span(t, T.blocks + .35 + i * .1, .5)), h = 190 * b.v * g; b.r.attr('y', 270 - h).attr('height', Math.max(8, h)); }); rem.forEach((s, i) => s.attr('opacity', RISE(span(t, T.blocks + .45 + i * .12, .3))));
      const pk = POP(span(t, T.page, .4), 2.3); badge.attr('opacity', clamp(span(t, T.page, .06))); xf(badge, 270, -SH / 2 + 84, pk, 6); badgeB.set(span(t, T.page + .03, .5), SX + 270, SY - SH / 2 + 84 + fl, 50, 130); badgeR.set(span(t, T.page, .6), SX + 270, SY - SH / 2 + 84 + fl, 40, 180);
      hls.forEach((h, i) => { const q = MAIN(span(t, T.hl + i * .38, .38)); h.r.attr('width', Math.max(1, h.w * q)); });
      const dk = POP(span(t, T.done, .45), 2.2); stampG.attr('opacity', clamp(span(t, T.done, .06))); xf(stampG, SX + 280, SY + SH / 2 - 60 + fl, dk * .85, -8); stampR.set(span(t, T.done, .6), SX + 280, SY + SH / 2 - 60, 60, 220); stampB.set(span(t, T.done + .03, .55), SX + 280, SY + SH / 2 - 60, 90, 190);
      sp.forEach((s, i) => s.set(((A * .6 + i * .31) % 1), 70 + i * 440, 700 + (i % 2) * 560, 1, i * 30));
    }};
  });
}

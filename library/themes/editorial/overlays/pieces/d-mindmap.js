import {C, F, text, label, span, clamp, ease, RISE, POP, MAIN, hash, measure} from '../../kit.js';
import {scene, glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// Item 4 for th4-merlot-dense: "mind map". The prompt types "mind map of your topic"; a central node pops and six branches grow out
// of it (curve draws, node pops with its label); gold dashed links then tie neighbouring branches together ("the relationship between"),
// and every branch sprouts two small leaf nodes ("complex ideas"). The map breathes and slowly turns. Times: seconds from the overlay start.
export const meta = {duration: 6.35, live: true};
export const defaults = {num: 4, title: 'Mind map', sub: 'VISUAL POWER WORD', dur: 6.35, expandAt: 1.4, collapseAt: 5.85,
  t: {type: 1.55, center: 2.0, branch: 2.2, link: 3.55, leaf: 4.7}};
const BR = ['Causas', 'Efectos', 'Partes', 'Ejemplos', 'Vínculos', 'Por qué importa'];

export function mount(el, props = defaults) {
  return scene(el, {...defaults, ...props}, (st, cg, p) => {
    const T = {...defaults.t, ...(props.t ?? {})}, CX = 540, CY = 1040, RX = 340, RY = 335;
    const bar = glass(st, cg, 880, 100, {r: 50}); label(bar.g, -400, -28, 'PEDIDO', {size: 20, color: C.rose, font: F.mono, weight: 500, track: .16});
    const ptxt = text(bar.g, -392, 22, '', {font: F.sans, weight: 600, size: 46, color: C.cream}); const caret = rr(bar.g, 0, -24, 4, 48, 2, C.cream); const PROMPT = 'Mapa mental de tu tema';
    const orbit = cg.append('g'); orbit.append('ellipse').attr('rx', RX).attr('ry', RY).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .16).attr('stroke-width', 2).attr('stroke-dasharray', '3 16').attr('stroke-linecap', 'round');
    const nodeAt = i => { const a = -Math.PI / 2 + i * TAU / 6; return [CX + Math.cos(a) * RX, CY + Math.sin(a) * RY, a]; };
    const links = BR.map((_, i) => { const [x1, y1] = nodeAt(i), [x2, y2] = nodeAt((i + 1) % 6); const mx = CX + ((x1 + x2) / 2 - CX) * 1.28, my = CY + ((y1 + y2) / 2 - CY) * 1.28; return pathD(cg, `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, {stroke: C.accent, sw: 5}).attr('stroke-dasharray', '12 9'); });
    const cross = [[0, 3], [1, 4], [2, 5]].map(([a, b]) => { const [x1, y1] = nodeAt(a), [x2, y2] = nodeAt(b); return pathD(cg, `M${x1} ${y1} L${x2} ${y2}`, {stroke: C.rose, sw: 3, op: .8}).attr('stroke-dasharray', '6 10'); });
    const branches = BR.map((name, i) => {
      const [x, y, a] = nodeAt(i), g = cg.append('g'), curve = pathD(cg, `M${CX} ${CY} Q${CX + (x - CX) * .35 + Math.sin(a) * -60} ${CY + (y - CY) * .35 + Math.cos(a) * 60} ${x} ${y}`, {stroke: C.cream, sw: 6, op: .85});
      const w = measure(name, 40, {font: F.head}) + 64, node = glass(st, g, w, 86, {r: 43, fill: i % 2 ? C.wine : C.ink, light: C.umber}); text(node.g, 0, 13, name, {font: F.head, size: 40, anchor: 'middle', color: C.cream});
      rr(node.g, -w / 2 + 18, -6, 14, 14, 7, C.accent).attr('opacity', 0);
      const halo = ring(g, C.accent, 4); curve.lower(); const leaves0 = 0, leaves = [0, 1].map(k => { const la = a + (k ? .55 : -.55), lx = x + Math.cos(la) * 118 * (i % 3 === 0 ? .8 : 1), ly = y + Math.sin(la) * 108; const lg = cg.append('g'), lc = pathD(cg, `M${x} ${y} L${lx} ${ly}`, {stroke: C.rose, sw: 3}); lg.append('circle').attr('r', 15).attr('fill', k ? C.rose : C.accent); lg.append('circle').attr('r', 6).attr('fill', C.deep); return {lg, lc, lx, ly}; });
      return {x, y, g, curve, node, halo, leaves, w, i};
    });
    const center = cg.append('g'); const cglow = center.append('circle').attr('r', 140).attr('fill', C.accent).attr('opacity', .16); center.append('circle').attr('r', 100).attr('fill', C.accent); center.append('circle').attr('r', 100).attr('fill', 'none').attr('stroke', C.glow).attr('stroke-width', 3);
    text(center, 0, -2, 'Tu', {font: F.italic, size: 44, anchor: 'middle', color: C.deep}); text(center, 0, 44, 'tema', {font: F.head, size: 58, anchor: 'middle', color: C.deep});
    const cring = [ring(cg, C.accent, 4), ring(cg, C.glow, 3)]; const sp = [0, 1, 2].map(i => twinkle(cg, i ? C.rose : C.glow));
    return {seek(t, e, A) {
      const bq = RISE(span(t, T.type - .45, .45)) * e; bar.g.attr('opacity', clamp(bq * 2)); xf(bar.g, 540, 570 - (1 - bq) * 40, .94 + .06 * bq);
      const shown = PROMPT.slice(0, Math.round(PROMPT.length * span(t, T.type, .95))); ptxt.text(shown); caret.attr('x', -392 + measure(shown, 46, {font: F.sans, weight: 600}) + 4).attr('opacity', Math.floor(A * 2.4) % 2 ? .2 : 1);
      const rot = Math.sin(A * .35) * 2.2; orbit.attr('transform', `translate(${CX} ${CY}) rotate(${(A * 4).toFixed(1)})`).attr('opacity', RISE(span(t, T.center, .6)));
      const ck = POP(span(t, T.center, .5), 2); center.attr('opacity', clamp(span(t, T.center, .08))); xf(center, CX, CY, ck * (1 + .035 * Math.sin(A * 3))); cglow.attr('r', 130 + 22 * Math.sin(A * 3));
      cring[0].set(((A * .9) % 1.2) / 1.2 * RISE(span(t, T.center, .3)), CX, CY, 100, 250); cring[1].set(((A * .9 + .6) % 1.2) / 1.2 * RISE(span(t, T.center, .3)), CX, CY, 100, 250);
      branches.forEach((b, i) => { const at = T.branch + i * .2, k = POP(span(t, at + .12, .42), 1.9); draw(b.curve, span(t, at, .35), 700); const sway = Math.sin(A * 1.3 + i) * 5;
        b.g.attr('opacity', clamp(span(t, at + .12, .08))); xf(b.g, b.x + sway * .5, b.y + sway, k); b.halo.set(span(t, at + .12, .6), 0, 0, 40, 130);
        b.leaves.forEach((l, k2) => { const lat = T.leaf + i * .1 + k2 * .06, lk = POP(span(t, lat + .1, .4), 2); draw(l.lc, span(t, lat, .25), 160); l.lg.attr('opacity', clamp(span(t, lat + .1, .06))); xf(l.lg, l.lx + sway * .5, l.ly + sway, lk * (1 + .08 * Math.sin(A * 4 + i + k2))); }); });
      links.forEach((l, i) => { draw(l, span(t, T.link + i * .12, .45), 520).attr('stroke-dashoffset', null).attr('stroke-dasharray', null); const q = span(t, T.link + i * .12, .45); l.attr('opacity', q > 0 ? 1 : 0).attr('stroke-dasharray', q < 1 ? `${(520 * q).toFixed(0)} 900` : '12 9').attr('stroke-dashoffset', q < 1 ? 0 : -A * 24); });
      cross.forEach((l, i) => { const q = span(t, T.link + .5 + i * .18, .5); l.attr('opacity', q > 0 ? .85 : 0).attr('stroke-dasharray', q < 1 ? `${(540 * q).toFixed(0)} 900` : '6 10').attr('stroke-dashoffset', q < 1 ? 0 : A * 20); });
      sp.forEach((s, i) => s.set(((A * .6 + i * .33) % 1), 140 + i * 400, 760 + (i % 2) * 560, 1, i * 30));
    }};
  });
}

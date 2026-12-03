import {C, F, text, label, span, clamp, ease, RISE, POP, MAIN, hash} from '../../kit.js';
import {scene, glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// Item 3 for th4-merlot-dense: "exploded view". A blueprint field with a scan line; four isometric plates (base, core with a spinning gear,
// circuit board, shell) start stacked, then fly apart along one axis; leader lines draw out to name each part, a flow of gold dots runs
// up the axis ("how something works"), and numbered badges land bottom-up ("how it's built"). Times: seconds from the overlay start.
export const meta = {duration: 6.7, live: true};
export const defaults = {num: 3, title: 'Exploded view', sub: 'VISUAL POWER WORD', dur: 6.7, expandAt: 1.5, collapseAt: 6.25,
  t: {stack: 1.9, explode: 2.7, lines: 3.2, flow: 3.7, build: 5.55}};
const PARTS = [['Shell', 'the outer layer', C.cream], ['Circuit board', 'where the logic runs', C.rose], ['Core', 'the part that moves', C.accent], ['Base', 'holds it all together', C.umber]];

export function mount(el, props = defaults) {
  return scene(el, {...defaults, ...props}, (st, cg, p) => {
    const T = {...defaults.t, ...(props.t ?? {})}, CX = 390, S = 300;
    // blueprint overlay
    const bp = cg.append('g'); let d = ''; for (let i = 0; i < 12; i++) d += `M${70 + i * 80} 500V1480`; for (let j = 0; j < 13; j++) d += `M70 ${500 + j * 80}H1010`;
    const bpGrid = pathD(bp, d, {stroke: C.rose, sw: 1.2, op: .16}); const scan = rr(bp, 70, 0, 940, 6, 3, C.accent);
    const axis = pathD(cg, `M${CX} 520V1440`, {stroke: C.cream, sw: 3, op: .35}).attr('stroke-dasharray', '4 14');
    const flow = Array.from({length: 7}, () => cg.append('circle').attr('r', 7).attr('fill', C.glow));
    // plates, drawn back (base) to front (shell)
    const plates = [3, 2, 1, 0].map(k => {
      const g = cg.append('g'), [name, sub, col] = PARTS[k], lay = g.append('g').attr('transform', 'scale(1 .56) rotate(45)');
      rr(lay, -S / 2, -S / 2, S, S, 38, C.deep).attr('transform', 'translate(0 26)').attr('opacity', .8);
      rr(lay, -S / 2, -S / 2, S, S, 38, k === 3 ? C.umber : k === 2 ? C.accent : k === 1 ? C.rose : C.cream);
      rr(lay, -S / 2 + 10, -S / 2 + 10, S - 20, S - 20, 30, 'none', {stroke: k === 0 ? C.ink : C.deep, sw: 3, so: .35});
      let gear = null;
      if (k === 1) { for (let i = 0; i < 4; i++) { pathD(lay, `M${-110 + i * 18} ${-100}V${60 + i * 12}H${-30}`, {stroke: C.wine, sw: 5, op: .75}); } [[60, -70], [90, 40], [-70, 80]].forEach(([x, y]) => rr(lay, x - 26, y - 26, 52, 52, 12, C.wine)); }
      if (k === 2) { gear = lay.append('g'); const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 84 : 108; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } gear.append('path').attr('d', 'M' + pts.map(q => q.join(' ')).join('L') + 'Z').attr('fill', C.deep).attr('stroke-linejoin', 'round'); gear.append('circle').attr('r', 34).attr('fill', C.accent); }
      if (k === 0) { rr(lay, -96, -96, 192, 192, 28, C.stone); pathD(lay, 'M-60 -30H60M-60 10H30M-60 50H0', {stroke: C.umber, sw: 8, op: .7}); }
      if (k === 3) { for (let i = 0; i < 4; i++) rr(lay, -120 + i * 62, -110, 28, 220, 10, C.wine, {op: .8}); }
      return {g, k, gear, name, sub, col};
    });
    // leader lines + labels
    const labels = PARTS.map(([name, sub, col], k) => {
      const g = cg.append('g'), card = glass(st, g, 380, 112, {r: 34, fill: C.ink, light: C.wine}); xf(card.g, 0, 0);
      text(card.g, -160, -8, name, {font: F.head, size: 46, color: C.cream}); text(card.g, -160, 32, sub, {font: F.sans, weight: 500, size: 24, color: C.rose});
      const line = pathD(cg, '', {stroke: C.accent, sw: 3}).attr('stroke-dasharray', '10 8'); const dot = cg.append('circle').attr('r', 9).attr('fill', C.accent);
      const badge = cg.append('g'); badge.append('circle').attr('r', 30).attr('fill', C.accent).attr('stroke', C.deep).attr('stroke-width', 4); text(badge, 0, 14, String(4 - k), {font: F.grot, weight: 900, size: 38, anchor: 'middle', color: C.deep});
      const b = burst(cg, 9, C.glow, 4);
      return {g, line, dot, badge, b, k};
    });
    const sp = [0, 1, 2].map(i => twinkle(cg, i ? C.rose : C.glow));
    const YS = [640, 870, 1100, 1330], YSTACK = [1040, 1070, 1100, 1130]; // exploded vs stacked (shell, board, core, base)
    return {seek(t, e, A) {
      const ek = MAIN(span(t, T.explode, .75)), sk = RISE(span(t, T.stack - .45, .6)) * e;
      bp.attr('opacity', clamp(e * 2).toFixed(3)); scan.attr('y', 500 + ((A * 160) % 980)).attr('opacity', .5); axis.attr('opacity', .4 * RISE(span(t, T.explode, .5)));
      plates.forEach((pl, i) => { const k = pl.k, y = lerp(YSTACK[k], YS[k], ek) + (1 - sk) * 180, wob = Math.sin(A * 2 + k) * 4 * ek; xf(pl.g, CX, y + wob, .9 + .1 * sk); pl.g.attr('opacity', clamp(sk * 1.7).toFixed(3)); if (pl.gear) pl.gear.attr('transform', `rotate(${(A * 70).toFixed(1)})`); });
      labels.forEach((l, k) => { const at = T.lines + k * .17, q = RISE(span(t, at, .5)), y = YS[k]; l.g.attr('opacity', clamp(q * 1.6)); xf(l.g, 810 + (1 - q) * 60, y, .92 + .08 * q);
        l.line.attr('d', `M${CX + 130} ${y} H${810 - 190 - 4}`); draw(l.line, span(t, at - .05, .3), 360).attr('opacity', ek); l.dot.attr('cx', CX + 130).attr('cy', y).attr('opacity', q); xf(l.dot.attr('transform', null), 0, 0, 1);
        const bk = POP(span(t, T.build + (3 - k) * .17, .4), 2.2); l.badge.attr('opacity', clamp(span(t, T.build + (3 - k) * .17, .06))); xf(l.badge, 210, y - 30 + (1 - bk) * 10, bk); l.b.set(span(t, T.build + (3 - k) * .17 + .03, .5), 210, y - 30, 36, 90); });
      flow.forEach((f, i) => { const q = ((A * .5 + i / 7) % 1), on = RISE(span(t, T.flow, .4)) * (1 - span(t, T.build - .05, .35)); f.attr('cx', CX + Math.sin(q * 9) * 4).attr('cy', 1380 - q * 800).attr('opacity', on * Math.sin(q * Math.PI) * .95).attr('r', 5 + 6 * Math.sin(q * Math.PI)); });
      sp.forEach((s, i) => s.set(((A * .6 + i * .31) % 1), 150 + i * 120, 760 + i * 260, 1, i * 30));
    }};
  });
}

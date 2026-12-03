import {C, F, unit, label, mono, up, span, snap, glide, spring} from '../../kit.js';
import {cutaway} from './_cut.js';

// A thought blooming: a glowing centre idea, curved lines grow out of it like roots to five bubbles of different sizes, and each
// bubble sprouts two tiny seed dots; once open everything breathes. Every bubble is ONE unit (glass, index, word). Props: word,
// kicker, center, nodes (up to 6), labels, field.
export const meta = {duration: 6, live: true};
export const defaults = {word: 'HOW IT CONNECTS', kicker: 'ONE IDEA, MANY LINKS', center: 'THE BIG IDEA', nodes: ['CAUSE', 'PARTS', 'LINKS', 'EFFECT', 'NEXT'], labels: ['MIND MAP', 'ALL CONNECTED'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const k = cutaway(el, props, defaults, meta), {st, W, S, p} = k, N = p.nodes.slice(0, 6).map(up), n = N.length;
  const cx = W / 2, cy = (k.titleBottom + 1420 * S) / 2 + 20 * S, rx = 330 * S, ry = Math.min(430 * S, (1420 * S - k.titleBottom) / 2 - 90 * S);
  const sizes = [1, .86, 1.08, .8, .94, .9], links = st.root.append('g'), seeds = st.root.append('g');
  const pos = N.map((_, i) => { const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, a]; });
  const curves = pos.map(([x, y, a], i) => {
    const mx = (cx + x) / 2 - Math.sin(a) * 70 * S * (i % 2 ? 1 : -1), my = (cy + y) / 2 + Math.cos(a) * 70 * S * (i % 2 ? 1 : -1);
    return links.append('path').attr('d', `M${cx} ${cy} Q${mx} ${my} ${x} ${y}`).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-opacity', .8).attr('stroke-width', 5 * S).attr('stroke-linecap', 'round').attr('pathLength', 1).attr('stroke-dasharray', '1 1').attr('filter', 'url(#md-fx-glow)');
  });
  const sd = pos.map(([x, y, a], i) => [0, 1].map(j => { const aa = a + (j ? .5 : -.5), r = 120 * S; const sx = x + Math.cos(aa) * r, sy = y + Math.sin(aa) * r;
    const ln = seeds.append('line').attr('x1', x).attr('y1', y).attr('x2', sx).attr('y2', sy).attr('stroke', C.dim).attr('stroke-width', 3 * S).attr('stroke-linecap', 'round');
    const dot = seeds.append('circle').attr('cx', sx).attr('cy', sy).attr('r', 9 * S).attr('fill', C.accent); return {ln, dot}; }));
  const rings = [0, 1, 2].map(() => st.root.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3 * S));
  const pulses = pos.map(() => [0, 1].map(() => st.root.append('circle').attr('r', 7 * S).attr('fill', C.white).attr('filter', 'url(#md-fx-glow)')));
  const cw = 360 * S, chh = 130 * S, hub = unit(st, st.root, {x: cx - cw / 2, y: cy - chh / 2, w: cw, h: chh, r: chh / 2, from: [0, 0], tint: C.accent});
  label(hub.g, cx, cy + 11 * S, up(p.center), {size: 30 * S, anchor: 'middle', weight: 800, font: F.head, track: .08, color: C.accent});
  const bubbles = pos.map(([x, y], i) => { const bw = (230 + N[i].length * 4) * S * sizes[i], bh = 100 * S * sizes[i], u = unit(st, st.root, {x: x - bw / 2, y: y - bh / 2, w: bw, h: bh, r: bh / 2, from: [0, 0]});
    mono(u.g, x - bw / 2 + 28 * S, y + 8 * S, String(i + 1), {size: 20 * S, color: C.accent});
    label(u.g, x + 14 * S, y + 10 * S, N[i], {size: 28 * S * sizes[i], anchor: 'middle', weight: 800, font: F.head, track: .06}); return {u, x, y}; });
  return {seek(t) {
    k.head(t);
    hub.set(span(t, .25, .7), span(t, k.out + .2, .4));
    const o = t < k.out ? 1 : 1 - glide(span(t, k.out, .4)), live = glide(span(t, 3, .5));
    curves.forEach((c, i) => c.attr('stroke-dashoffset', 1 - snap(span(t, .8 + i * .38, .7))).attr('opacity', o));
    bubbles.forEach((b, i) => { b.u.set(span(t, 1.25 + i * .38, .6), span(t, k.out + i * .04, .4)) });
    rings.forEach((r, j) => { const u2 = ((t * .45 + j / 3) % 1); r.attr('r', (70 + u2 * 360) * S).attr('opacity', (1 - u2) * .35 * glide(span(t, .5, .5)) * o); });
    pulses.forEach((pr, i) => pr.forEach((q, j) => { const u2 = (t * .4 + i * .17 + j * .5) % 1, pp = curves[i].node().getPointAtLength(curves[i].node().getTotalLength() * u2); q.attr('cx', pp.x).attr('cy', pp.y).attr('opacity', Math.sin(u2 * Math.PI) * glide(span(t, 1.2 + i * .38, .5)) * o); }));
    sd.forEach((pair, i) => pair.forEach((q, j) => { const a = glide(span(t, 1.9 + i * .38 + j * .15, .5)) * o; q.ln.attr('opacity', a); const ang = (j ? .5 : -.5) + Math.sin(t * .9 + i) * .35, rr = 120 * S, bx = pos[i][0], by2 = pos[i][1], aa = pos[i][2] + ang, sx2 = bx + Math.cos(aa) * rr, sy2 = by2 + Math.sin(aa) * rr; q.ln.attr('x2', sx2).attr('y2', sy2); q.dot.attr('cx', sx2).attr('cy', sy2).attr('opacity', a).attr('r', 9 * S * (1 + .25 * Math.sin(t * 3 + i + j) * live)); }));
  }};
}

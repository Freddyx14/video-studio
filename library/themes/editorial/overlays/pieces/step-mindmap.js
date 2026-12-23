import {C, F, text, measure, span, clamp, glide, ease, POP, RISE} from '../../kit.js';
import {shell, promptBar, lerp} from './_scene.js';

// Step 4, "mapa mental": the keyword is typed, a gold centre node pops in ("see"), five idea branches grow out of it ("relationship"), dashed
// cross-links draw between the ideas ("between"), small sub-ideas sprout ("complex"), and a ring pulse runs through the whole map ("ideas").
// Times are seconds from the overlay start.
export const meta = {duration: 6.2, live: true};
export const defaults = {num: '04', title: 'Mind map', expandAt: .9, collapseAt: 5.7, rollOut: 6.15, drift: 0,
  barAt: 1.1, typeAt: 1.3, sendAt: 2.1, centerAt: 2.5, branchAt: 3.0, branchStep: .12, linkAt: 3.8, subAt: 4.4, pulseAt: 5.0, labels: ['Cause', 'Effect', 'Link', 'Context', 'Example']};

export function mount(el, props = defaults) {
  const T = {...defaults, ...props};
  return shell(el, T, (st, cg) => {
    const bar = promptBar(st, cg, {y: 478, barAt: T.barAt, sendAt: T.sendAt, parts: [{text: 'mapa mental', at: T.typeAt, dur: .6, color: C.accent}]});
    const cx = 540, cy = 1040, R = 268, n = T.labels.length;
    const pos = T.labels.map((_, k) => { const a = -Math.PI / 2 + k / n * Math.PI * 2; return {a, x: cx + Math.cos(a) * R * 1.0, y: cy + Math.sin(a) * R * 1.0}; });
    const subs = pos.flatMap((p, k) => [-.5, .5].map(d => { const a = p.a + d * .5, r = 150; return {from: k, x: Math.min(985, Math.max(95, p.x + Math.cos(a) * r)), y: p.y + Math.sin(a) * r}; }));
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [1, 3]];
    const pw = lab => 64 + measure(lab, 40, {font: F.sans, weight: 600});
    const sp = cg.append('g'), lk = cg.append('g'), br = cg.append('g'), sn = cg.append('g');
    const spokes = pos.map(p => sp.append('path').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .6).attr('stroke-width', 5).attr('stroke-linecap', 'round'));
    const cross = links.map(() => lk.append('path').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-dasharray', '3 13').attr('stroke-linecap', 'round'));
    const subLn = subs.map(() => sp.append('path').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .4).attr('stroke-width', 3.5).attr('stroke-linecap', 'round'));
    const subN = subs.map(s => { const g = sn.append('g'); g.append('rect').attr('x', -44).attr('y', -22).attr('width', 88).attr('height', 44).attr('rx', 22).attr('fill', C.ink).attr('stroke', C.cream).attr('stroke-opacity', .38).attr('stroke-width', 1.5); g.append('rect').attr('x', -22).attr('y', -5).attr('width', 44).attr('height', 10).attr('rx', 5).attr('fill', C.cream).attr('fill-opacity', .4); return g; });
    const nodes = pos.map((p, k) => { const g = br.append('g'), w = pw(T.labels[k]); g.append('rect').attr('x', -w / 2).attr('y', -38).attr('width', w).attr('height', 76).attr('rx', 38).attr('fill', C.ink).attr('stroke', C.cream).attr('stroke-opacity', .5).attr('stroke-width', 2).attr('filter', st.url('lift'));
      g.append('circle').attr('cx', -w / 2 + 28).attr('r', 7).attr('fill', k % 2 ? C.rose : C.cream);
      text(g, 12, 13, T.labels[k], {font: F.sans, size: 40, weight: 600, color: C.cream, anchor: 'middle'}); return g; });
    const ring = cg.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', 'none').attr('stroke', C.glow).attr('stroke-width', 6);
    const hub = cg.append('g'), glo = st.defs.append('radialGradient').attr('id', `${st.id}-hub`); [[0, C.glow], [1, C.accent]].forEach(([o, c]) => glo.append('stop').attr('offset', o).attr('stop-color', c));
    const halo = hub.append('circle').attr('r', 120).attr('fill', C.accent).attr('fill-opacity', .16);
    hub.append('circle').attr('r', 92).attr('fill', `url(#${st.id}-hub)`).attr('filter', st.url('lift'));
    text(hub, 0, 15, 'tema', {font: F.italic, size: 54, color: C.deep, anchor: 'middle'});
    const curve = (a, b, bend = 0) => { const mx = (a.x + b.x) / 2 + (cx - (a.x + b.x) / 2) * bend, my = (a.y + b.y) / 2 + (cy - (a.y + b.y) / 2) * bend; return `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`; };
    return {seek(t) {
      bar.seek(t);
      const hq = POP(span(t, T.centerAt, .5)); hub.attr('transform', `translate(${cx} ${cy}) scale(${Math.max(0, hq).toFixed(3)})`).attr('opacity', t < T.centerAt ? 0 : 1);
      halo.attr('r', 120 + 8 * Math.sin(t * 3));
      pos.forEach((p, k) => {
        const at = T.branchAt + k * T.branchStep, gq = glide(span(t, at, .55)), nq = POP(span(t, at + .25, .4));
        const ex = lerp(cx, p.x, gq), ey = lerp(cy, p.y, gq);
        spokes[k].attr('d', `M${cx} ${cy} L${ex} ${ey}`).attr('opacity', gq > 0 ? 1 : 0);
        nodes[k].attr('transform', `translate(${p.x} ${p.y}) scale(${Math.max(0, nq).toFixed(3)})`).attr('opacity', t < at + .25 ? 0 : 1);
      });
      links.forEach(([a, b], i) => { const q = glide(span(t, T.linkAt + i * .09, .6)); const d = curve(pos[a], pos[b], .35); cross[i].attr('d', d).attr('opacity', q > 0 ? .95 : 0); const len = 600; cross[i].attr('stroke-dashoffset', (1 - q) * 80).attr('opacity', q); });
      subs.forEach((s, i) => { const at = T.subAt + (i % 2) * .1 + Math.floor(i / 2) * .07, gq = glide(span(t, at, .45)), p = pos[s.from], ex = lerp(p.x, s.x, gq), ey = lerp(p.y, s.y, gq);
        subLn[i].attr('d', `M${p.x} ${p.y} L${ex} ${ey}`).attr('opacity', gq > 0 ? 1 : 0); subN[i].attr('transform', `translate(${s.x} ${s.y}) scale(${Math.max(0, POP(span(t, at + .2, .35))).toFixed(3)})`).attr('opacity', t < at + .2 ? 0 : 1); });
      const rq = span(t, T.pulseAt, .9); ring.attr('r', 100 + 400 * ease(rq)).attr('stroke-opacity', rq > 0 && rq < 1 ? (1 - rq) * .8 : 0);
    }};
  });
}

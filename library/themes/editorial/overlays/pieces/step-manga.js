import {C, F, text, span, clamp, glide, ease, POP, RISE} from '../../kit.js';
import {shell, promptBar, skel, lerp} from './_scene.js';

// Step 1, "anime explainer": a topic and the keyword are typed into a prompt bar, the bar sends, and a MANGA PAGE rises into the scene and
// draws itself panel by panel: an anime eye in speed lines, a speech bubble on halftone, a lightbulb burst, a sound-effect strip, and a
// gold "remembered" sticker lands on the corner. All times are seconds from the overlay's start.
export const meta = {duration: 5.6, live: true};
export const defaults = {num: '01', title: 'Anime explainer', expandAt: .9, collapseAt: 5.1, rollOut: 5.55, drift: 0,
  barAt: 1.3, typeAt: 1.5, kwAt: 2.7, sendAt: 3.6, pageAt: 3.7, p1: 4.0, p2: 4.3, p3: 4.6, p4: 4.9, sticker: 5.0};

export function mount(el, props = defaults) {
  const T = {...defaults, ...props};
  return shell(el, T, (st, cg) => {
    const bar = promptBar(st, cg, {y: 478, barAt: T.barAt, sendAt: T.sendAt, parts: [{text: 'tu tema', at: T.typeAt, dur: .8}, {text: ' + explicación anime', at: T.kwAt, dur: .85, color: C.accent}]});
    const PX = 240, PY = 628, PW = 600, PH = 812, M = 26;
    const page = cg.append('g'), pageBody = page.append('rect').attr('width', PW).attr('height', PH).attr('rx', 30).attr('fill', C.cream).attr('filter', st.url('lift'));
    page.append('rect').attr('x', 1.5).attr('y', 1.5).attr('width', PW - 3).attr('height', PH - 3).attr('rx', 29).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-opacity', .2).attr('stroke-width', 3);
    const inner = page.append('g').attr('transform', `translate(${M} ${M})`);
    const defs = st.defs, panels = [];
    const panel = (x, y, w, h, i, bg) => {
      const cid = st.uid('mp'); defs.append('clipPath').attr('id', cid).append('rect').attr('width', w).attr('height', h).attr('rx', 16);
      const g = inner.append('g'), body = g.append('g').attr('transform', `translate(${x} ${y})`), content = body.append('g').attr('clip-path', `url(#${cid})`);
      content.append('rect').attr('width', w).attr('height', h).attr('fill', bg);
      const frame = body.append('rect').attr('width', w).attr('height', h).attr('rx', 16).attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 6);
      panels.push({g, x, y, w, h, i}); return content;
    };
    // P1: the eye in speed lines
    const c1 = panel(0, 0, 548, 290, 0, C.cream);
    const sp = c1.append('g').attr('transform', 'translate(274 148)');
    for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2, w = .035 + .03 * ((k * 7) % 5) / 5, r0 = 118 + (k % 3) * 10, r1 = 360;
      sp.append('path').attr('d', `M${Math.cos(a - w) * r0} ${Math.sin(a - w) * r0} L${Math.cos(a) * r1} ${Math.sin(a) * r1} L${Math.cos(a + w) * r0} ${Math.sin(a + w) * r0} Z`).attr('fill', C.deep).attr('fill-opacity', .88); }
    const eye = c1.append('g').attr('transform', 'translate(274 148)');
    const ig = st.defs.append('radialGradient').attr('id', `${st.id}-iris`); [[0, C.glow], [.45, C.rose], [.8, C.wine], [1, C.deep]].forEach(([o, c]) => ig.append('stop').attr('offset', o).attr('stop-color', c));
    const ec = st.uid('eye'); st.defs.append('clipPath').attr('id', ec).append('path').attr('d', 'M-122 4 Q0 -112 122 4 Q0 78 -122 4 Z');
    eye.append('path').attr('d', 'M-122 4 Q0 -112 122 4 Q0 78 -122 4 Z').attr('fill', C.cream);
    const iris = eye.append('g').attr('clip-path', `url(#${ec})`);
    iris.append('circle').attr('r', 64).attr('cy', -8).attr('fill', `url(#${st.id}-iris)`); iris.append('circle').attr('r', 26).attr('cy', -8).attr('fill', C.deep);
    iris.append('circle').attr('r', 15).attr('cx', -22).attr('cy', -28).attr('fill', C.cream); iris.append('circle').attr('r', 8).attr('cx', 24).attr('cy', 10).attr('fill', C.cream);
    eye.append('path').attr('d', 'M-136 8 Q0 -132 136 8').attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 14).attr('stroke-linecap', 'round');
    eye.append('path').attr('d', 'M-122 4 Q0 78 122 4').attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 5).attr('stroke-linecap', 'round');
    [[-136, 8, -164, 34], [-110, -40, -142, -52], [128, 0, 160, 18]].forEach(([a, b, c, d]) => eye.append('path').attr('d', `M${a} ${b} L${c} ${d}`).attr('stroke', C.deep).attr('stroke-width', 9).attr('stroke-linecap', 'round'));
    // P2: speech bubble on halftone
    const c2 = panel(0, 304, 266, 230, 1, C.rose);
    for (let r = 0; r < 12; r++) for (let q = 0; q < 12; q++) c2.append('circle').attr('cx', q * 24 + (r % 2) * 12).attr('cy', r * 21).attr('r', 3 + 5 * (r / 12)).attr('fill', C.wine).attr('fill-opacity', .5);
    c2.append('path').attr('d', 'M96 158 L72 214 L150 170 Z').attr('fill', C.cream).attr('stroke', C.deep).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
    c2.append('ellipse').attr('cx', 133).attr('cy', 104).attr('rx', 108).attr('ry', 66).attr('fill', C.cream).attr('stroke', C.deep).attr('stroke-width', 5);
    c2.append('path').attr('d', 'M96 156 L150 166 L150 150 Z').attr('fill', C.cream);
    text(c2, 133, 120, '¡Ya entendí!', {font: F.italic, size: 48, color: C.deep, anchor: 'middle'});
    // P3: lightbulb burst
    const c3 = panel(282, 304, 266, 230, 2, C.deep);
    const bu = c3.append('g').attr('transform', 'translate(133 108)');
    bu.append('path').attr('d', Array.from({length: 32}, (_, k) => { const a = k / 32 * Math.PI * 2, r = k % 2 ? 62 : 150; return `${k ? 'L' : 'M'}${Math.cos(a) * r} ${Math.sin(a) * r}`; }).join(' ') + ' Z').attr('fill', C.accent).attr('fill-opacity', .9);
    bu.append('circle').attr('r', 54).attr('fill', C.cream).attr('stroke', C.deep).attr('stroke-width', 6);
    bu.append('rect').attr('x', -26).attr('y', 46).attr('width', 52).attr('height', 26).attr('rx', 10).attr('fill', C.cream).attr('stroke', C.deep).attr('stroke-width', 6);
    bu.append('path').attr('d', 'M-16 12 Q0 -26 16 12 M0 -4 L0 40').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 6).attr('stroke-linecap', 'round');
    // P4: sound-effect strip
    const c4 = panel(0, 548, 548, 220, 3, C.wine);
    for (let k = 0; k < 22; k++) c4.append('rect').attr('x', k * 26 - 6).attr('y', -40).attr('width', 12).attr('height', 330).attr('transform', `rotate(18 ${k * 26} 110)`).attr('fill', C.rose).attr('fill-opacity', .13);
    const cap = c4.append('g'); cap.append('rect').attr('x', 22).attr('y', 22).attr('width', 190).attr('height', 74).attr('rx', 16).attr('fill', C.cream);
    skel(cap, 40, 42, 130, 12, C.deep, .55); skel(cap, 40, 66, 96, 12, C.deep, .4);
    text(c4, 300, 176, '¡GUAU!', {font: F.grot, weight: 900, size: 132, color: C.cream, anchor: 'middle'}).attr('transform', 'skewX(-10) translate(26 0)');
    c4.append('rect').attr('x', 214).attr('y', 192).attr('width', 170).attr('height', 8).attr('rx', 4).attr('fill', C.accent);
    // the remembered sticker
    const st1 = page.append('g'), stDisc = st1.append('circle').attr('r', 58).attr('fill', C.accent).attr('filter', st.url('lift'));
    st1.append('path').attr('d', 'M-24 2 L-7 20 L26 -18').attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 12).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    return {seek(t) {
      bar.seek(t);
      const rise = glide(span(t, T.pageAt, .75)), y = lerp(1560, PY, rise), tilt = lerp(5, -1.6, rise) + Math.sin(t * 1.6) * .35;
      page.attr('transform', `translate(${PX + PW / 2} ${y + PH / 2 + Math.sin(t * 1.3) * 3}) rotate(${tilt.toFixed(2)}) translate(${-PW / 2} ${-PH / 2})`).attr('opacity', t < T.pageAt ? 0 : 1);
      panels.forEach(({g, x, y, w, h, i}) => { const q = POP(span(t, [T.p1, T.p2, T.p3, T.p4][i], .4)); g.attr('opacity', Math.min(1, q * 2)).attr('transform', `translate(${x + w / 2} ${y + h / 2}) scale(${lerp(.82, 1, q).toFixed(3)}) translate(${-(x + w / 2)} ${-(y + h / 2)})`); });
      const s = POP(span(t, T.sticker, .45)); st1.attr('transform', `translate(${PW - 34} 52) rotate(${lerp(-24, 8, ease(span(t, T.sticker, .5)))}) scale(${Math.max(0, s).toFixed(3)})`);
    }};
  });
}

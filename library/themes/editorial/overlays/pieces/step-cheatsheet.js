import {C, F, text, span, clamp, glide, ease, POP, RISE} from '../../kit.js';
import {shell, promptBar, skel, lerp} from './_scene.js';

// Step 5, "hoja resumen visual": the keyword and a subject are typed, a one-pager rises in and fills itself: a title block, four small
// visual cards (bars, a ring, a checklist, a mini timeline) and a key-information strip that a gold highlighter sweeps ("the key
// information you need to know"), ending on a gold KEY stamp. Times are seconds from the overlay start.
export const meta = {duration: 7.2, live: true};
export const defaults = {num: '05', title: 'Visual cheat sheet', expandAt: .9, collapseAt: 6.7, rollOut: 7.15, drift: 0,
  barAt: 1.3, typeAt: 1.5, subjAt: 2.6, sendAt: 3.3, pageAt: 3.4, titleAt: 3.9, cardAt: 4.3, cardStep: .28, keyAt: 5.4, stampAt: 6.1};

export function mount(el, props = defaults) {
  const T = {...defaults, ...props};
  return shell(el, T, (st, cg) => {
    const bar = promptBar(st, cg, {y: 478, barAt: T.barAt, sendAt: T.sendAt, parts: [{text: 'hoja resumen visual', at: T.typeAt, dur: .9, color: C.accent}, {text: ' + cualquier tema', at: T.subjAt, dur: .7}]});
    const PX = 130, PY = 630, PW = 820, PH = 810;
    const page = cg.append('g');
    page.append('rect').attr('width', PW).attr('height', PH).attr('rx', 34).attr('fill', C.cream).attr('filter', st.url('lift'));
    const title = page.append('g'); title.append('rect').attr('x', 30).attr('y', 30).attr('width', PW - 60).attr('height', 120).attr('rx', 24).attr('fill', C.ink);
    skel(title, 60, 62, 330, 22, C.cream, .85); skel(title, 60, 100, 220, 14, C.cream, .35);
    title.append('rect').attr('x', PW - 190).attr('y', 58).attr('width', 130).attr('height', 64).attr('rx', 32).attr('fill', C.accent); text(title, PW - 125, 102, '1 PÁGINA', {font: F.grot, weight: 900, size: 22, color: C.deep, anchor: 'middle'});
    const cw = 360, ch = 190, cards = [[30, 170], [PW - 30 - cw, 170], [30, 380], [PW - 30 - cw, 380]].map(([x, y], i) => {
      const g = page.append('g'), b = g.append('g').attr('transform', `translate(${x} ${y})`);
      b.append('rect').attr('width', cw).attr('height', ch).attr('rx', 26).attr('fill', C.stone); b.append('rect').attr('x', .75).attr('y', .75).attr('width', cw - 1.5).attr('height', ch - 1.5).attr('rx', 25).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-opacity', .16).attr('stroke-width', 1.5);
      skel(b, 26, 24, 130, 14, C.deep, .55);
      const ink = C.ink;
      if (i === 0) [[.45, C.rose], [.8, C.accent], [.6, C.wine], [.95, C.ink]].forEach(([h, c], k) => b.append('rect').attr('x', 36 + k * 78).attr('y', ch - 26 - 100 * h).attr('width', 56).attr('height', 100 * h).attr('rx', 14).attr('fill', c));
      if (i === 1) { b.append('circle').attr('cx', cw / 2).attr('cy', 110).attr('r', 52).attr('fill', 'none').attr('stroke', C.fog).attr('stroke-width', 24); b.append('circle').attr('cx', cw / 2).attr('cy', 110).attr('r', 52).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 24).attr('stroke-linecap', 'round').attr('stroke-dasharray', '210 400').attr('transform', `rotate(-90 ${cw / 2} 110)`); b.append('circle').attr('cx', cw / 2).attr('cy', 110).attr('r', 52).attr('fill', 'none').attr('stroke', C.wine).attr('stroke-width', 24).attr('stroke-dasharray', '90 400').attr('transform', `rotate(60 ${cw / 2} 110)`); }
      if (i === 2) [0, 1, 2].forEach(k => { b.append('rect').attr('x', 28).attr('y', 58 + k * 42).attr('width', 30).attr('height', 30).attr('rx', 9).attr('fill', k < 2 ? C.accent : 'none').attr('stroke', C.ink).attr('stroke-opacity', .5).attr('stroke-width', 2.5); if (k < 2) b.append('path').attr('d', `M${36} ${73 + k * 42} L${42} ${79 + k * 42} L${51} ${66 + k * 42}`).attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 4).attr('stroke-linecap', 'round'); skel(b, 76, 66 + k * 42, 190 - k * 40, 12, C.deep, .45); });
      if (i === 3) { b.append('rect').attr('x', 40).attr('y', 118).attr('width', cw - 80).attr('height', 6).attr('rx', 3).attr('fill', C.ink).attr('fill-opacity', .4); [0, 1, 2, 3].forEach(k => b.append('circle').attr('cx', 56 + k * 82).attr('cy', 121).attr('r', 14).attr('fill', k === 2 ? C.accent : C.wine)); }
      return {g, b, x, y};
    });
    const key = page.append('g'), kx = 30, ky = 590, kw = PW - 60, kh = 190;
    key.append('rect').attr('x', kx).attr('y', ky).attr('width', kw).attr('height', kh).attr('rx', 28).attr('fill', C.rose).attr('fill-opacity', .22);
    const hi = key.append('rect').attr('x', kx).attr('y', ky).attr('height', kh).attr('rx', 28).attr('fill', C.accent).attr('fill-opacity', .85);
    [[0, 340], [1, 520], [2, 260]].forEach(([k, w]) => skel(key, kx + 34, ky + 42 + k * 50, w, 16, C.deep, .75));
    const stamp = page.append('g'); stamp.append('rect').attr('x', -92).attr('y', -46).attr('width', 184).attr('height', 92).attr('rx', 26).attr('fill', C.deep).attr('stroke', C.glow).attr('stroke-width', 4).attr('filter', st.url('lift')); text(stamp, 0, 24, 'CLAVE', {font: F.grot, weight: 900, size: 68, color: C.glow, anchor: 'middle'});
    return {seek(t) {
      bar.seek(t);
      const rise = glide(span(t, T.pageAt, .8));
      page.attr('transform', `translate(${PX + PW / 2} ${lerp(1600, PY, rise) + PH / 2 + Math.sin(t * 1.4) * 3}) rotate(${(lerp(-4, 0, rise) + Math.sin(t * 1.1) * .3).toFixed(2)}) translate(${-PW / 2} ${-PH / 2})`).attr('opacity', t < T.pageAt ? 0 : 1);
      const tq = glide(span(t, T.titleAt, .5)); title.attr('opacity', tq).attr('transform', `translate(0 ${lerp(-24, 0, tq)})`);
      cards.forEach((c, i) => { const q = POP(span(t, T.cardAt + i * T.cardStep, .45)); c.g.attr('opacity', Math.min(1, q * 2)); c.b.attr('transform', `translate(${c.x + cw / 2} ${c.y + ch / 2}) scale(${Math.max(0, lerp(.8, 1, q)).toFixed(3)}) translate(${-cw / 2} ${-ch / 2})`); });
      const kq = glide(span(t, T.keyAt, .45)); key.attr('opacity', kq);
      hi.attr('width', kw * ease(span(t, T.keyAt + .35, .75)));
      const sq = POP(span(t, T.stampAt, .45)); stamp.attr('transform', `translate(${PW - 150} ${ky + kh - 8}) rotate(${lerp(-18, -7, ease(span(t, T.stampAt, .5)))}) scale(${Math.max(0, sq).toFixed(3)})`).attr('opacity', t < T.stampAt ? 0 : 1);
    }};
  });
}

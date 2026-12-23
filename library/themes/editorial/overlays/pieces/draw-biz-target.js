import {rig, C, FINE, span, FALL, circ, dashRing, poly, rrect, ring, burst} from './_biz.js';

// Editorial plate "Fig. 4": a cream-and-ink bullseye on a stone tripod with hatched shade, one gold bull, and an arrow that flies in from
// the upper right and lands in it (cream impact ring and burst, the board dips, the shaft quivers). Leader to the outer ring; italic caption.
export const meta = {duration: 4.0, live: true};
export const defaults = {dur: 4.0};

export function mount(el, props = defaults) {
  const R = rig(el, props, defaults, {cy: 905, scale: 1.05}), {g, P, H} = R, CY = -15;
  const leg = (x0, x1, w, a) => P(g, poly([[x0 - w, 160], [x0 + w, 160], [x1 + w, 312], [x1 - w, 312]]), {fill: C.stone, a, b: a + .5, fa: a + .45, fb: a + .8});
  leg(0, -2, 11, .1); leg(-70, -170, 13, 0); leg(70, 170, 13, .05);

  const tg = g.append('g');
  P(tg, circ(0, CY + 22, 235), {fill: C.wine, a: 0, b: .6, fa: .55, fb: .9});
  [[235, C.surface], [184, C.ink], [133, C.surface], [82, C.ink], [34, C.accent]].forEach(([r, f], i) => { const a = .1 + i * .24; P(tg, circ(0, CY, r), {fill: f, a, b: a + .55, fa: a + .5, fb: a + .9, tf: `rotate(-90 0 ${CY})`}); });
  H(tg, circ(0, CY, 235), [-40, CY, 240, CY + 240], {a: 1.4, b: 2.1, gap: 9, col: C.ink, sop: .5});
  P(tg, dashRing(0, CY, 210, 44, .5), {stroke: C.ink, sw: FINE, a: 1.0, b: 1.6, sop: .6, off: null});
  P(tg, dashRing(0, CY, 158, 32, .5), {stroke: C.surface, sw: FINE, a: 1.1, b: 1.7, sop: .55, off: null});
  P(tg, dashRing(0, CY, 58, 18, .5), {stroke: C.surface, sw: FINE, a: 1.2, b: 1.7, sop: .55, off: null});
  let tk = ''; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([x, y]) => { tk += `M${x * 196} ${CY + y * 196}L${x * 226} ${CY + y * 226}`; });
  P(tg, tk, {stroke: C.ink, sw: FINE, a: 1.3, b: 1.7, off: null});

  const arr = g.append('g'), ANG = -52, u0 = [Math.cos(ANG * Math.PI / 180), Math.sin(ANG * Math.PI / 180)], TIP = [14, CY - 6], D = 520;
  const fth = s => poly([[200, -7 * s], [236, -36 * s], [262, -42 * s], [272, -30 * s], [254, -7 * s]]);
  P(arr, fth(1), {fill: C.surface, a: 1.48, b: 1.7, fa: 1.65, fb: 1.85, off: [3, 3]});
  P(arr, fth(-1), {fill: C.ink, a: 1.48, b: 1.7, fa: 1.65, fb: 1.85, off: [3, 3]});
  P(arr, rrect(0, -7, 276, 14, 7), {fill: C.stone, a: 1.45, b: 1.7, fa: 1.62, fb: 1.85, off: [3, 3]});
  P(arr, 'M70 -7l9 14M100 -7l9 14M130 -7l9 14M160 -7l9 14', {stroke: C.ink, sw: FINE, a: 1.55, b: 1.75, sop: .6, off: null});
  P(arr, 'M214 0L262 -28', {stroke: C.ink, sw: FINE, a: 1.55, b: 1.8, sop: .7, off: null});

  const ir = ring(g, C.surface, 3), bu = burst(g, 12, C.surface, 3);
  R.annotate({fig: 'Fig. 4 — Enfoque', cap: 'primero apunta, luego dispara', dot: [-165, 110], via: [[-215, 200], [-262, 200]], lab: 'Anillo exterior', anchor: 'end', bottom: 312});

  return {seek(t) {
    const u = R.frame(t), k = FALL(span(u, 1.5, .3)), tq = u - 1.8, quiver = tq > 0 ? 3.2 * Math.exp(-tq * 3.4) * Math.sin(tq * 36) : 0, dist = D * (1 - k) - (tq > 0 ? 5 * Math.exp(-tq * 10) : 0);
    arr.attr('opacity', Math.min(1, span(u, 1.46, .06) * 3).toFixed(3)).attr('transform', `translate(${(TIP[0] + u0[0] * dist).toFixed(2)} ${(TIP[1] + u0[1] * dist).toFixed(2)}) rotate(${(ANG + quiver).toFixed(2)}) scale(1.4)`);
    const dip = tq > 0 ? Math.exp(-tq * 7) * Math.sin(tq * 20) * .012 : 0;
    tg.attr('transform', `translate(0 ${CY}) scale(${(1 - dip).toFixed(4)}) translate(0 ${-CY})`);
    ir.set(span(u, 1.8, .7), TIP[0], TIP[1], 30, 150); bu.set(span(u, 1.8, .5), TIP[0], TIP[1], 30, 100);
  }};
}

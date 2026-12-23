import {rig, C, FINE, span, POP, rrect, circ, stitchRR} from './_biz.js';

// Editorial plate "Fig. 3": an umber leather wallet (cream stitching, hatched shade, ink strap), the one gold spot a snap, and an engraved
// banknote that slides up out of the pocket. Leader from the note to its label; italic caption.
export const meta = {duration: 4.0, live: true};
export const defaults = {dur: 4.0};

export function mount(el, props = defaults) {
  const R = rig(el, props, defaults, {cy: 957, scale: 1.12}), {g, P, H} = R;
  P(g, rrect(-244, -112, 488, 250, 40), {fill: C.ink, a: 0, b: .6, fa: .55, fb: .95});

  const ng = g.append('g'), wave = (x0, x1, y, amp, n = 16) => { let d = ''; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + Math.sin(i * 1.3) * amp).toFixed(1); } return d; };
  const nd = rrect(-170, -95, 340, 190, 18);
  P(ng, nd, {fill: C.surface, a: .9, b: 1.5, fa: 1.4, fb: 1.8});
  H(ng, nd, [60, -95, 170, 95], {a: 1.7, b: 2.2, gap: 8, col: C.ink, sop: .35});
  P(ng, rrect(-154, -79, 308, 158, 10), {stroke: C.ink, sw: FINE, a: 1.2, b: 1.75, sop: .8, off: null});
  P(ng, circ(0, -8, 42), {fill: C.stone, stroke: C.ink, a: 1.25, b: 1.7, fa: 1.6, fb: 1.9});
  P(ng, circ(0, -8, 29), {stroke: C.ink, sw: FINE, a: 1.5, b: 1.85, off: null});
  P(ng, 'M0 -26L12 -8L0 10L-12 -8Z', {stroke: C.ink, sw: FINE, a: 1.6, b: 1.95, off: null});
  P(ng, wave(-136, -64, -8, 7) + wave(-136, -64, 12, 7), {stroke: C.ink, sw: FINE, a: 1.4, b: 1.9, sop: .6, off: null});
  P(ng, wave(64, 136, -8, 7) + wave(64, 136, 12, 7), {stroke: C.ink, sw: FINE, a: 1.45, b: 1.95, sop: .6, off: null});
  [[-138, -62], [138, -62], [-138, 62], [138, 62]].forEach(([x, y], i) => P(ng, circ(x, y, 8), {stroke: C.ink, sw: FINE, a: 1.5 + i * .05, b: 1.8 + i * .05, off: null}));

  const FX = -250, FY = -90, FW = 500, FH = 270, fd = rrect(FX, FY, FW, FH, 44);
  P(g, fd, {fill: C.umber, a: .15, b: .95, fa: .9, fb: 1.35});
  H(g, fd, [FX, 105, FX + FW, FY + FH], {a: 1.3, b: 1.9, gap: 9, sop: .32});
  H(g, fd, [175, FY, FX + FW, FY + FH], {a: 1.4, b: 2.0, gap: 9, sop: .32});
  P(g, stitchRR(FX + 18, FY + 18, FW - 36, FH - 36, 30), {stroke: C.surface, sw: FINE, a: 1.2, b: 2.1, sop: .9, off: null});

  const sd = rrect(146, 12, 124, 64, 26);
  P(g, sd, {fill: C.ink, a: 1.3, b: 1.75, fa: 1.7, fb: 2.05});
  P(g, stitchRR(154, 20, 108, 48, 18, 10, 9), {stroke: C.surface, sw: FINE, a: 1.55, b: 2.1, sop: .85, off: null});
  P(g, circ(228, 44, 17), {fill: C.accent, a: 1.6, b: 1.95, fa: 1.95, fb: 2.3});
  P(g, circ(228, 44, 7), {stroke: C.ink, sw: FINE, a: 1.85, b: 2.15, off: null});

  const pd = rrect(-198, 98, 100, 54, 16);
  P(g, pd, {fill: C.surface, a: 1.4, b: 1.85, fa: 1.8, fb: 2.2});
  P(g, 'M-148 108L-128 125L-148 142L-168 125ZM-186 125H-174M-122 125H-110', {stroke: C.ink, sw: FINE, a: 1.8, b: 2.2, off: null});
  R.annotate({fig: 'Fig. 3 — Reserva', cap: 'algo de dinero, siempre cerca', dot: [-11, -158], via: [[-11, -266], [120, -266]], lab: 'Billete grabado', bottom: 180});

  return {seek(t) {
    const u = R.frame(t), k = POP(span(u, 1.9, .75), 1.3);
    ng.attr('transform', `translate(-10 ${(-150 + 34 * (1 - k)).toFixed(2)}) rotate(-6)`);
  }};
}

import {rig, C, FINE, rrect, poly, ring, span, ease} from './_biz.js';

// Editorial plate "Fig. 2": five cream bars climbing on an ink slab, dotted grid, hatched shade, and the one gold spot: a tapering arrow that
// rides up over them. A leader runs from a dot on the arrow to its label; an italic caption closes the plate.
export const meta = {duration: 4.0, live: true};
export const defaults = {dur: 4.0};

export function mount(el, props = defaults) {
  const R = rig(el, props, defaults, {cy: 930}), {g, P, H} = R;
  const BASE = 250, W = 74, STEP = 96, X0 = -229, HT = [90, 140, 195, 260, 335];

  let gd = ''; for (let k = 1; k <= 4; k++) for (let x = -262; x < 262; x += 28) gd += `M${x} ${BASE - 70 * k}h12`;
  P(g, gd, {stroke: C.surface, sw: FINE, a: .15, b: 1.1, sop: .35, off: null});
  P(g, `M-262 ${BASE - 6}V-110`, {stroke: C.surface, sw: FINE, a: .1, b: .6, sop: .5, off: null});
  P(g, rrect(-290, BASE, 580, 34, 17), {fill: C.ink, a: 0, b: .55, fa: .5, fb: .9});

  HT.forEach((h, i) => {
    const x = X0 + i * STEP, top = BASE - h, r = 18, a = .4 + i * .22;
    const d = `M${x} ${BASE}V${top + r}A${r} ${r} 0 0 1 ${x + r} ${top}H${x + W - r}A${r} ${r} 0 0 1 ${x + W} ${top + r}V${BASE}Z`;
    P(g, d, {fill: i === 4 ? C.stone : C.surface, a, b: a + .4, fa: a + .36, fb: a + .7});
    H(g, d, [x + W * .52, top, x + W, BASE], {a: a + .55, b: a + 1.0, gap: 8, col: C.ink, sop: .5});
    P(g, `M${x + 16} ${top + 26}H${x + W - 20}M${x + 16} ${top + 38}H${x + W - 34}`, {stroke: C.ink, sw: FINE, a: a + .5, b: a + .85, sop: .7, off: null});
  });

  // the gold arrow: a tapering ribbon along a cubic, then a head
  const Pt = [[-300, 95], [-130, 130], [90, -80], [250, -230]];
  const at = t => { const u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(k => c[0] * Pt[0][k] + c[1] * Pt[1][k] + c[2] * Pt[2][k] + c[3] * Pt[3][k]); };
  const tn = t => { const u = 1 - t, v = [0, 1].map(k => 3 * (u * u * (Pt[1][k] - Pt[0][k]) + 2 * u * t * (Pt[2][k] - Pt[1][k]) + t * t * (Pt[3][k] - Pt[2][k]))), m = Math.hypot(v[0], v[1]); return [v[0] / m, v[1] / m]; };
  const T1 = .93, N = 40, Lp = [], Rp = [];
  for (let i = 0; i <= N; i++) { const t = i / N * T1, c = at(t), [ux, uy] = tn(t), hw = 5 + 15 * Math.pow(t / T1, 1.2); Lp.push([c[0] - uy * hw, c[1] + ux * hw]); Rp.push([c[0] + uy * hw, c[1] - ux * hw]); }
  const ribbon = poly([...Lp, ...Rp.reverse()]), E = at(1), [ux, uy] = tn(1), nx = -uy, ny = ux, B = [E[0] - ux * 88, E[1] - uy * 88];
  const pts = [E, [B[0] + nx * 46, B[1] + ny * 46], [B[0] + ux * 16, B[1] + uy * 16], [B[0] - nx * 46, B[1] - ny * 46]], head = poly(pts);
  const shadeP = [E, [B[0] + ux * 16, B[1] + uy * 16], pts[1]], bx = shadeP.map(q => q[0]), by = shadeP.map(q => q[1]);
  P(g, ribbon, {fill: C.accent, a: 1.5, b: 2.3, fa: 2.1, fb: 2.5});
  H(g, ribbon, [-300, -240, 250, 140], {a: 2.2, b: 2.6, gap: 9, col: C.ink, sop: .0});
  P(g, head, {fill: C.accent, a: 2.15, b: 2.5, fa: 2.45, fb: 2.8});
  H(g, poly(shadeP), [Math.min(...bx), Math.min(...by), Math.max(...bx), Math.max(...by)], {a: 2.5, b: 2.85, gap: 7, col: C.ink, sop: .6});
  const rg1 = ring(g, C.surface, 3), dot = at(.5);
  R.annotate({fig: 'Fig. 2 — Crecimiento', cap: 'siempre hacia arriba', dot, via: [[dot[0], -215], [dot[0] - 40, -215]], lab: 'Tendencia al alza', anchor: 'end', bottom: 284});

  return {seek(t) { const u = R.frame(t); rg1.set(span(u, 2.5, .7), E[0] - ux * 10, E[1] - uy * 10, 30, 130); }};
}

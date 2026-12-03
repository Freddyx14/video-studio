import {rig, C, FINE, span, MAIN, ell} from './_biz.js';

// Editorial plate "Fig. 1": five ink-and-cream coins with a sixth (the one gold spot) tipping off the top, a loose coin, hatched shade,
// a leader to the reeded edge, and an italic caption. Outlines first, flat fills, hatching, then the labels one at a time.
export const meta = {duration: 4.0, live: true};
export const defaults = {dur: 4.0};

export function mount(el, props = defaults) {
  const R = rig(el, props, defaults, {cy: 890, scale: 1.2}), {g, P, H} = R;
  const CX = -55, TH = 34, base = 150;

  function coin(parent, cx, cy, k, a, topFill, mark) {
    const rx = 135 * k, ry = 42 * k, th = TH * k;
    const d = `M${cx - rx} ${cy}V${cy + th}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + th}V${cy}A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}Z`;
    P(parent, d, {fill: C.ink, a, b: a + .34, fa: a + .3, fb: a + .6});
    H(parent, d, [cx + rx * .3, cy, cx + rx, cy + th + ry], {a: a + .5, b: a + .9, gap: 8, sop: .4});
    let r = ''; const n = Math.round(22 * k);
    for (let i = 1; i < n; i++) { const x = cx - rx + i * 2 * rx / n, ye = cy + ry * Math.sqrt(1 - ((x - cx) / rx) ** 2); r += `M${x.toFixed(1)} ${(ye + 8 * k).toFixed(1)}V${(ye + th - 6 * k).toFixed(1)}`; }
    P(parent, r, {stroke: C.surface, sw: FINE, a: a + .2, b: a + .55, sop: .6, off: null});
    P(parent, ell(cx, cy, rx, ry), {fill: topFill, a: a + .12, b: a + .46, fa: a + .42, fb: a + .8});
    H(parent, ell(cx, cy, rx, ry), [cx, cy, cx + rx, cy + ry], {a: a + .6, b: a + 1.0, gap: 8, col: C.ink, sop: .45});
    P(parent, ell(cx, cy, rx * .72, ry * .72), {stroke: C.ink, sw: FINE, a: a + .4, b: a + .75, sop: .8, off: null});
    if (mark) P(parent, `M${cx} ${cy - ry * .42}L${cx + rx * .18} ${cy}L${cx} ${cy + ry * .42}L${cx - rx * .18} ${cy}Z`, {stroke: C.ink, sw: FINE, a: a + .5, b: a + .85, off: null});
  }

  for (let i = 0; i < 5; i++) coin(g, CX, base - i * TH, 1, i * .19, C.surface, i === 4);
  coin(g, 218, 172, .66, .95, C.surface, true);
  const tg = g.append('g'); coin(tg, CX, base - 5 * TH, 1, 1.1, C.accent, true);
  P(g, 'M-228 -70Q-250 -100-236 -140M-258 -48Q-286 -86-270 -132', {stroke: C.surface, sw: FINE, a: 1.9, b: 2.4, sop: .7, off: null});
  R.annotate({fig: 'Fig. 1 — Savings', cap: 'a little tips over, every day', dot: [60, 112], via: [[120, 60], [166, 60]], lab: 'Reeded edge', bottom: 226});

  return {seek(t) {
    const u = R.frame(t);
    const ang = 24 * MAIN(span(u, 1.6, .75)) + (u > 2.35 ? 3 * Math.exp(-(u - 2.35) * 3.4) * Math.sin((u - 2.35) * 15) : 0);
    tg.attr('transform', `rotate(${ang.toFixed(2)} 80 14)`);
  }};
}

import {C, F, stage, text, label, ornament, span, clamp, ease, POP, MAIN, RISE, FALL} from '../../kit.js';
import {ring, burst, lerp, TAU} from './_dense.js';

// Shared machinery for the drawn business objects (draw-biz-*), editorial printed-illustration language: ONE cream outline weight on the merlot
// ground (OUT), flat fills only, shade by parallel hairline hatching at 45 deg, a 5 px misregistration of every flat fill against its outline,
// and a magazine annotation (Fig. N, a leader line from a dot to a part label, an italic caption). Nothing is a gradient, a glow or a soft shadow.
// P() draws a shape outline first (pathLength dash) and fades the flat fill in later; H() hatches inside a shape; rig.annotate() adds the labels.
export {C, span, clamp, ease, POP, MAIN, RISE, FALL, ring, burst, lerp, TAU};
export const OUT = 3, FINE = 2;
export const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
export const circ = (cx, cy, r) => ell(cx, cy, r, r);
export const rrect = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
export const poly = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
export const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** n short dashes around a circle (sub-paths, so it still draws on) */
export function dashRing(cx, cy, r, n, frac = .5) {
  let d = ''; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = a0 + frac * TAU / n; d += `M${(cx + r * Math.cos(a0)).toFixed(1)} ${(cy + r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}`; }
  return d;
}
/** stitch dashes along a rounded rectangle, one multi-sub-path string */
export function stitchRR(x, y, w, h, r, len = 13, gap = 11) {
  const pts = [], add = (px, py) => pts.push([px, py]), arc = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; add(cx + r * Math.cos(a), cy + r * Math.sin(a)); } };
  add(x + r, y); add(x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2); add(x + w, y + h - r); arc(x + w - r, y + h - r, 0); add(x + r, y + h); arc(x + r, y + h - r, Math.PI / 2); add(x, y + r); arc(x + r, y + r, Math.PI); add(x + r, y);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const q = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)]; };
  let d = ''; for (let s = 0; s + len <= cum[cum.length - 1]; s += len + gap) { const a = at(s), b = at(s + len); d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
  return d;
}

export function rig(el, props, defaults, o = {}) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, L = [], cy = o.cy ?? 930, sc = o.scale ?? 1, S = o.slow ?? 1.1, T = {settle: 2.3, ...(p.t ?? {})}, id = st.uid('bz');
  let n = 0;
  const g = st.root.append('g'), ann = st.root.append('g');
  /** a shape: outline draws a..b, the flat fill fades fa..fb, shifted `off` px against the outline. stroke:null = fill only. */
  function P(parent, d, {fill = 'none', stroke = C.surface, sw = OUT, a = 0, b = a + .45, fa = b - .05, fb = fa + .4, op = 1, sop = 1, tf = null, off = [5, 5]} = {}) {
    const f = fill !== 'none' ? parent.append('path').attr('d', d).attr('fill', fill).attr('opacity', 0) : null;
    const s = stroke ? parent.append('path').attr('d', d).attr('fill', 'none').attr('stroke', stroke).attr('stroke-width', sw).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('pathLength', 1).attr('stroke-dasharray', '1 1') : null;
    const sh = off ? `translate(${off[0]} ${off[1]})` : '';
    if (f) f.attr('transform', `${sh} ${tf ?? ''}`.trim() || null);
    if (s && tf) s.attr('transform', tf);
    L.push(u => { const q = ease(span(u, a, b - a)); if (s) s.attr('stroke-dashoffset', (1 - q).toFixed(4)).attr('opacity', q > .002 ? sop : 0); if (f) f.attr('opacity', (op * ease(span(u, fa, fb - fa))).toFixed(3)); });
    return {f, s};
  }
  /** parallel 45-degree hairlines inside a shape (clipD), over box [x0, y0, x1, y1] */
  function H(parent, clipD, box, {a = 1.6, b = 2.3, gap = 9, col = C.surface, sop = .5, sw = 1.5} = {}) {
    const cid = `${id}-h${++n}`; st.defs.append('clipPath').attr('id', cid).append('path').attr('d', clipD);
    const grp = parent.append('g').attr('clip-path', `url(#${cid})`), [x0, y0, x1, y1] = box, h = y1 - y0; let d = '';
    for (let k = -h; k <= x1 - x0; k += gap) d += `M${x0 + k} ${y1}L${x0 + k + h} ${y0}`;
    return P(grp, d, {stroke: col, sw, a, b, sop, off: null});
  }
  const fade = (node, at, dur = .3) => L.push(u => node.attr('opacity', ease(span(u, at, dur)).toFixed(3)));
  /** the magazine annotation: Fig. N + italic caption under the object, a leader from a dot on the object to a part label.
   *  spec {fig, cap, dot:[x,y], via:[[x,y]...], lab, anchor:'start'|'end', bottom} in the object's own coordinates. */
  function annotate({fig, cap, dot, via, lab, anchor = 'start', bottom}) {
    P(g, `M${dot[0]} ${dot[1]}` + via.map(q => `L${q[0]} ${q[1]}`).join(''), {stroke: C.surface, sw: 1.5, a: 2.15, b: 2.65, off: null});
    P(g, circ(dot[0], dot[1], 6), {fill: C.surface, stroke: C.ink, sw: 2, a: 2.0, b: 2.2, fa: 2.0, fb: 2.2, off: null});
    const end = via[via.length - 1], lx = end[0] + (anchor === 'end' ? -10 : 10);
    fade(label(g, lx, end[1] + 9, lab, {font: F.mono, size: 26, weight: 500, track: .12, color: C.surface, anchor}).attr('opacity', 0), 2.7);
    const y0 = cy + bottom * sc + 84;
    fade(label(ann, 540, y0, fig, {font: F.mono, size: 26, weight: 500, track: .22, color: C.rose, anchor: 'middle'}).attr('opacity', 0), 1.95);
    const orn = ornament(ann, 540, y0 + 30, 220, {color: C.line, width: 2, anchor: 'middle'}); L.push(u => orn.draw(ease(span(u, 2.95, .4))));
    fade(text(ann, 540, y0 + 92, cap, {font: F.italic, size: 50, color: C.surface, anchor: 'middle'}).attr('opacity', 0), 3.05);
  }
  function frame(t) {
    const u = t / S, s = POP(span(u, T.settle, .8), 1.5), out = ease(span(t, p.dur - .22, .22));
    g.attr('transform', `translate(540 ${(cy - 8 * (1 - s)).toFixed(2)}) scale(${(sc * (1 + .008 * (1 - s))).toFixed(4)})`).attr('opacity', (1 - out).toFixed(3)); ann.attr('opacity', (1 - out).toFixed(3));
    L.forEach(f => f(u));
    return u;
  }
  return {st, g, P, H, annotate, frame, p, T, cy};
}

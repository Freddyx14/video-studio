import {C, F, stage, text, label, span, clamp, ease, RISE, POP, MAIN, FALL, hash, measure, fit} from '../../kit.js';

// Shared shell + primitives for the "dense" scenes (overlays/d-*). Written for th4-merlot-dense: one object per item runs the
// whole moment. A merlot chip (number + title) rolls into the top slot above the speaker's head, the field then GROWS from the chip into a
// full-screen merlot gradient scene (rule 7), the content plays on the words, then the field folds back into the chip and the chip rolls
// away. The background (pools, grid, light beam) runs on the ABSOLUTE clock (props.drift = the overlay's start), so
// neighbouring scenes share one drifting background (rule 8). Everything draws below y 1500: the caption lives at one fixed place under it.
// Props: num, title, sub, dur, drift, expandAt, collapseAt (seconds from the overlay start), rollIn.
export const lerp = (a, b, q) => a + (b - a) * q;
export const CHIP = {x: 150, y: 245, w: 780, h: 150, r: 50};
export const AREA = {x: 70, y: 470, w: 940, h: 1030};   // working area under the header; its bottom (1500) is the lowest any graphic goes
export const TAU = Math.PI * 2;

/** transform helper: place a node at (x, y), scaled and rotated. */
export const xf = (n, x, y, s = 1, rot = 0) => n.attr('transform', `translate(${(+x).toFixed(1)} ${(+y).toFixed(1)}) rotate(${(+rot).toFixed(2)}) scale(${(+s).toFixed(4)})`);
/** a four-point sparkle of radius r (concave sides) */
export const sparkD = r => `M0 ${-r} Q0 0 ${r} 0 Q0 0 0 ${r} Q0 0 ${-r} 0 Q0 0 0 ${-r}Z`;
export const rr = (parent, x, y, w, h, r, fill, o = {}) => {
  const n = (parent.root ?? parent).append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', fill ?? 'none');
  if (o.stroke) n.attr('stroke', o.stroke).attr('stroke-width', o.sw ?? 2).attr('stroke-opacity', o.so ?? 1);
  if (o.op != null) n.attr('opacity', o.op);
  return n;
};
export const pathD = (parent, d, o = {}) => (parent.root ?? parent).append('path').attr('d', d).attr('fill', o.fill ?? 'none').attr('stroke', o.stroke ?? 'none').attr('stroke-width', o.sw ?? 4)
  .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('opacity', o.op ?? 1);
/** draw a path from q 0..1 (dash trick) */
export function draw(n, q, len = null) {
  const L = len ?? n.node().getTotalLength?.() ?? 1000;
  n.attr('stroke-dasharray', `${L} ${L + 2}`).attr('stroke-dashoffset', (L * (1 - clamp(q))).toFixed(1));
  return n;
}
/** a lit glass card centred on the origin: soft shadow, radial light, hairline edge. Returns {g (centred), w, h}. */
export function glass(st, parent, w, h, {r = 40, fill = C.ink, light = C.umber, op = .96, edge = .2} = {}) {
  const g = (parent.root ?? parent).append('g'), id = st.uid('gl');
  const rg = st.defs.append('radialGradient').attr('id', id).attr('cx', .25).attr('cy', .15).attr('r', 1.05);
  rg.append('stop').attr('offset', 0).attr('stop-color', light).attr('stop-opacity', .95);
  rg.append('stop').attr('offset', 1).attr('stop-color', fill).attr('stop-opacity', 1);
  rr(g, -w / 2, -h / 2, w, h, r, C.deep).attr('filter', st.url('lift')).attr('opacity', .7);
  rr(g, -w / 2, -h / 2, w, h, r, fill).attr('opacity', op);
  rr(g, -w / 2, -h / 2, w, h, r, `url(#${id})`).attr('opacity', op * .9);
  rr(g, -w / 2 + .75, -h / 2 + .75, w - 1.5, h - 1.5, r, 'none', {stroke: C.cream, sw: 1.5, so: edge});
  return {g, w, h};
}
/** an expanding ring: .set(q 0..1, x, y, r0, r1) */
export function ring(parent, color = C.accent, sw = 4) {
  const n = (parent.root ?? parent).append('circle').attr('fill', 'none').attr('stroke', color).attr('stroke-width', sw).attr('opacity', 0);
  return {n, set(q, x = 0, y = 0, r0 = 10, r1 = 90) { q = clamp(q); n.attr('cx', x).attr('cy', y).attr('r', lerp(r0, r1, ease(q)).toFixed(1)).attr('opacity', q <= 0 || q >= 1 ? 0 : ((1 - q) * .85).toFixed(3)).attr('stroke-width', (sw * (1 - q * .7)).toFixed(2)); return n; }};
}
/** radial burst of n short rays: .set(q, x, y, r0, r1) */
export function burst(parent, n = 10, color = C.accent, sw = 5) {
  const g = (parent.root ?? parent).append('g').attr('opacity', 0), ls = [];
  for (let i = 0; i < n; i++) ls.push(g.append('line').attr('stroke', color).attr('stroke-width', sw).attr('stroke-linecap', 'round'));
  return {g, set(q, x = 0, y = 0, r0 = 20, r1 = 90) {
    q = clamp(q); g.attr('opacity', q <= 0 || q >= 1 ? 0 : (1 - q * q).toFixed(3));
    ls.forEach((l, i) => { const a = i / n * TAU + .3, a0 = lerp(r0, r1, ease(q)), a1 = lerp(r0, r1, ease(clamp(q * 1.25 - .15))) ;
      l.attr('x1', x + Math.cos(a) * Math.min(a0, a1)).attr('y1', y + Math.sin(a) * Math.min(a0, a1)).attr('x2', x + Math.cos(a) * Math.max(a0, a1)).attr('y2', y + Math.sin(a) * Math.max(a0, a1)); });
  }};
}
/** a sparkle that twinkles: .set(q 0..1 life, x, y, size) */
export function twinkle(parent, color = C.glow) {
  const n = (parent.root ?? parent).append('path').attr('fill', color).attr('opacity', 0);
  return {n, set(q, x, y, s = 1, rot = 0) { q = clamp(q); const k = Math.sin(q * Math.PI); n.attr('d', sparkD(30)).attr('opacity', k.toFixed(3)); xf(n, x, y, s * k, rot + q * 80); return n; }};
}
/** typed string with a caret */
export const typedStr = (s, q) => String(s).slice(0, Math.round(String(s).length * clamp(q)));

/** The scene shell. build(st, g, p, api) draws into g (a group clipped to the growing field, 1080x1920 coordinates) and returns {seek(t, e)}
 *  where e is how open the field is (0 chip .. 1 full) so content can hold back until the field is open. */
export function scene(el, props, build) {
  const st = stage(el, {mode: 'overlay'}), id = st.uid('ds'), p = {num: 1, title: 'Título', sub: '', dur: 6, drift: 0, expandAt: 1.4, collapseAt: 5.2, rollIn: .32, ...props};
  const grad = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.5, C.wine], [.78, C.ink], [1, C.deep]].forEach(([o, c]) => grad.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (name, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${name}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .75); pool('p2', C.rose, .24); pool('p3', C.accent, .16);
  const beam = st.defs.append('linearGradient').attr('id', `${id}-beam`).attr('x1', 0).attr('x2', 1).attr('y1', 0).attr('y2', 0);
  [[0, 0], [.5, .1], [1, 0]].forEach(([o, a]) => beam.append('stop').attr('offset', o).attr('stop-color', C.cream).attr('stop-opacity', a));
  const clip = st.defs.append('clipPath').attr('id', `${id}-clip`).append('rect');
  const shadow = st.root.append('rect').attr('fill', C.deep).attr('filter', st.url('lift'));
  const field = st.root.append('g').attr('clip-path', `url(#${id}-clip)`);
  field.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 620], ['p3', 520]].map(([n, r]) => field.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  // grid of hairlines drifting diagonally
  let gd = ''; for (let i = -1; i < 14; i++) gd += `M${i * 90} -90V2010`; for (let j = -1; j < 24; j++) gd += `M-90 ${j * 90}H1170`;
  const grid = pathD(field, gd, {stroke: C.cream, sw: 1.2, op: .05});
    const beamR = field.append('rect').attr('width', 260).attr('height', 2300).attr('y', -190).attr('fill', `url(#${id}-beam)`);
    const cg = field.append('g');
  const edge = st.root.append('rect').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 1.5);
  // header: number + title live inside the chip and stay where they are as the field grows around them
  const hdr = st.root.append('g'), tsz = Math.min(66, fit([p.title], 470, 66, {font: F.head}));
  const num = text(hdr, CHIP.x + 62, CHIP.y + 100, String(p.num).padStart(2, '0'), {font: F.grot, weight: 900, size: 78, color: C.accent});
  const ttl = text(hdr, CHIP.x + 200, CHIP.y + 84, p.title, {font: F.head, size: tsz, color: C.cream});
  const sub = label(hdr, CHIP.x + 202, CHIP.y + 128, p.sub, {size: 26, color: C.rose, font: F.mono, weight: 500, track: .08});
  const dash = rr(hdr, CHIP.x + 200, CHIP.y + 100, 120, 4, 2, C.accent);
  const pips = Array.from({length: 5}, (_, i) => rr(hdr, 0, CHIP.y + CHIP.h + 22, 50, 14, 7, i + 1 === +p.num ? C.accent : C.cream));
  const chipRing = ring(st.root, C.accent, 3);
  const api = {st, id, p, cg, field, AREA};
  const content = build(st, cg, p, api) ?? {seek() {}};
  return {seek(t) {
    const T = (p.drift ?? 0) + t;
    // mode 'chip': only the chip in the top slot (face stays visible, held until the scene cuts in); mode 'scene': the open full-screen field (a cutaway overlay,
    // started `offset` seconds into the item); default: the whole morph in one object.
    const eIn = MAIN(span(t, p.expandAt, .55)), eOut = MAIN(span(t, p.collapseAt, .45)), e = p.mode === 'chip' ? 0 : p.mode === 'scene' ? 1 : clamp(eIn * (1 - eOut));
    const rollIn = p.mode === 'scene' ? 1 : RISE(span(t, 0, p.rollIn)), rollOut = p.mode ? 0 : ease(span(t, p.dur - .3, .3));
    const dy = ((1 - rollIn) * 130 - rollOut * 130) * (1 - e), op = e > .001 ? 1 : clamp(rollIn * 1.6) * (1 - rollOut);
    const x = lerp(CHIP.x, 0, e), y = lerp(CHIP.y + dy, 0, e), w = lerp(CHIP.w, 1080, e), h = lerp(CHIP.h, 1920, e), r = lerp(CHIP.r, 0, e);
    clip.attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r);
    shadow.attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('opacity', (1 - e) * op * .9);
    edge.attr('x', x + .75).attr('y', y + .75).attr('width', w - 1.5).attr('height', h - 1.5).attr('rx', r).attr('stroke-opacity', ((1 - e) * .3 * op).toFixed(3));
    field.attr('opacity', op.toFixed(3));
    // ambient layer (absolute clock)
    blobs[0].attr('cx', 540 + Math.sin(T * .31) * 300).attr('cy', 520 + Math.cos(T * .23) * 260);
    blobs[1].attr('cx', 860 + Math.sin(T * .27 + 2) * 240).attr('cy', 1250 + Math.cos(T * .35) * 300);
    blobs[2].attr('cx', 200 + Math.sin(T * .22 + 4) * 200).attr('cy', 900 + Math.cos(T * .29 + 1) * 380);
    grid.attr('transform', `translate(${((T * 9) % 90).toFixed(1)} ${((T * 13) % 90).toFixed(1)})`);
    beamR.attr('transform', `translate(${(((T * 190) % 1900) - 500).toFixed(1)} 0) rotate(14 130 960)`);
    // header
    hdr.attr('opacity', op.toFixed(3)).attr('transform', `translate(0 ${dy.toFixed(1)})`);
    const hq = POP(span(t, .12, .35)); xf(num.attr('transform', null), 0, 0, 1);
    dash.attr('width', 120 * RISE(span(t, .3, .5)) + 120 * e);
    const pw = 50, gap = 14, tot = 5 * pw + 4 * gap;
    pips.forEach((pp, i) => pp.attr('x', 540 - tot / 2 + i * (pw + gap)).attr('width', i + 1 === +p.num ? pw + 34 * e : pw).attr('opacity', (i + 1 === +p.num ? 1 : .22 + .2 * e) * clamp(rollIn)));
    chipRing.set(span(t, .1, .8), CHIP.x + CHIP.w / 2, CHIP.y + CHIP.h / 2 + dy, 80, 420);
    ttl.attr('opacity', clamp(span(t, .08, .3) * 1.4)); sub.attr('opacity', clamp(span(t, .22, .3) * 1.2) * .9);
    cg.attr('opacity', clamp(e * 3).toFixed(3));
    content.seek(t, e, T);
  }};
}

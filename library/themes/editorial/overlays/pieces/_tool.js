import {C, F, stage, text, label, span, clamp, ease, MAIN} from '../../kit.js';
import {lerp} from './_dense.js';

// Shared shell for the "draw-tool-*" objects in the EDITORIAL drawing language: a printed illustration, not a render. One ink outline (cream on the merlot
// ground, SW px, round caps) drawn on stroke by stroke (pathLength + dash offset); then FLAT fills fade in, offset a few px against the outline (misregistration);
// shade is parallel 45-degree hairline hatching, never a gradient; one gold spot colour on the focal part. Under the object: a mono "Fig. n", a hairline leader from a
// dot on the object to a tiny part label, and a one-line italic caption, each arriving 0.3 s or more after the one before.
// The object is drawn in a local 400x400 box (origin = centre, y down), shown at 640 px in the middle of the 1080x1920 frame.
export const SW = 3, HAIR = 1.5, S = 1.6, REG = [4, 5];
export const rrD = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
export const circD = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
export const put = (n, x = 0, y = 0, s = 1, rot = 0) => n.attr('transform', `translate(${(+x).toFixed(2)} ${(+y).toFixed(2)}) rotate(${(+rot).toFixed(2)}) scale(${(+s).toFixed(4)})`);
/** parallel hairlines at 45 degrees covering the box x0..x1, y0..y1 */
export const hatchD = (x0, y0, x1, y1, gap = 8) => { let d = ''; for (let c = y0 - x1; c <= y1 - x0; c += gap) d += `M${x0} ${(x0 + c).toFixed(1)}L${x1} ${(x1 + c).toFixed(1)}`; return d; };

export function tool(el, {dur = 4} = {}) {
  const st = stage(el, {mode: 'overlay'}), items = [], fades = [], obj = st.root.append('g'), notes = st.root.append('g');
  const clip = d => { const k = st.uid('cp'); st.defs.append('clipPath').attr('id', k).append('path').attr('d', d); return `url(#${k})`; };
  /** a clip whose outline changes per frame: returns {url, path} */
  const liveClip = () => { const k = st.uid('cp'), path = st.defs.append('clipPath').attr('id', k).append('path'); return {url: `url(#${k})`, path}; };

  /** One drawn shape: flat fill (fades in at f0, offset by o.reg) under an outline that draws on over t0..t1. o: {fill, stroke (null = none), sw, t0, t1, f0, fd, fop, sop, ew, clip, reg} */
  function shape(parent, d, o = {}) {
    const p = parent.root ?? parent, t0 = o.t0 ?? 0, t1 = o.t1 ?? t0 + .6, it = {t0, t1, f0: o.f0 ?? t1 - .1, fd: o.fd ?? .45, fop: o.fop ?? 1, sop: o.sop ?? 1};
    const g = p.append('g'); if (o.clip) g.attr('clip-path', o.clip);
    if (o.fill) { it.fill = g.append('path').attr('d', d).attr('fill', o.fill).attr('opacity', 0); if (o.ew) it.fill.attr('fill-rule', 'evenodd'); if (o.reg) it.fill.attr('transform', `translate(${o.reg[0]} ${o.reg[1]})`); }
    if (o.stroke !== null) it.stroke = g.append('path').attr('d', d).attr('fill', 'none').attr('stroke', o.stroke ?? C.surface).attr('stroke-width', o.sw ?? SW).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('pathLength', 1).attr('opacity', 0);
    items.push(it); it.g = g; return it;
  }
  /** shade a region with 45-degree hairlines: region = path d, box = [x0,y0,x1,y1] */
  const hatch = (parent, region, box, o = {}) => shape(parent, hatchD(...box, o.gap ?? 8), {stroke: o.color ?? C.ink, sw: HAIR, sop: o.op ?? .75, clip: clip(region), t0: o.t0 ?? 1.2, t1: o.t1 ?? (o.t0 ?? 1.2) + .6});
  const fade = (n, t0, d = .4, to = 1) => { fades.push({n, t0, d, to}); return n; };

  /** the magazine furniture under the object: Fig. label, hairline leader from a dot on the object, part label, italic caption. dot is in object-local coords. */
  function note({fig = 'Fig. 1', caption = '', dot = [0, 0], to = [150, -40], part = '', anchor = 'start', at = 2.1, y = 1338} = {}) {
    const wx = 540 + dot[0] * S, wy = 960 + dot[1] * S, ex = wx + to[0], ey = wy + to[1];
    shape(notes, `M436 ${y - 40}H644`, {stroke: C.line, sw: HAIR, t0: at - .1, t1: at + .3});
    fade(label(notes, 540, y, fig, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), at, .35);
    shape(notes, `M${wx} ${wy}L${ex} ${ey}`, {stroke: C.surface, sw: HAIR, sop: .9, t0: at + .3, t1: at + .8});
    fade(notes.append('circle').attr('cx', wx).attr('cy', wy).attr('r', 6).attr('fill', C.surface).attr('opacity', 0), at + .3, .3);
    const lx = anchor === 'middle' ? ex : ex + (anchor === 'end' ? -12 : 12), ly = anchor === 'middle' ? ey - 18 : ey + 9;
    fade(label(notes, lx, ly, part, {font: F.mono, size: 28, weight: 500, track: .16, anchor, color: C.surface, opacity: 0}), at + .8, .35);
    fade(text(notes, 540, y + 66, caption, {font: F.italic, size: 46, color: C.surface, anchor: 'middle', opacity: 0}), at + 1.2, .45);
  }

  function apply(t) {
    for (const it of items) {
      if (it.stroke) { const q = MAIN(span(t, it.t0, it.t1 - it.t0)); it.stroke.attr('stroke-dasharray', '1 3').attr('stroke-dashoffset', (1 - q).toFixed(4)).attr('opacity', q <= .002 ? 0 : it.sop); }
      if (it.fill) it.fill.attr('opacity', (it.fop * ease(span(t, it.f0, it.fd))).toFixed(3));
    }
    for (const f of fades) f.n.attr('opacity', (f.to * ease(span(t, f.t0, f.d))).toFixed(3));
  }
  /** place, settle (a small overshoot), exit. Call once per seek before the moving parts. */
  function frame(t, {t0 = 1.5} = {}) {
    apply(t);
    const enter = ease(span(t, 0, .9)), settle = span(t, t0, .7), over = Math.sin(settle * Math.PI) * (1 - settle) * .05, out = ease(span(t, dur - .3, .3));
    put(obj, 540, 960 + (1 - enter) * 18, S * (lerp(.94, 1, enter) + over));
    obj.attr('opacity', (clamp(enter * 2.2) * (1 - out)).toFixed(3)); notes.attr('opacity', (1 - out).toFixed(3));
  }
  return {st, obj, clip, liveClip, shape, hatch, fade, note, frame, apply};
}

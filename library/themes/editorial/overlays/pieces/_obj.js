import {C, F, stage, text, label, span, clamp, ease, RISE, POP, MAIN} from '../../kit.js';
import {draw} from './_dense.js';

// Shared machinery for the "draw-obj-*" pieces, in the editorial drawing language: a printed illustration, one 3 px cream ink outline, FLAT fills only
// (cream/stone, wine/ink shade shapes, one gold spot colour on the focal part), shading by parallel 45 degree hairlines, the flat fill slightly misregistered
// against the outline, and magazine annotation under the object (mono "Fig. 1", an italic caption, hairline leaders from dots on the object to tiny part labels).
// A piece is a spec: {dur, cy, tilt, lift:{x,y}, clips:{name:[d...]}, notes:{fig, caption, leaders:[{p:[x,y] (object frame), to:[dx,dy] (from the centre), text, side}]}, items}.
// Items (seconds): {k:'f', d, c, a, b, op?, nr? (no misregistration), clip?}   a flat fill fading in a..b, shifted MIS px against the outline
//                  {k:'l', d, c?, a, b, w?, op?, clip?}                          an outline drawn on a..b (cream by default)
//                  {k:'h', d, c, a, b, gap?, op?, clip?}                          hairline hatching, 45 degrees, inside the shape d
//                  {k:'x', init(g, api) -> fn(t)}                                anything live
export const W = 3, MIS = [5, 4];
export const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
export const circ = (cx, cy, r) => ell(cx, cy, r, r);
export const rrp = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
export const sp4 = r => `M0 ${-r}Q${r * .12} ${-r * .12} ${r} 0Q${r * .12} ${r * .12} 0 ${r}Q${-r * .12} ${r * .12} ${-r} 0Q${-r * .12} ${-r * .12} 0 ${-r}Z`;

export function makeObject(spec) {
  const meta = {duration: spec.dur ?? 4.2, live: true};
  const defaults = {dur: meta.duration, size: 640};
  function mount(el, props = defaults) {
    const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, k = p.size / 640, cx = 540, cy = spec.cy ?? 900, tilt = spec.tilt ?? 0, lift = {x: 0, y: 0, ...(spec.lift ?? {})};
    const obj = st.root.append('g'), api = {st, C, W, uid: st.uid};
    const clips = {}; Object.entries(spec.clips ?? {}).forEach(([name, ds]) => { const id = st.uid('oc'), cp = st.defs.append('clipPath').attr('id', id); ds.forEach(d => { const eo = d.startsWith('eo:'); cp.append('path').attr('d', eo ? d.slice(3) : d).attr('clip-rule', eo ? 'evenodd' : 'nonzero'); }); clips[name] = `url(#${id})`; });
    const items = spec.items(api).map(it => {
      if (it.k === 'x') return {...it, fn: it.init(obj, api)};
      if (it.k === 'h') {
        const id = st.uid('hc'); st.defs.append('clipPath').attr('id', id).append('path').attr('d', it.d);
        const gap = it.gap ?? 9, outer = it.clip ? obj.append('g').attr('clip-path', clips[it.clip]) : obj, wrapG = outer.append('g').attr('clip-path', `url(#${id})`); let d = '';
        for (let x = -700; x < 500; x += gap) d += `M${x} 420L${x + 840} -420`;
        const n = wrapG.append('path').attr('d', d).attr('fill', 'none').attr('stroke', it.c).attr('stroke-width', 1.6).attr('opacity', 0);
        return {...it, n, g: wrapG};
      }
      const n = obj.append('path').attr('d', it.d);
      if (it.clip) n.attr('clip-path', clips[it.clip]);
      if (it.k === 'f') { n.attr('fill', it.c).attr('opacity', 0); if (it.eo) n.attr('fill-rule', 'evenodd'); return {...it, n}; }
      n.attr('fill', 'none').attr('stroke', it.c ?? C.surface).attr('stroke-width', it.w ?? W).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
      return {...it, n, len: Math.ceil(n.node().getTotalLength()) + 2};
    });
    // annotation: Fig. N, caption, leaders
    const N = spec.notes ?? {}, AT = {fig: 2.3, cap: 2.7, lead: [3.1, 3.5]};
    const ng = st.root.append('g'), fig = N.fig ? label(ng, 540, 1352, N.fig, {size: 26, anchor: 'middle', font: F.mono, weight: 500, track: .16, color: C.accent}) : null;
    const cap = N.caption ? text(ng, 540, 1412, N.caption, {font: F.italic, size: 46, color: C.surface, anchor: 'middle'}) : null;
    const rule = ng.append('path').attr('d', 'M470 1372H610').attr('stroke', C.surface).attr('stroke-width', 1.2).attr('stroke-opacity', .5).attr('fill', 'none');
    const leads = (N.leaders ?? []).map((l, i) => ({...l, i, dot: ng.append('circle').attr('r', 5.5).attr('fill', C.accent).attr('opacity', 0), ln: ng.append('path').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 1.5).attr('stroke-linecap', 'round'),
      lab: label(ng, cx + l.to[0] + (l.side === 'l' ? -12 : 12), cy + l.to[1] + 7, l.text, {size: 22, anchor: l.side === 'l' ? 'end' : 'start', font: F.mono, weight: 500, track: .14, color: C.surface})}));
    return {seek(t) {
      const D = p.dur, vis = 1 - ease(span(t, D - .22, .22)), rise = RISE(span(t, 0, .7)), q = MAIN(span(t, 1.8, 1.4));
      const sc = (.96 + .04 * POP(span(t, 2.1, 1.0), 1.5)) * k, fl = Math.sin(Math.max(0, t - 2.5) * 2.4) * clamp(t - 2.5) * 5;
      const ox = cx + lift.x * q, oy = cy + (1 - rise) * 36 + fl + lift.y * q;
      st.root.attr('opacity', vis.toFixed(3));
      obj.attr('transform', `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) rotate(${tilt}) scale(${sc.toFixed(4)})`);
      items.forEach(it => {
        if (it.k === 'x') return it.fn(t);
        if (it.k === 'h') { it.n.attr('opacity', (ease(span(t, it.a, it.b - it.a)) * (it.op ?? .9)).toFixed(3)); return; }
        if (it.k === 'f') { it.n.attr('opacity', (ease(span(t, it.a, it.b - it.a)) * (it.op ?? 1)).toFixed(3)).attr('transform', it.nr ? null : `translate(${MIS[0]} ${MIS[1]})`); return; }
        const e = MAIN(span(t, it.a, it.b - it.a)); draw(it.n, e, it.len); it.n.attr('opacity', e > 0 ? it.op ?? 1 : 0);
      });
      const cs = Math.cos(tilt * Math.PI / 180), sn = Math.sin(tilt * Math.PI / 180);
      if (fig) { fig.attr('opacity', ease(span(t, AT.fig, .5)).toFixed(3)); rule.attr('opacity', ease(span(t, AT.fig, .5)).toFixed(3)); }
      if (cap) cap.attr('opacity', ease(span(t, AT.cap, .5)).toFixed(3));
      leads.forEach(l => {
        const t0 = AT.lead[l.i] - .45, x = ox + (l.p[0] * cs - l.p[1] * sn) * sc, y = oy + (l.p[0] * sn + l.p[1] * cs) * sc, ex = cx + l.to[0], ey = cy + l.to[1], e = MAIN(span(t, t0, .45));
        l.dot.attr('cx', x.toFixed(1)).attr('cy', y.toFixed(1)).attr('opacity', ease(span(t, t0 - .1, .2)).toFixed(3));
        l.ln.attr('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}H${(ex + (l.side === 'l' ? -8 : 8)).toFixed(1)}`); draw(l.ln, e, 900); l.ln.attr('opacity', e > 0 ? .85 : 0);
        l.lab.attr('opacity', ease(span(t, AT.lead[l.i], .4)).toFixed(3));
      });
    }};
  }
  return {meta, defaults, mount};
}

import {C, M, stage, line, fit, measure, span, leave, clamp, ease} from '../../kit.js';
import {pop, wob, mono, monoW, grot, box, arrow, barcode, strip} from './_np.js';

// A caption for what is on screen: a label slab slams in under the picture, a red hand-drawn arrow flicks up at it,
// the detail hangs below on a perforated ticket stub and the index rides the corner as a round red sticker.
// Props: caption, sub, index, y (bottom of the slab), x0, x1, color (ink = white slab | paper = black slab), size, ground.
export const meta = {duration: 3.5, live: true};
export const defaults = {caption: 'The *raw* take', sub: 'one recording', index: '03', y: 1310, x0: M, x1: 940, color: 'paper', size: 86, ground: true};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), dark = props.color !== 'ink', y = props.y ?? 1310, x0 = props.x0 ?? M, x1 = props.x1 ?? 940;
  const size = fit(props.caption, x1 - x0 - 150, props.size ?? 86), sw = measure(props.caption, size) + 80, sh = size * 1.45, sy = y - sh;
  let vg = null; if (props.ground !== false) { vg = st.root.append('g'); const id = st.uid('cg'), gr = st.defs.append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
    gr.append('stop').attr('offset', 0).attr('stop-color', dark ? C.ink : C.paper).attr('stop-opacity', 0); gr.append('stop').attr('offset', 1).attr('stop-color', dark ? C.ink : C.paper).attr('stop-opacity', .65); vg.append('rect').attr('y', sy - 200).attr('width', 1080).attr('height', 1920 - sy + 200).attr('fill', `url(#${id})`); }
  const all = st.root.append('g'), slab = all.append('g'); box(st, slab, x0, sy, sw, sh, {fill: dark ? C.night : C.card, r: 24});
  const cap = line(st, slab, props.caption, x0 + 40, sy + sh * .7, size, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson});
  let stub = null; const s = strip(props.sub ?? '').toLowerCase(), tw = Math.min(x1 - x0 - 60, monoW(s, 28, 700) + 200);
  if (s) { stub = all.append('g'); box(st, stub, x0 + 34, y + 16, tw, 80, {fill: dark ? C.card : C.night, r: 12}); mono(stub, x0 + 60, y + 66, s, {size: 28, weight: 700, color: dark ? C.ink : C.paper});
    stub.append('line').attr('x1', x0 + 34 + tw - 126).attr('x2', x0 + 34 + tw - 126).attr('y1', y + 22).attr('y2', y + 90).attr('stroke', C.mute).attr('stroke-width', 3).attr('stroke-dasharray', '6 7'); barcode(stub, x0 + 34 + tw - 104, y + 36, 82, 40, {color: dark ? C.ink : C.paper}); }
  let idx = null; const ix = Math.min(x1 - 56, x0 + sw + 4), iy = sy + 4;
  if (props.index) { idx = all.append('g'); idx.append('circle').attr('cx', ix).attr('cy', iy).attr('r', 54).attr('fill', C.crimson).attr('filter', st.url('lift')); grot(idx, ix, iy + 17, props.index, {size: 48, weight: 900, color: C.card, anchor: 'middle'}); }
  const ar = arrow(all, [Math.min(880, x0 + sw + 40), sy - 70], [Math.min(700, x0 + sw - 90), sy - 190], {bend: .35});
  const life = props.life ?? meta.duration;
  return {seek(t) { const q = leave(t, life, .3);
    vg?.attr('opacity', ease(span(t, 0, .3)) * (1 - ease(q)));
    pop(slab, x0 + sw / 2, sy + sh / 2, span(t, .04, .42), {out: q, dx: -420, dy: 0, rot: -7, tilt: -1.6 + wob(t, 0, .3)}); cap.set(span(t, .14, .42));
    if (stub) pop(stub, x0 + 60, y + 20, span(t, .28, .45), {out: clamp(q * 1.2 - .1), rot: 16, tilt: 1.2 + wob(t, 2, .8, 2.8)});
    if (idx) pop(idx, ix, iy, span(t, .4, .42), {out: q, from: 2, rot: -50, dy: 0, tilt: 8 + wob(t, 1, 5, 3)});
    ar.draw(span(t, .55, .35) * (1 - clamp(q * 2)));
  }};
}

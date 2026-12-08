import {C, stage, span, leave} from '../../kit.js';
import {pop, wob, mono, grot, grotW, strip} from './_np.js';

// A section label as a swing tag: a punched tag on a loop of red string drops in, swings and settles, its number in a
// red disc. Props: text, number, x, y (top), field (ink|wine|paper|blush|crimson), size, align (left|right|center).
export const meta = {duration: 3, live: true};
export const defaults = {text: 'proof', number: '01', x: 90, y: 300, field: 'ink', size: 46, align: 'left'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), raw = props.size ?? 46, size = raw < 36 ? raw * 1.3 : raw, str = strip(props.text ?? '').toLowerCase(), num = props.number ? String(props.number) : '';
  const nw = num ? size * 1.8 : 0, h = size * 2.2, nose = h * .55, w = nose + nw + grotW(str, size, 900) + size * 1.1;
  const f = {ink: [C.night, C.paper], wine: [C.wine, C.paper], paper: [C.card, C.ink], blush: [C.blush, C.ink], crimson: [C.crimson, C.card]}[props.field] ?? [C.night, C.paper];
  const x = props.align === 'right' ? (props.x ?? 1008) - w : props.align === 'center' ? (props.x ?? 540) - w / 2 : props.x ?? 90, y = props.y ?? 300, cy = y + h / 2, hx = x + nose * .62;
  const grp = st.root.append('g');
  grp.append('path').attr('d', `M${x + nose} ${y}H${x + w - 18}q18 0 18 18V${y + h - 18}q0 18 -18 18H${x + nose}L${x + 6} ${cy + 8}q-8 -8 0 -16Z`).attr('fill', f[0]).attr('filter', st.url('lift'));
  grp.append('circle').attr('cx', hx).attr('cy', cy).attr('r', 11).attr('fill', C.paper).attr('stroke', C.crimson).attr('stroke-width', 5);
  grp.append('path').attr('d', `M${hx} ${cy}C${x - 50} ${cy - 20} ${x - 40} ${y - 56} ${x + 20} ${y - 40}S${hx + 20} ${cy - 30} ${hx} ${cy}`).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 4);
  let tx = x + nose + size * .35;
  if (num) { grp.append('circle').attr('cx', tx + size * .66).attr('cy', cy).attr('r', size * .72).attr('fill', C.crimson); mono(grp, tx + size * .66, cy + size * .23, num, {size: Math.max(24, size * .66), weight: 700, color: C.card, anchor: 'middle'}); tx += nw; }
  grot(grp, tx, cy + size * .34, str, {size, weight: 900, color: f[1]});
  const life = props.life ?? meta.duration;
  return {seek(t) { const swing = Math.exp(-t * 2.4) * Math.sin(t * 11) * 14 + wob(t, 0, 1.6, 2.6);
    pop(grp, hx, cy, span(t, 0, .5), {out: leave(t, life, .26), tilt: swing, rot: -30, dy: -90, from: .6}); }};
}

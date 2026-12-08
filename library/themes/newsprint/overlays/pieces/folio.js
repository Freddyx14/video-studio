import {C, stage, pad, span, leave, POP} from '../../kit.js';
import {pop, wob, grot, grotFit, box, strip, blink} from './_np.js';

// A step marker as an index tab sticking in from the edge of the frame: it springs out of the side, the number flips
// up in a red block, the section name sits beside it and a row of pips shows how far along it is.
// Props: index, total, label, x, y, align (left|right), field (paper|ink).
export const meta = {duration: 4, live: true};
export const defaults = {index: 3, total: 12, label: 'Proof', x: 1020, y: 290, align: 'right', field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), dark = props.field === 'ink', fg = dark ? C.paper : C.ink, bg = dark ? C.night : C.card, right = props.align !== 'left', y = props.y ?? 290, w = 390, h = 140;
  const x = props.x ?? (right ? 1020 : 60), x0 = right ? x - w : x, grp = st.root.append('g');
  box(st, grp, right ? x0 : -60, y, right ? 1140 - x0 : x0 + w + 60, h, {fill: bg, r: 30});
  box(st, grp, x0 + 18, y + 18, 106, h - 36, {fill: C.crimson, r: 18, shadow: false});
  const num = grp.append('g'); grot(num, x0 + 71, y + 92, pad(props.index ?? 1), {size: 62, weight: 900, color: C.card, anchor: 'middle'});
  const lb = strip(props.label ?? ''); grot(grp, x0 + 144, y + 66, lb, {size: grotFit(lb, w - 168, 44), color: fg});
  const total = Math.max(0, props.total ?? 0), shown = Math.min(total, 12), pw = shown ? Math.min(30, (w - 168) / shown) : 0, cur = shown ? Math.ceil((props.index ?? 1) / total * shown) : 0;
  const pips = Array.from({length: shown}, (_, i) => grp.append('rect').attr('x', x0 + 144 + i * pw).attr('y', y + 90).attr('width', pw - 6).attr('height', 22).attr('rx', 5).attr('fill', i < cur ? C.crimson : C.mute).attr('fill-opacity', i < cur ? 1 : .35));
  const life = props.life ?? meta.duration;
  return {seek(t) {
    pop(grp, right ? 1080 : 0, y + h / 2, span(t, 0, .45), {out: leave(t, life, .28), from: 1, rot: 0, dx: right ? 460 : -460, dy: 0, side: right ? 1 : -1, tilt: wob(t, 0, .4)});
    pop(num, x0 + 71, y + 70, span(t, .22, .42), {from: .1, rot: -35, dy: 30});
    pips.forEach((p, i) => { const q = POP(span(t, .25 + i * .045, .3)); p.attr('y', y + 90 + (1 - q) * 20).attr('opacity', i === cur - 1 && t > 1 ? blink(t, 1.2) : Math.min(1, q)); });
  }};
}

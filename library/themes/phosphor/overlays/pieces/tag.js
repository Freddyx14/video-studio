import {C, stage, span, leave, hash} from '../../kit.js';
import {mono, box, shape, crt, blink, clean, mw} from './_hud.js';

// A [ STATUS ] flag: lime corner brackets snap shut around a mono word that decodes out of random glyphs, with a
// blinking block in front (or the number). Props: text, number, x, y (top), field (ink|wine|paper|blush|crimson), size, align.
export const meta = {duration: 3, live: true};
export const defaults = {text: 'proof', number: '', x: 72, y: 270, field: 'ink', size: 36, align: 'left'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), size = Math.max(26, props.size ?? 36), str = clean(props.text).toUpperCase(), num = props.number ? `${props.number} ` : '';
  const lead = num ? mw(num, size, 700) : size * 1.1, tw = mw(str, size, 700), w = lead + tw + size * 1.7, h = size * 2.1;
  const solid = props.field === 'crimson', bg = solid ? C.crimson : props.field === 'wine' || props.field === 'blush' ? C.blush : C.night, fg = solid ? C.night : C.ink, acc = solid ? C.night : C.crimson;
  const x = props.align === 'right' ? (props.x ?? 1008) - w : props.align === 'center' ? (props.x ?? 540) - w / 2 : props.x ?? 72, y = props.y ?? 270;
  const grp = st.root.append('g');
  box(grp, x, y, w, h, {fill: bg, op: .95});
  const b = size * .45; shape(grp, `M${x + b} ${y}H${x}V${y + h}H${x + b}M${x + w - b} ${y}H${x + w}V${y + h}H${x + w - b}`, {stroke: C.crimson, sw: 5});
  const mark = num ? mono(grp, x + size * .8, y + h / 2 + size * .35, num, {size, color: acc, weight: 700}) : box(grp, x + size * .8, y + h / 2 - size * .3, size * .55, size * .6, {fill: acc});
  const word = mono(grp, x + size * .8 + lead, y + h / 2 + size * .35, '', {size, color: fg, weight: 700});
  const life = props.life ?? meta.duration, GL = '#%/<>=+*01', chars = [...str];
  return {seek(t) {
    crt(grp, x + w / 2, y + h / 2, span(t, 0, .26), leave(t, life, .24));
    const q = span(t, .1, .4); word.text(chars.map((c, i) => c === ' ' || q * chars.length >= i + 1 ? c : GL[Math.floor(hash(i, Math.floor(t * 24)) * GL.length)]).join(''));
    mark.attr('opacity', num || t < .5 ? 1 : blink(t, 1.4));
  }};
}

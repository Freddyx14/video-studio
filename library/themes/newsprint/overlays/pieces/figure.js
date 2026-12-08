import {C, stage, fieldOf, count, span, leave, glide, clamp} from '../../kit.js';
import {pop, wob, mono, grot, grotFit, barcode, strip, burst} from './_np.js';

// A figure printed on an admission ticket: it springs up tilted, the heavy number counts and jolts as it ticks, spark
// strokes fly when it lands; the note sits on the perforated stub beside a barcode.
// Props: value, prefix, suffix, decimals, label, note, x (centre), y (top), w, size, field, startAt, seconds.
export const meta = {duration: 3, live: true};
export const defaults = {value: 12, prefix: '', suffix: '', decimals: 0, label: 'cuts made', note: 'illustrative', x: 540, y: 270, w: 460, size: 250, field: 'paper', startAt: .2, seconds: .8};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), w = props.w ?? 460, x = (props.x ?? 540) - w / 2, y = props.y ?? 270, dec = props.decimals ?? 0;
  const full = `${props.prefix ?? ''}${Number(props.value).toFixed(dec)}${props.suffix ?? ''}`, size = grotFit(full, w - 76, props.size ?? 250, 900), cut = y + 126 + size * .92, h = cut - y + 130;
  const f = fieldOf(props.field), bg = f.name === 'paper' ? C.card : f.bg, r = 26;
  const all = st.root.append('g');
  all.append('path').attr('d', `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${cut - 24}a24 24 0 0 0 0 48V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${cut + 24}a24 24 0 0 0 0 -48V${y + r}Q${x} ${y} ${x + r} ${y}Z`).attr('fill', bg).attr('filter', st.url('lift'));
  all.append('rect').attr('x', x + 26).attr('y', y + 24).attr('width', w - 52).attr('height', 64).attr('rx', 12).attr('fill', C.crimson);
  mono(all, x + w / 2, y + 66, strip(props.label).toLowerCase(), {size: 28, weight: 700, color: C.card, anchor: 'middle'});
  const num = all.append('g'), fig = grot(num, x + w / 2, y + 108 + size * .8, full, {size, weight: 900, color: f.fg, anchor: 'middle'});
  all.append('line').attr('x1', x + 38).attr('x2', x + w - 38).attr('y1', cut).attr('y2', cut).attr('stroke', C.mute).attr('stroke-width', 4).attr('stroke-dasharray', '4 12').attr('stroke-linecap', 'round');
  const note = props.note ? mono(all, x + w / 2, cut + 106, strip(props.note), {size: 26, color: f.sub, anchor: 'middle'}) : null;
  barcode(all, x + 76, cut + 28, w - 152, props.note ? 44 : 70, {color: f.fg});
  const sp = burst(all, x + w - 40, y + 130, {r: 30, len: 38});
  const life = props.life ?? meta.duration, s0 = props.startAt ?? .2, len = props.seconds ?? .8;
  return {seek(t) {
    pop(all, x + w / 2, y + h / 2, span(t, 0, .45), {out: leave(t, life, .28), rot: -16, dy: 160, tilt: -3 + wob(t, 0, 1.1)});
    const p = glide(span(t, s0, len)); fig.text(`${props.prefix ?? ''}${count(Number(props.value).toFixed(dec), p)}${props.suffix ?? ''}`);
    const tick = p < .995 ? Math.abs(Math.sin(t * 34)) * .035 : 0, land = span(t, s0 + len * .6, .5), bump = Math.sin(land * Math.PI * 3) * (1 - land) * .12;
    pop(num, x + w / 2, y + 108 + size * .45, 1, {scale: 1 + tick + bump}); sp.set(span(t, s0 + len * .65, .5));
    note?.attr('opacity', clamp(span(t, s0 + len * .5, .2) * 2));
  }};
}

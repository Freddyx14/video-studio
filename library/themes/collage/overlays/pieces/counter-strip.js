import {rig, pose, place, boil, sheet, tape, t, C, F, text, measure, frame, clamp, px} from './_ov.js';
import {count} from '../../kit.js';

// COUNTER STRIP, collage OVERLAY (see-through, top band, centre y 340): a long ink-black torn strip with mono sun-yellow digits that TICK up on the
// 12 fps clock like an odometer (never a glide), a tomato label scrap taped on its corner and a unit in paper caps. For big running numbers (views, sales).
// Props: value ("12,480"; prefix/suffix kept), label, x (540), y (340), startAt (s, .3), seconds (1.6), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {value: '12,480', label: 'NEW FOLLOWERS', x: 540, y: 340};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), val = String(props.value ?? defaults.value), label = String(props.label ?? defaults.label).toUpperCase(), seed = props.seed ?? 12, x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const size = Math.min(130, 840 / measure(val, 100, {font: F.mono, weight: 500}) * 100), w = measure(val, size, {font: F.mono, weight: 500}) + 120, h = size * 1.5;
  const root = st.root.append('g'); sheet(st, root, w, h, {fill: C.ink, torn: 'lr', seed, lift: 2, grain: .25});
  const num = text(root, 0, size * .34, val, {font: F.mono, weight: 500, size, color: C.sun, anchor: 'middle'});
  const lw = measure(label, 30, {font: F.sans, weight: 800, track: .14}) + 52, lab = root.append('g').attr('transform', `translate(${px(w / 2 - lw / 2 - 20)} ${px(h / 2 + 22)}) rotate(2.5)`);
  sheet(st, lab, lw, 56, {fill: C.crimson, torn: 'lr', seed: seed + 3, lift: 1}); t(lab, 0, 11, label, {font: F.sans, weight: 800, size: 30, color: C.card, anchor: 'middle', track: .14});
  tape(root, 90, 32, {fill: C.sun}).attr('transform', `translate(${px(-w / 2 + 40)} ${px(-h / 2 + 4)}) rotate(-16)`);
  const a0 = props.startAt ?? .3, dur = props.seconds ?? 1.6;
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [900, 0], seed, wob: 3}), [bx, by, br] = boil(fr, seed), q = clamp((fr / 12 - a0) / dur);
    num.text(count(val, 1 - Math.pow(1 - q, 2.4)));
    place(root, x + bx, y + by, -1 + br, p);
  }};
}

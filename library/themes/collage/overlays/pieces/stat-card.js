import {rig, pose, place, boil, taped, t, scrap, C, F, text, measure, frame, clamp, px} from './_ov.js';
import {count} from '../../kit.js';

// STAT CARD, collage OVERLAY (see-through, top band y 250-550): a taped white card with a sun-yellow scrap behind a huge tomato number that counts up
// on the 12 fps clock (the digits tick, they never glide), a label in caps and a small italic note. The card rocks in with overshoot.
// Props: value ("2,400"; prefix/suffix kept: "$12K", "87%"), label, note, x (540), y (top, 250), w (560), startAt (s, 0.3), seconds (count time, 1.2), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {value: '2,400', label: 'DAILY VIEWS', note: 'in one week', x: 540, y: 250, w: 560};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), val = String(props.value ?? defaults.value), label = String(props.label ?? defaults.label).toUpperCase(), note = String(props.note ?? defaults.note), seed = props.seed ?? 3;
  const w = Math.min(900, props.w ?? defaults.w), h = 300, x = props.x ?? defaults.x, y = (props.y ?? defaults.y) + h / 2, a0 = props.startAt ?? .3, dur = props.seconds ?? 1.2;
  const size = Math.min(150, (w - 70) / measure(val, 100, {font: F.head, weight: 900}) * 100);
  const root = st.root.append('g'), card = taped(st, root, w, h, {fill: C.card, seed, tapeFill: C.sky, tapeAt: w / 2 - 110, tapeRot: 7, tapeW: 110});
  const sun = scrap(st, card.body, 120, {fill: C.sun, seed: seed + 2, lift: 0}); sun.attr('transform', `translate(${px(-w / 2 + 120)} ${px(-62)}) scale(1.05 .8)`);
  const num = t(card.body, 0, -8, val, {size, color: C.crimson, anchor: 'middle'});
  t(card.body, 0, h / 2 - 78, label, {font: F.sans, weight: 800, size: 32, color: C.ink, anchor: 'middle', track: .12});
  text(card.body, 0, h / 2 - 34, note, {font: F.italic, weight: 600, size: 30, color: C.umber, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, 360], seed, wob: -7}), [bx, by, br] = boil(fr, seed), q = clamp((fr / 12 - a0) / dur);
    num.text(count(val, 1 - Math.pow(1 - q, 3)));
    place(root, x + bx, y + by, -1.5 + br, p);
  }};
}

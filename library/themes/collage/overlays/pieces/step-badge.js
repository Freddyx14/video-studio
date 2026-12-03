import {rig, pose, place, boil, sheet, scrap, tape, t, C, F, text, measure, frame, px} from './_ov.js';

// STEP BADGE, collage OVERLAY (see-through, top band, centre y 390): a ragged tomato scrap with STEP and a big white numeral spins in with a hard
// overshoot, then a kraft title strip slides out from behind it and the title is set in black Fraunces. For "step one / two / three" beats.
// Props: n (1), title, x (badge centre 170), y (390), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {n: 1, title: 'Open the app', x: 170, y: 390};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 11, n = String(props.n ?? defaults.n), title = String(props.title ?? defaults.title), x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const size = Math.min(60, 640 / measure(title, 100, {font: F.head, weight: 900}) * 100), w = measure(title, size, {font: F.head, weight: 900}) + 150, h = 120;
  const strip = st.root.append('g'), s = sheet(st, strip, w, h, {fill: C.clay, torn: 'tb', seed, lift: 2}); t(strip, 34, size * .34, title, {size, color: C.ink, anchor: 'middle'});
  const badge = st.root.append('g'), sc = scrap(st, badge, 118, {fill: C.crimson, seed: seed + 3, lift: 2, n: 9}); sc.select('path').attr('stroke', C.card).attr('stroke-width', 12).attr('stroke-linejoin', 'round').attr('paint-order', 'stroke');
  t(badge, 0, -34, 'STEP', {font: F.sans, weight: 800, size: 30, color: C.card, anchor: 'middle', track: .2}); t(badge, 0, 62, n, {size: 120, color: C.card, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {seed, wob: 40}), q = pose(fr, 6, outF, {from: [-w * .5, 0], seed: seed + 1, lag: 2, wob: 2}), [bx, by, br] = boil(fr, seed);
    place(strip, x + 100 + w / 2 + bx, y + 6 + by, 1.2 + br, q); place(badge, x + bx, y + by, -8 + br, p);
  }};
}

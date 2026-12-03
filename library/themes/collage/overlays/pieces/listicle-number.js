import {rig, pose, place, boil, sheet, scrap, t, C, F, wrap, measure, frame} from './_ov2.js';

// LISTICLE NUMBER, collage OVERLAY (see-through, top band, centre y 400): a big tomato cut-out scrap with a huge white numeral spins in with a hard overshoot,
// then a kraft strip with the one-line point slides out from behind it (up to two lines of black Fraunces). For "number 3: ..." list beats.
// Props: n (1), line, x (badge centre 190), y (400), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {n: 1, line: 'Your first point goes here', x: 190, y: 400};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 23, n = String(props.n ?? defaults.n), x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const lines = wrap(String(props.line ?? defaults.line), 52, 560, {font: F.head, weight: 900}).slice(0, 2), size = 52, w = Math.max(...lines.map(l => measure(l, size, {font: F.head, weight: 900}))) + 120, h = 60 + lines.length * 62;
  const strip = st.root.append('g'); sheet(st, strip, w, h, {fill: C.clay, torn: 'tb', seed, lift: 2});
  lines.forEach((l, i) => t(strip, 20, -h / 2 + 30 + 44 + i * 62, l, {size, anchor: 'middle'}));
  const badge = st.root.append('g'), sc = scrap(st, badge, 130, {fill: C.crimson, seed: seed + 3, lift: 2, n: 9}); sc.select('path').attr('stroke', C.card).attr('stroke-width', 14).attr('stroke-linejoin', 'round').attr('paint-order', 'stroke');
  const ns = n.length > 1 ? 150 : 200; t(badge, 0, ns * .35, n, {size: ns, color: C.card, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {seed, wob: 45}), q = pose(fr, 6, outF, {from: [-w * .5, 0], seed: seed + 1, lag: 2, wob: 2}), [bx, by, br] = boil(fr, seed);
    place(strip, x + 110 + w / 2 + bx, y + 4 + by, 1.2 + br, q); place(badge, x + bx, y + by, -7 + br, p);
  }};
}

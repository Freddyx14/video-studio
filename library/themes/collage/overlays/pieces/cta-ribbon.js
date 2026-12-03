import {rig, pose, place, boil, sheet, t, C, F, measure, frame, px} from './_ov.js';

// CTA RIBBON, collage OVERLAY (see-through, UNDER the speaker's chin: default centre y 1385, ribbon 120 tall, ends by y ~1470): a tomato paper ribbon with swallow-tail
// ends and folded back-tails in deep tomato, white stitching top and bottom and one line of heavy white Fraunces. It slams in from the right edge with an
// elastic overshoot and rocks; falls at life. For "save this", "follow for more", "link in bio".
// Props: text, x (540), y (1385), color (crimson|sky|ink), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {text: 'Save this for later', x: 540, y: 1385, color: 'crimson'};
const COL = {crimson: [C.crimson, C.wine, C.card], sky: [C.sky, C.ink, C.card], ink: [C.ink, C.umber, C.sun]};

export function mount(el, props = defaults) {
  const {st, pp, outF} = rig(el, props), seed = props.seed ?? 24, str = String(props.text ?? defaults.text), [bg, back, fg] = COL[props.color] ?? COL.crimson, x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const size = Math.min(60, 800 / measure(str, 100, {font: F.head, weight: 900}) * 100), W = measure(str, size, {font: F.head, weight: 900}) + 120, H = 120, tail = 62;
  const root = st.root.append('g'), tails = root.append('g');
  [-1, 1].forEach(s => { const x0 = s * (W / 2 - 8), x1 = s * (W / 2 + tail), nx = s * (W / 2 + tail - 30); tails.append('path').attr('d', `M${x0} ${-H / 2 + 22} L${x1} ${-H / 2 + 22} L${nx} ${22} L${x1} ${H / 2 + 22} L${x0} ${H / 2 + 22}Z`).attr('fill', back).attr('stroke', C.card2).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
    tails.append('path').attr('d', `M${s * (W / 2 - 8)} ${H / 2} L${s * (W / 2 + 6)} ${H / 2 + 22} L${s * (W / 2 - 8)} ${H / 2 + 22}Z`).attr('fill', C.ink).attr('opacity', .45); });
  tails.attr('filter', pp.lift2);
  sheet(st, root, W, H, {fill: bg, torn: 'tb', seed, lift: 2});
  [-1, 1].forEach(s => root.append('line').attr('x1', -W / 2 + 18).attr('x2', W / 2 - 18).attr('y1', s * (H / 2 - 14)).attr('y2', s * (H / 2 - 14)).attr('stroke', fg).attr('stroke-opacity', .7).attr('stroke-width', 3).attr('stroke-dasharray', '12 9'));
  t(root, 0, size * .35, str, {size, color: fg, anchor: 'middle'});
  return {seek(t_) { const fr = frame(t_), p = pose(fr, 1, outF, {from: [900, 0], seed, wob: 4}), [bx, by, br] = boil(fr, seed); place(root, x + bx, y + by, -1.5 + br, p); }};
}

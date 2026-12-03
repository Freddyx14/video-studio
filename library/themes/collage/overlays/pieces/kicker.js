import {rig, pose, place, boil, tape, C, F, measure, frame, px, sheet, t} from './_ov.js';

// KICKER, collage OVERLAY (see-through, top band, default top-left y 290): a small torn label (tomato, sun, sky, ink, paper or pink) with a tape strip on
// one corner, tracked caps and an optional round number scrap stuck on its left. For tagging a beat ("PROOF", "STEP TWO", "NEW"). Pops in with a squash.
// Props: text, number, x (left edge 60), y (centre 290), fill (crimson|sun|sky|ink|paper|pink), size (34), align (left|right), life, seed.
export const meta = {duration: 3, live: true};
export const defaults = {text: 'The proof', number: '', x: 60, y: 290, fill: 'crimson', size: 34};
const FILL = {crimson: [C.crimson, C.card], sun: [C.sun, C.ink], sky: [C.sky, C.card], ink: [C.ink, C.paper], paper: [C.card, C.ink], pink: [C.pink, C.ink]};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), str = String(props.text ?? defaults.text).toUpperCase(), size = props.size ?? 34, seed = props.seed ?? 5, [bg, fg] = FILL[props.fill] ?? FILL.crimson, num = String(props.number ?? '');
  const tw = measure(str, size, {font: F.sans, weight: 800, track: .14}), w = tw + 64, h = size * 1.9, nw = num ? size * 2 : 0, lead = nw * .75, total = w + lead;
  const left = props.align === 'right' ? (props.x ?? 1020) - total : props.x ?? defaults.x, y = props.y ?? defaults.y, cx = left + lead + w / 2;
  const root = st.root.append('g'); sheet(st, root, w, h, {fill: bg, torn: 'lr', seed, lift: 2});
  t(root, 0, size * .36, str, {font: F.sans, weight: 800, size, color: fg, anchor: 'middle', track: .14});
  tape(root, 80, 30, {fill: C.blush}).attr('transform', `translate(${px(w / 2 - 6)} ${px(-h / 2 + 4)}) rotate(32)`);
  if (num) { const nb = root.append('g').attr('transform', `translate(${px(-w / 2 - nw * .1)} 2) rotate(-8)`); nb.append('circle').attr('r', nw / 2).attr('fill', C.sun).attr('stroke', C.card).attr('stroke-width', 5); t(nb, 0, size * .38, num, {size: size * 1.1, color: C.ink, anchor: 'middle'}); }
  return {seek(t_) { const fr = frame(t_), p = pose(fr, 1, outF, {from: [-260, 0], seed, wob: 6}), [bx, by, br] = boil(fr, seed); place(root, cx + bx, y + by, -2 + br, p); }};
}

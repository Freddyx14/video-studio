import {rig, pose, place, boil, sheet, disc, taped, t, C, F, text, wrap, frame, spring, put, px} from './_ov.js';

// COMMENT BUBBLE, collage OVERLAY (see-through, top band y 250-560): a torn white speech bubble with a tail, a sun-yellow initial disc, a mono @name and the
// comment in DM Sans; a tomato paper heart pops on the corner with its count a beat later. The bubble pops in with a hard overshoot and tilts.
// Props: name (@handle), text, likes, x (540), y (top 250), w (800), life, seed.
export const meta = {duration: 3.8, live: true};
export const defaults = {name: '@maya.makes', text: 'wait, this actually works?!', likes: '2.4K', x: 540, y: 250, w: 800};
const HEART = 'M0 22 C-34 -4 -30 -34 -11 -34 C-4 -34 0 -27 0 -25 C0 -27 4 -34 11 -34 C30 -34 34 -4 0 22Z';

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 14, W = props.w ?? defaults.w, lines = wrap(String(props.text ?? defaults.text), 40, W - 200, {font: F.sans, weight: 700}).slice(0, 3), h = 124 + lines.length * 50, x = props.x ?? defaults.x, y = (props.y ?? defaults.y) + h / 2;
  const name = String(props.name ?? defaults.name), likes = String(props.likes ?? defaults.likes);
  const root = st.root.append('g');
  root.append('path').attr('d', `M${-W / 2 + 90} ${h / 2 - 6} L${-W / 2 + 70} ${h / 2 + 58} L${-W / 2 + 160} ${h / 2 - 6}Z`).attr('fill', C.card).attr('stroke', C.card2).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
  sheet(st, root, W, h, {fill: C.card, torn: 'tblr', seed, lift: 2}); root.append('path').attr('d', `M${-W / 2 + 94} ${h / 2 - 8} L${-W / 2 + 76} ${h / 2 + 50} L${-W / 2 + 152} ${h / 2 - 8}Z`).attr('fill', C.card);
  const av = root.append('g').attr('transform', `translate(${px(-W / 2 + 78)} ${px(-h / 2 + 76)})`); av.append('circle').attr('r', 40).attr('fill', C.sun).attr('stroke', C.ink).attr('stroke-width', 3); t(av, 0, 15, name.replace('@', '').charAt(0).toUpperCase(), {size: 46, anchor: 'middle'});
  text(root, -W / 2 + 144, -h / 2 + 52, name, {font: F.mono, weight: 700, size: 28, color: C.umber});
  lines.forEach((l, i) => text(root, -W / 2 + 144, -h / 2 + 106 + i * 50, l, {font: F.sans, weight: 700, size: 40, color: C.ink}));
  const heart = root.append('g'); heart.append('path').attr('d', HEART).attr('transform', 'scale(1.5)').attr('fill', C.crimson).attr('stroke', C.card).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
  text(heart, 58, 14, likes, {font: F.mono, weight: 700, size: 30, color: C.ink});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {seed, wob: -9, from: [0, 60]}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -1.5 + br, p);
    const hp = spring(fr, 10, 6); hp ? put(heart, W / 2 - 150, h / 2 - 8, -6 + hp.e * 20, Math.max(.2, 1 - .7 * hp.e), 1) : heart.attr('display', 'none');
  }};
}

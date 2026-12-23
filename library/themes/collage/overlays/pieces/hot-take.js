import {rig, pose, place, boil, sheet, tape, t, C, F, wrap, sub, frame, px, burstD} from './_ov2.js';

// HOT TAKE, collage OVERLAY (see-through, top band, centre y 400): a tomato torn strip tilted -4 deg with the opinion in white Fraunces, a sun-yellow spiky burst
// stuck on its top-left corner with HOT TAKE in ink that pops a beat later and jitters; a strip of tape across the top right. Props: take, x (540), y (400), w (880), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {take: 'Your spicy opinion goes here', x: 540, y: 400, w: 880};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 24, W = props.w ?? defaults.w, x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const lines = wrap(String(props.take ?? defaults.take), 56, W - 280, {font: F.head, weight: 900}).slice(0, 2), h = 70 + lines.length * 66;
  const root = st.root.append('g'); sheet(st, root, W, h, {fill: C.crimson, torn: 'tblr', seed, lift: 2});
  tape(root, 120, 36, {fill: C.sun}).attr('transform', `translate(${px(W / 2 - 100)} ${px(-h / 2 + 2)}) rotate(8)`);
  lines.forEach((l, i) => t(root, 100, -h / 2 + 34 + 50 + i * 66 - 8, l, {size: 56, color: C.card, anchor: 'middle'}));
  const bu = root.append('g'), bi = bu.append('g'); bi.append('path').attr('d', burstD(112, 12, seed)).attr('fill', C.sun).attr('stroke', C.card).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
  t(bi, 0, -4, 'DATO', {size: 46, anchor: 'middle'}); t(bi, 0, 44, 'PICANTE', {size: 46, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [620, 0], seed, wob: 5}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -4 + br, p);
    if (sub(bu, fr, 7, -W / 2 + 70, -h / 2 + 6, -12, 1, 6)) bi.attr('transform', `rotate(${Math.floor(fr / 2) % 2 ? 3 : -3})`);
  }};
}

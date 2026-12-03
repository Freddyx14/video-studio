import {rig, pose, place, boil, taped, marker, t, C, F, text, measure, frame, spring, put, px} from './_ov.js';

// PRICE SLASH, collage OVERLAY (see-through, top band y 250-520): a taped white price card; the old price sits in grey Fraunces, a tomato marker slash
// draws through it, then the new price slams in big and tomato beside it with a hard overshoot, with a sun-yellow caps scrap ("TODAY ONLY") across the top edge.
// Props: was, now, label, x (540), y (top 250), life, seed. Real prices only.
export const meta = {duration: 3.6, live: true};
export const defaults = {was: '$99', now: '$19', label: 'today only', x: 540, y: 250};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 19, was = String(props.was ?? defaults.was), now = String(props.now ?? defaults.now), label = String(props.label ?? defaults.label).toUpperCase(), x = props.x ?? defaults.x;
  const ws = 78, ns = Math.min(170, 400 / measure(now, 100, {font: F.head, weight: 900}) * 100), ww = measure(was, ws, {font: F.head, weight: 700}), nw = measure(now, ns, {font: F.head, weight: 900});
  const W = ww + nw + 190, H = 260, y = (props.y ?? defaults.y) + H / 2;
  const root = st.root.append('g'), card = taped(st, root, W, H, {fill: C.card, seed, tapeFill: C.pink, tapeAt: W / 2 - 100, tapeRot: 9, tapeW: 110});
  const wx = -W / 2 + 56 + ww / 2; text(card.body, wx, 30, was, {font: F.head, weight: 700, size: ws, color: C.mute, anchor: 'middle'});
  const slash = marker(card.body, [[wx - ww / 2 - 14, 56], [wx + ww / 2 + 14, -34]], {color: C.crimson, width: 12, seed, wob: 1.4});
  const nbox = card.body.append('g'), nx = W / 2 - 56 - nw / 2; t(nbox, 0, ns * .3, now, {size: ns, color: C.crimson, anchor: 'middle'});
  const lw = measure(label, 30, {font: F.sans, weight: 900, track: .14}) + 50, lab = root.append('g'); const ls = taped(st, lab, lw, 58, {fill: C.sun, seed: seed + 3, torn: 'lr', tapeFill: null, lift: 1}); void ls; t(lab, 0, 11, label, {font: F.sans, weight: 900, size: 30, anchor: 'middle', track: .14});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -340], seed, wob: 6}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -1.5 + br, p);
    slash.set((fr - 6) / 3);
    const a = spring(fr, 10, 6); a ? put(nbox, nx, 18, -3 + a.e * 14, Math.max(.2, 1 - .75 * a.e), 1) : nbox.attr('display', 'none');
    lab.attr('transform', `translate(${px(-W / 2 + lw / 2 + 36)} ${px(-H / 2 + 6)}) rotate(-5)`);
  }};
}

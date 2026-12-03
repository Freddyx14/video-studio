import {rig, pose, place, boil, taped, marker, scrap, t, C, F, text, fit, sub, frame} from './_ov2.js';

// LINK CARD, collage OVERLAY (see-through, top band, top y 250, card 190 tall): a white card held by sun-yellow tape slaps in with an elastic overshoot;
// a mono "LINK IN COMMENTS" kicker, the short url in black Fraunces, and a tomato scrap on the right where a hand-drawn arrow draws itself pointing down.
// Props: kicker, url, x (540), y (top 250), w (820), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {kicker: 'LINK IN COMMENTS', url: 'your-link.com', x: 540, y: 250, w: 820};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 21, W = props.w ?? defaults.w, h = 190, x = props.x ?? defaults.x, y = (props.y ?? defaults.y) + h / 2;
  const kicker = String(props.kicker ?? defaults.kicker), url = String(props.url ?? defaults.url);
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card, seed, tapeFill: C.sun, tapeAt: -W / 2 + 100, tapeRot: -7, tapeW: 130});
  text(card.body, -W / 2 + 46, -h / 2 + 70, kicker, {font: F.mono, weight: 700, size: 28, color: C.wine, track: .08});
  t(card.body, -W / 2 + 46, h / 2 - 36, url, {size: fit(url, 76, W - 250, {font: F.head, weight: 900})});
  const badge = card.body.append('g'); scrap(st, badge, 74, {fill: C.crimson, seed: seed + 2, lift: 1, n: 8});
  const sh = marker(badge, [[0, -34], [2, 30]], {color: C.card, width: 11, seed}), hd = marker(badge, [[-24, 6], [1, 34], [26, 5]], {color: C.card, width: 11, seed: seed + 1});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -160], seed, wob: 4}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -1.5 + br, p);
    sub(badge, fr, 6, W / 2 - 96, 8, 8, 1, 6); sh.set((fr - 9) / 4); hd.set((fr - 13) / 3);
  }};
}

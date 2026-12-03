import {rig, pose, place, boil, taped, marker, t, C, F, text, wrap, measure, fit, frame, px} from './_ov2.js';

// DEFINITION CARD, collage OVERLAY (see-through, top band, top y 250): a white taped card; the TERM is set big in black Fraunces with a sun-yellow marker swipe drawn
// behind it, a small mono part-of-speech beside it, and the short meaning in DM Sans below (up to 3 lines). Props: term, pos, meaning, x (540), y (top 250), w (880), life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {term: 'Hook', pos: 'noun', meaning: 'The first line that makes someone stop scrolling.', x: 540, y: 250, w: 880};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 28, W = props.w ?? defaults.w, x = props.x ?? defaults.x, term = String(props.term ?? defaults.term);
  const lines = wrap(String(props.meaning ?? defaults.meaning), 40, W - 100, {font: F.sans, weight: 600}).slice(0, 3), h = 190 + lines.length * 52, y = (props.y ?? defaults.y) + h / 2;
  const ts = fit(term, 96, W - 330, {font: F.head, weight: 900}), tw = measure(term, ts, {font: F.head, weight: 900});
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card, seed, tapeFill: C.sun, tapeAt: W / 2 - 110, tapeRot: 8});
  const sw = marker(card.body, [[-W / 2 + 40, -h / 2 + 98], [-W / 2 + 70 + tw * 1.06, -h / 2 + 94]], {color: C.sun, width: ts * .56, seed, wob: 1.5});
  t(card.body, -W / 2 + 52, -h / 2 + 52 + ts * .72, term, {size: ts});
  const ps = card.body.append('g'); text(ps, 0, 0, String(props.pos ?? defaults.pos), {font: F.mono, weight: 700, size: 28, color: C.wine});
  ps.attr('transform', `translate(${px(-W / 2 + 52 + tw + 62)} ${px(-h / 2 + 52 + ts * .72)})`);
  lines.forEach((l, i) => text(card.body, -W / 2 + 52, -h / 2 + 172 + ts * .3 + i * 52, l, {font: F.sans, weight: 600, size: 40, color: C.ink}));
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [-520, 0], seed, wob: 4}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -1.2 + br, p); sw.set((fr - 5) / 5); ps.attr('display', fr >= 9 ? null : 'none');
  }};
}

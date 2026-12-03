import {rig, pose, place, boil, taped, t, C, F, text, wrap, frame, px} from './_ov.js';

// PULL-QUOTE SCRAP, collage OVERLAY (see-through, top band y 250-590): a torn scrap of sand paper with a fat tomato quotation disc, the quote in
// italic Fraunces (it shrinks to fit the band), a mono attribution and a tape strip. It drops in from above with a tilt.
// Props: quote, by, x (540), y (top, 250), w (860), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {quote: 'Done is better than perfect.', by: 'the one rule', x: 540, y: 250, w: 860};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), q = String(props.quote ?? defaults.quote), by = String(props.by ?? defaults.by), seed = props.seed ?? 6, W = Math.min(940, props.w ?? defaults.w);
  let size = 56, lines; for (; size >= 36; size -= 2) { lines = wrap(q, size, W - 200, {font: F.italic, weight: 700}); if (lines.length * size * 1.18 + 130 <= 330) break; }
  const h = Math.max(190, lines.length * size * 1.18 + 130), x = props.x ?? defaults.x, y = (props.y ?? defaults.y) + h / 2;
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.stone, seed, tapeFill: C.crimson, tapeAt: -W / 2 + 120, tapeRot: -8, tapeW: 110});
  const qm = card.body.append('g').attr('transform', `translate(${px(-W / 2 + 74)} ${px(-h / 2 + 76)}) rotate(-6)`);
  qm.append('circle').attr('r', 46).attr('fill', C.crimson); t(qm, 0, 64, '“', {size: 150, color: C.card, anchor: 'middle'});
  lines.forEach((l, i) => text(card.body, -W / 2 + 140, -h / 2 + 66 + i * size * 1.18 + size * .3, l.replace(/\*/g, ''), {font: F.italic, weight: 700, size, color: C.ink}));
  text(card.body, -W / 2 + 140, h / 2 - 28, '— ' + by.toUpperCase(), {font: F.mono, weight: 500, size: 26, color: C.umber, track: .08});
  return {seek(t_) { const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -420], seed, wob: 8}), [bx, byy, br] = boil(fr, seed); place(root, x + bx, y + byy, 1.6 + br, p); }};
}

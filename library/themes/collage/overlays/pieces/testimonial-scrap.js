import {rig, pose, place, boil, taped, C, F, text, wrap, measure, sub, frame, starD} from './_ov2.js';

// TESTIMONIAL SCRAP, collage OVERLAY (see-through, top band, top y 250): a torn cream sheet with a tomato quote mark, five paper stars that pop in one after another
// (sun-yellow, ink outline), the quote in Fraunces italic (up to 3 lines) and the name on a kraft strip. All text is props, defaults are neutral placeholders (no real
// customer, no figures). Props: quote, name, stars (5), x (540), y (top 250), w (860), life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {quote: 'Your customer’s own words go here.', name: 'Customer name', stars: 5, x: 540, y: 250, w: 860};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 29, W = props.w ?? defaults.w, x = props.x ?? defaults.x, ns = Math.max(0, Math.min(5, Math.round(props.stars ?? defaults.stars)));
  const lines = wrap(String(props.quote ?? defaults.quote), 46, W - 110, {font: F.italic, weight: 600}).slice(0, 3), h = 130 + lines.length * 60 + 80, y = (props.y ?? defaults.y) + h / 2;
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card2, seed, tapeFill: C.blush, tapeAt: -W / 2 + 100, tapeRot: -9});
  text(card.body, W / 2 - 40, -h / 2 + 150, '”', {font: F.head, weight: 900, size: 190, color: C.crimson, anchor: 'end', opacity: .9});
  const stars = []; for (let i = 0; i < ns; i++) { const g = card.body.append('g'); g.append('path').attr('d', starD(30, seed + i)).attr('fill', C.sun).attr('stroke', C.ink).attr('stroke-width', 3).attr('stroke-linejoin', 'round'); stars.push(g); }
  lines.forEach((l, i) => text(card.body, -W / 2 + 54, -h / 2 + 150 + i * 60, l, {font: F.italic, weight: 600, size: 46, color: C.ink}));
  const nm = String(props.name ?? defaults.name), nw = measure(nm, 30, {font: F.sans, weight: 800}) + 50, tag = card.body.append('g');
  tag.append('path').attr('d', `M${-nw / 2} -26 L${nw / 2 - 4} -28 L${nw / 2} 26 L${-nw / 2 + 5} 28Z`).attr('fill', C.clay);
  text(tag, 0, 11, nm, {font: F.sans, weight: 800, size: 30, color: C.ink, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -160], seed, wob: 6}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, 1.4 + br, p);
    stars.forEach((g, i) => sub(g, fr, 7 + i * 2, -W / 2 + 64 + i * 66, -h / 2 + 76, (i % 2 ? 6 : -6), 1, 5));
    sub(tag, fr, 9 + ns * 2, -W / 2 + 54 + nw / 2, h / 2 - 48, -2, 1, 6);
  }};
}

import {rig, pose, place, boil, taped, scrap, t, C, F, text, wrap, sub, frame, px, personGlyph} from './_ov2.js';

// POST CARD, collage OVERLAY (see-through, top band y 250-580): a social-post style white card on the table, a pink avatar scrap with a cut-out person,
// a display name, a mono handle (neutral default, no real account), the post text in DM Sans and a footer row of three paper icons (heart pops tomato, bubble, share).
// No counts, no numbers. Props: name, handle, text, x (540), y (top 250), w (860), life, seed.
export const meta = {duration: 3.8, live: true};
export const defaults = {name: 'Your name', handle: 'your handle', text: 'Your short post goes here.', x: 540, y: 250, w: 860};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 22, W = props.w ?? defaults.w, x = props.x ?? defaults.x;
  const lines = wrap(String(props.text ?? defaults.text), 38, W - 120, {font: F.sans, weight: 700}).slice(0, 3), h = 128 + lines.length * 50 + 84, y = (props.y ?? defaults.y) + h / 2;
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card, seed, tapeFill: C.blush, tapeAt: W / 2 - 110, tapeRot: 9});
  const av = card.body.append('g'); scrap(st, av, 50, {fill: C.pink, seed: seed + 1, lift: 1, n: 9}); personGlyph(av, 50, C.card);
  t(card.body, -W / 2 + 150, -h / 2 + 70, String(props.name ?? defaults.name), {size: 38});
  text(card.body, -W / 2 + 150, -h / 2 + 106, String(props.handle ?? defaults.handle), {font: F.mono, weight: 700, size: 26, color: C.umber});
  lines.forEach((l, i) => text(card.body, -W / 2 + 60, -h / 2 + 168 + i * 50, l, {font: F.sans, weight: 700, size: 38, color: C.ink}));
  const fy = h / 2 - 44, heart = card.body.append('g'), bub = card.body.append('g'), shr = card.body.append('g');
  heart.append('path').attr('d', 'M0 20 C-30 -4 -26 -30 -10 -30 C-4 -30 0 -24 0 -22 C0 -24 4 -30 10 -30 C26 -30 30 -4 0 20Z').attr('fill', C.crimson).attr('stroke', C.card).attr('stroke-width', 4).attr('stroke-linejoin', 'round');
  bub.append('path').attr('d', 'M-26 -20 H26 Q32 -20 32 -14 V10 Q32 16 26 16 H0 L-14 30 V16 H-26 Q-32 16 -32 10 V-14 Q-32 -20 -26 -20Z').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
  shr.append('path').attr('d', 'M-26 14 V-10 H-8 M-26 14 H22 V-10 M0 -34 V6 M-14 -22 L0 -36 L14 -22').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -150], seed, wob: -5}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, 1.2 + br, p);
    sub(av, fr, 5, -W / 2 + 80, -h / 2 + 76, -6, 1, 6); sub(bub, fr, 9, -W / 2 + 270, fy, 0, 1, 5); sub(shr, fr, 11, -W / 2 + 400, fy, 0, 1, 5); sub(heart, fr, 14, -W / 2 + 120, fy, -8, 1.15, 6);
  }};
}

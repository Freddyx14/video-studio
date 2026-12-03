import {rig, pose, place, boil, t, taped, marker, tape, C, F, text, measure, frame, px} from './_ov.js';

// NAME TAG, collage OVERLAY (see-through, UNDER the speaker's chin: default centre y 1385, card 170 tall, ends by y 1470): a white card held down by two strips of
// tape slaps in from the left with an elastic overshoot; the name is set in black Fraunces, a sun-yellow marker swipe draws behind the role.
// Props: name, role, x (card centre 330), y (1385), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {name: '{me.name}', role: '{me.role}', x: 330, y: 1385};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), name = String(props.name ?? defaults.name), role = String(props.role ?? defaults.role), seed = props.seed ?? 4;
  const ns = Math.min(70, 560 / measure(name, 100, {font: F.head, weight: 900}) * 100), rs = 34, rw = measure(role, rs, {font: F.italic, weight: 600});
  const w = Math.max(measure(name, ns, {font: F.head, weight: 900}) * 1.08, rw + 20) + 100, h = 170;
  const x = Math.min(1020 - w / 2, Math.max(60 + w / 2, props.x ?? defaults.x)), y = props.y ?? defaults.y;
  const root = st.root.append('g'), card = taped(st, root, w, h, {fill: C.card, seed, tapeFill: C.blush, tapeAt: -w / 2 + 70, tapeRot: -14, tapeW: 120});
  tape(card.g, 120, 38, {fill: C.sun}).attr('transform', `translate(${px(w / 2 - 70)} ${px(-h / 2 + 4)}) rotate(11)`);
  t(card.body, -w / 2 + 44, -h / 2 + 84, name, {size: ns});
  const hl = card.body.append('g'), sw = marker(hl, [[-w / 2 + 40, h / 2 - 40], [-w / 2 + 64 + rw * 1.14, h / 2 - 44]], {color: C.sun, width: 36, seed: seed + 3, wob: 1.5});
  text(card.body, -w / 2 + 46, h / 2 - 32, role, {font: F.italic, weight: 600, size: rs, color: C.ink});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [-620, 0], seed, wob: 5}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -2 + br, p);
    sw.set((fr - 6) / 5);
  }};
}

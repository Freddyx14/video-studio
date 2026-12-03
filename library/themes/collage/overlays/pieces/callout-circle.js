import {rig, pose, place, boil, taped, handArrow, handCircle, C, F, text, wrap, frame, FPS, px} from './_ov.js';

// CALLOUT, collage OVERLAY (see-through): a taped note ("look here") with a hand-drawn dashed tomato circle that draws itself round whatever `target`
// points at and a dashed ink arrow from the note to it. The note drops in first (elastic), the arrow draws, then the circle; everything falls at life.
// Default: note in the top band (centre 330, 340), target to the right of the speaker's head (centre 790, 560, ring 200x120). Keep target off the speaker's face.
// Props: text, note [x, y] (centre), target [x, y], size [w, h] (ring), w (note width 460), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {text: 'Look at this part', note: [330, 340], target: [790, 560], size: [200, 120], w: 460};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 8, [nx, ny] = props.note ?? defaults.note, [tx, ty] = props.target ?? defaults.target, [rw, rh] = props.size ?? defaults.size, W = props.w ?? defaults.w;
  const lines = wrap(String(props.text ?? defaults.text), 42, W - 70, {font: F.head, weight: 900}), h = lines.length * 52 + 66;
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card, seed, tapeFill: C.sun, tapeAt: -W / 2 + 90, tapeRot: -10, tapeW: 110});
  lines.forEach((l, i) => text(card.body, 0, -h / 2 + 62 + i * 52, l, {font: F.head, weight: 900, size: 42, color: C.ink, anchor: 'middle'}));
  const ang = Math.atan2(ty - ny, tx - nx), sx = nx + Math.cos(ang) * (W / 2 + 6) * .8, sy = ny + Math.min(h / 2, Math.max(-h / 2, Math.sin(ang) * 400)) + 6;
  const ex = tx - Math.cos(ang) * (rw / 2 + 62), ey = ty - Math.sin(ang) * (rh / 2 + 50), pts = [[sx, sy], [(sx + ex) / 2 + 20, Math.max(sy, ey) + 40], [ex, ey]];
  const halo = handArrow(st, st.root, ...pts, {color: C.card, width: 13, seed}), arrow = handArrow(st, st.root, ...pts, {color: C.ink, width: 5.5, seed});
  const ring = handCircle(st, st.root, {cx: tx, cy: ty, w: rw, h: rh}, {seed, color: C.crimson});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -300], seed, wob: 6}), [bx, by, br] = boil(fr, seed);
    place(root, nx + bx, ny + by, -2 + br, p); halo.seek(fr, 7, 6, outF); arrow.seek(fr, 7, 6, outF); ring.seek(fr, 13, 8, outF);
  }};
}

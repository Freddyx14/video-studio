import {rig, pose, place, boil, sheet, tape, marker, t, C, F, measure, frame, px} from './_ov2.js';

// BEFORE / AFTER TAG, collage OVERLAY (see-through, top band, centre y 330): two small torn tabs side by side. BEFORE (kraft, ink type) drops in first tilted left,
// an ink hand-drawn arrow draws itself across, then AFTER (tomato, white type, taped, bigger) overshoots in tilted right. Props: before, after, x (540), y (330), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {before: 'BEFORE', after: 'AFTER', x: 540, y: 330};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 25, a = String(props.before ?? defaults.before), b = String(props.after ?? defaults.after), x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const sA = 52, sB = 60, wA = measure(a, sA, {font: F.head, weight: 900}) + 90, wB = measure(b, sB, {font: F.head, weight: 900}) + 110, gap = 130, tot = wA + wB + gap, x0 = x - tot / 2;
  const ta = st.root.append('g'); sheet(st, ta, wA, 100, {fill: C.clay, torn: 'tblr', seed, lift: 2}); t(ta, 0, sA * .34, a, {size: sA, anchor: 'middle'});
  const tb = st.root.append('g'); sheet(st, tb, wB, 118, {fill: C.crimson, torn: 'tblr', seed: seed + 2, lift: 2}); t(tb, 0, sB * .34, b, {size: sB, color: C.card, anchor: 'middle'});
  tape(tb, 110, 34, {fill: C.sun}).attr('transform', `translate(${px(wB / 2 - 40)} -58) rotate(10)`);
  const ar = st.root.append('g'), s1 = marker(ar, [[-44, 4], [0, -2], [42, 2]], {color: C.ink, width: 9, seed}), s2 = marker(ar, [[18, -26], [46, 2], [14, 28]], {color: C.ink, width: 9, seed: seed + 1});
  return {seek(t_) {
    const fr = frame(t_), pA = pose(fr, 1, outF, {from: [-300, 0], seed, wob: 6}), pB = pose(fr, 12, outF, {from: [300, 0], seed: seed + 1, lag: 2, wob: -7}), pR = pose(fr, 1, outF, {seed: seed + 2, wob: 0, lag: 1}), [bx, by, br] = boil(fr, seed);
    place(ta, x0 + wA / 2 + bx, y + by, -4 + br, pA); place(tb, x0 + wA + gap + wB / 2 + bx, y + by, 3 + br, pB);
    place(ar, x0 + wA + gap / 2, y + by, 0, fr >= 6 ? pR : null); s1.set((fr - 6) / 4); s2.set((fr - 9) / 3);
  }};
}

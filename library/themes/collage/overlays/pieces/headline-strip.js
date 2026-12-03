import {rig, pose, place, boil, sheet, tape, t, C, F, measure, frame, px} from './_ov.js';

// HEADLINE STRIP, collage OVERLAY (see-through, top band, y 262-520): one or two torn strips of paper lie across the frame at opposite tilts, each with a
// line of heavy black (or white-on-tomato) Fraunces cut to fit the width, taped at the ends. The strips slam in from opposite edges one after the other.
// Props: lines (["It took me", "ten years"]), x (540), y (top 262), w (max 920), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {lines: ['It took me', 'ten years'], x: 540, y: 262, w: 920};
const FILLS = [[C.clay, C.ink], [C.crimson, C.card], [C.card, C.ink]];

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 21, ls = (props.lines ?? defaults.lines).slice(0, 2), MW = props.w ?? defaults.w, x = props.x ?? defaults.x, y0 = props.y ?? defaults.y;
  const size = Math.min(88, ...ls.map(l => (MW - 90) / measure(l, 100, {font: F.head, weight: 900}) * 100)), H = size * 1.45;
  const rows = ls.map((l, i) => { const w = measure(l, size, {font: F.head, weight: 900}) + 90, g = st.root.append('g'), [bg, fg] = FILLS[i % 3];
    sheet(st, g, w, H, {fill: bg, torn: 'lr', seed: seed + i * 4, lift: 2}); t(g, 0, size * .34, l, {size, color: fg, anchor: 'middle'});
    tape(g, 96, 32, {fill: i ? C.sun : C.blush}).attr('transform', `translate(${px(-w / 2 + 16)} ${px(-H / 2 + 4)}) rotate(-30)`); tape(g, 96, 32, {fill: i ? C.sky : C.crimson}).attr('transform', `translate(${px(w / 2 - 16)} ${px(H / 2 - 4)}) rotate(-30)`);
    return {g, i, w}; });
  return {seek(t_) {
    const fr = frame(t_), [bx, by, br] = boil(fr, seed);
    rows.forEach(r => place(r.g, x + (r.i ? 26 : -22) + bx, y0 + H / 2 + r.i * (H + 8) + by, (r.i ? 1.6 : -1.8) + br, pose(fr, 1 + r.i * 3, outF, {from: [r.i ? 900 : -900, 0], seed: seed + r.i, lag: r.i * 2, wob: 3})));
  }};
}

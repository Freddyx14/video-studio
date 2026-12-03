import {rig, pose, place, boil, taped, t, C, F, text, fit, sub, frame} from './_ov2.js';

// STEP CARD, collage OVERLAY (see-through, top band, top y 250, card 232 tall): a white taped card, mono "STEP 2 OF 5" in wine, the step title in black Fraunces
// and a progress strip of paper cells under it: finished cells pop tomato one after another, the current cell is sun-yellow and keeps pulsing on the stepped clock.
// Props: n (2), of (5), title, x (540), y (top 250), w (820), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {n: 2, of: 5, title: 'Add your idea', x: 540, y: 250, w: 820};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 26, W = props.w ?? defaults.w, h = 232, x = props.x ?? defaults.x, y = (props.y ?? defaults.y) + h / 2;
  const M = Math.max(2, Math.min(10, Math.round(props.of ?? defaults.of))), N = Math.max(1, Math.min(M, Math.round(props.n ?? defaults.n))), title = String(props.title ?? defaults.title);
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card, seed, tapeFill: C.blush, tapeAt: -W / 2 + 90, tapeRot: -6});
  text(card.body, -W / 2 + 46, -h / 2 + 68, `STEP ${N} OF ${M}`, {font: F.mono, weight: 700, size: 30, color: C.wine, track: .08});
  t(card.body, -W / 2 + 46, -h / 2 + 136, title, {size: fit(title, 62, W - 100, {font: F.head, weight: 900})});
  const cw = (W - 92 - (M - 1) * 10) / M, cells = [];
  for (let i = 0; i < M; i++) {
    const g = card.body.append('g'), cx = -W / 2 + 46 + cw / 2 + i * (cw + 10);
    g.append('rect').attr('x', -cw / 2).attr('y', -13).attr('width', cw).attr('height', 26).attr('rx', 4).attr('fill', i < N - 1 ? C.crimson : i === N - 1 ? C.sun : C.stone).attr('stroke', i === N - 1 ? C.ink : 'none').attr('stroke-width', 3);
    cells.push([g, cx]);
  }
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, 140], seed, wob: 3}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, 1 + br, p);
    cells.forEach(([g, cx], i) => sub(g, fr, 6 + i * 2, cx, h / 2 - 46, 0, i === N - 1 && fr > 6 + i * 2 + 6 && Math.floor(fr / 3) % 2 ? 1.1 : 1, 5));
  }};
}

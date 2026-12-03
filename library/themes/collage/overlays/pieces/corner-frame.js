import {rig, pose, place, boil, sheet, t, C, F, text, measure, frame, spring, put, tape, px} from './_ov.js';

// CORNER FRAME, collage OVERLAY (see-through): four kraft photo-corner mounts, as if the video were a snapshot stuck in an album, snap onto the corners of
// a frame (default x 60-1020, y 232-1150, above the app's button column), one after another (2 frames apart, hard overshoot, each from its own corner).
// Only the corners are drawn, so the middle (the speaker's face) stays clear. Optional torn caps labels beside the top-left and bottom-left corners.
// Props: labels ["TAKE 01", "RAW, NO FILTER"], x0, y0, x1, y1, leg (130), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {labels: ['TAKE 01', ''], x0: 60, y0: 232, x1: 1020, y1: 1150, leg: 130};

export function mount(el, props = defaults) {
  const {st, pp, outF} = rig(el, props), seed = props.seed ?? 22, {x0, y0, x1, y1} = {...defaults, ...props}, L = props.leg ?? defaults.leg, labels = props.labels ?? defaults.labels;
  const corners = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]].map(([cx, cy, sx, sy], i) => {
    const g = st.root.append('g'), b = g.append('g');
    const d = `M0 0 L${L} 0 L0 ${L}Z`, body = b.append('g').attr('filter', pp.lift2);
    body.append('path').attr('d', d).attr('transform', 'translate(-3 -3)').attr('fill', C.card2); body.append('path').attr('d', d).attr('fill', i % 2 ? C.clay : C.crimson); body.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4);
    return {g, cx, cy, sx, sy, i}; });
  const labs = labels.map((s, i) => { if (!s) return null; const str = String(s).toUpperCase(), w = measure(str, 28, {font: F.mono, weight: 700, track: .1}) + 44, g = st.root.append('g'); sheet(st, g, w, 58, {fill: C.card, torn: 'lr', seed: seed + 5 + i, lift: 2}); text(g, 0, 10, str, {font: F.mono, weight: 700, size: 28, color: C.ink, anchor: 'middle', track: .1});
    tape(g, 70, 26, {fill: C.sun}).attr('transform', `translate(${px(-w / 2 + 8)} -26) rotate(-28)`); return {g, w, i}; });
  return {seek(t_) {
    const fr = frame(t_), [bx, by, br] = boil(fr, seed);
    corners.forEach(c => { const a = spring(fr, 1 + c.i * 2, 5); let dx = 0, dy = 0, op = 1, rot = 0;
      const p = pose(fr, 1 + c.i * 2, outF, {from: [-c.sx * 200, -c.sy * 200], seed: seed + c.i, lag: c.i, wob: 0}); if (!a || !p) { c.g.attr('display', 'none'); return; }
      void dx; void dy; void op; void rot;
      c.g.attr('display', null).attr('opacity', p.op >= .999 ? null : p.op.toFixed(2)).attr('transform', `translate(${px(c.cx + p.dx + bx * .5)} ${px(c.cy + p.dy + by * .5)}) scale(${(c.sx * Math.max(.3, 1 - .35 * a.e)).toFixed(3)} ${(c.sy * Math.max(.3, 1 - .35 * a.e)).toFixed(3)}) rotate(${(p.rot * c.sx * c.sy).toFixed(2)})`); });
    labs.forEach(l => { if (!l) return; const p = pose(fr, 9 + l.i * 2, outF, {from: [0, l.i ? 80 : -80], seed: seed + 9 + l.i, lag: 2, wob: 6}); place(l.g, l.i ? x0 + 40 + l.w / 2 + 130 + bx : x0 + 150 + l.w / 2 + bx, l.i ? y1 - 40 + by : y0 + 44 + by, (l.i ? 2 : -2) + br, p); });
  }};
}

import {rig, pose, place, boil, sheet, tape, t, C, F, text, measure, frame, spring, put, starD, px} from './_ov.js';

// RATING CUT-OUT, collage OVERLAY (see-through, top band y 250-480): five stars cut from paper (sun yellow with a white cut border; a partly
// filled last star for 4.8; the rest pale with a dashed outline) lie on a taped kraft strip and pop on one after another (2 frames apart, hard overshoot);
// the rating in black Fraunces and a mono review count sit under them. Props: rating (4.8), count ("2,310 reviews"), x (540), y (top 250), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {rating: 4.8, count: '2,310 reviews', x: 540, y: 250};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 20, R = Math.max(0, Math.min(5, +(props.rating ?? defaults.rating))), x = props.x ?? defaults.x, W = 760, H = 230, y = (props.y ?? defaults.y) + H / 2, cnt = String(props.count ?? defaults.count);
  const root = st.root.append('g'); sheet(st, root, W, H, {fill: C.clay, torn: 'lr', seed, lift: 2}); tape(root, 120, 36, {fill: C.sky}).attr('transform', `translate(${px(-W / 2 + 90)} ${px(-H / 2 + 6)}) rotate(-8)`);
  const stars = [0, 1, 2, 3, 4].map(i => { const g = root.append('g'), d = starD(54, seed + i * 3), fillQ = Math.max(0, Math.min(1, R - i)), cid = st.uid('star');
    g.append('path').attr('d', d).attr('fill', C.paper).attr('stroke', C.card2).attr('stroke-width', 10).attr('stroke-linejoin', 'round');
    if (fillQ < 1) g.append('path').attr('d', d).attr('fill', 'none').attr('stroke', C.umber).attr('stroke-opacity', .6).attr('stroke-width', 3).attr('stroke-dasharray', '8 7');
    if (fillQ > 0) { st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -60).attr('y', -60).attr('width', 120 * fillQ).attr('height', 120); g.append('path').attr('d', d).attr('fill', C.sun).attr('clip-path', `url(#${cid})`); }
    return {g, i}; });
  t(root, -W / 2 + 120, H / 2 - 36, R.toFixed(1), {size: 76, anchor: 'middle'}); text(root, -W / 2 + 214, H / 2 - 40, cnt.toUpperCase(), {font: F.mono, weight: 700, size: 28, color: C.ink, track: .06});
  void measure;
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, 300], seed, wob: 3}), [bx, by, br] = boil(fr, seed);
    place(root.attr('data-x', 0), x + bx, y + by, -1 + br, p);
    stars.forEach(({g, i}) => { const a = spring(fr, 4 + i * 2, 5); a ? put(g, -W / 2 + 130 + i * 125, -34, (i % 2 ? 5 : -5) + a.e * 40, Math.max(.2, 1 - .8 * a.e), 1) : g.attr('display', 'none'); });
  }};
}

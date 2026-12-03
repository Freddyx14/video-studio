import {rig, pose, place, boil, disc, sheet, t, C, F, hash, frame, spring, put, measure, px} from './_ov.js';

// FACE STICKER, collage OVERLAY (see-through, top band, default right of the speaker's head: centre 830, 410): an emoji-like die-cut sticker, a sun-yellow
// disc with a white border and cut-out features drawn in ink and tomato (face: smile | wow | wink | love | cool), plus ink spark dashes that jitter
// round it, slapped on with a hard overshoot and a tilt. An optional tomato word strip sticks across the bottom. Falls at life.
// Props: face, word, x (830), y (410), r (110), life, seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {face: 'wow', word: '', x: 830, y: 410, r: 110};
const HEART = 'M0 20 C-30 -4 -26 -30 -10 -30 C-4 -30 0 -24 0 -22 C0 -24 4 -30 10 -30 C26 -30 30 -4 0 20Z';

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 18, r = props.r ?? defaults.r, k = r / 110, face = props.face ?? defaults.face, word = String(props.word ?? '').toUpperCase(), x = props.x ?? defaults.x, y = props.y ?? defaults.y;
  const root = st.root.append('g'), s = root.append('g').attr('transform', `scale(${k})`); disc(st, s, 110, C.sun, {seed, n: 18});
  const f = s.append('g'), ink = {fill: C.ink}, eye = (cx, rx = 11, ry = 17) => f.append('ellipse').attr('cx', cx).attr('cy', -16).attr('rx', rx).attr('ry', ry).attr('fill', C.ink);
  f.append('circle').attr('cx', -62).attr('cy', 22).attr('r', 15).attr('fill', C.pink).attr('opacity', .8); f.append('circle').attr('cx', 62).attr('cy', 22).attr('r', 15).attr('fill', C.pink).attr('opacity', .8);
  if (face === 'love') [-36, 36].forEach(cx => f.append('path').attr('d', HEART).attr('transform', `translate(${cx} -14) scale(1.1)`).attr('fill', C.crimson));
  else if (face === 'cool') { f.append('rect').attr('x', -66).attr('y', -34).attr('width', 54).attr('height', 34).attr('rx', 9).attr('fill', C.ink); f.append('rect').attr('x', 12).attr('y', -34).attr('width', 54).attr('height', 34).attr('rx', 9).attr('fill', C.ink); f.append('path').attr('d', 'M-12 -24 L12 -24').attr('stroke', C.ink).attr('stroke-width', 7); }
  else if (face === 'wink') { eye(-34); f.append('path').attr('d', 'M18 -14 Q36 -34 54 -14').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 9).attr('stroke-linecap', 'round'); }
  else { eye(-34); eye(34); }
  const m = f.append('path').attr('fill', face === 'wow' ? C.ink : 'none').attr('stroke', C.ink).attr('stroke-width', 9).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  m.attr('d', face === 'wow' ? 'M-22 34 A22 28 0 1 0 22 34 A22 28 0 1 0 -22 34Z' : 'M-44 24 Q0 78 44 24');
  if (face === 'wow') f.append('ellipse').attr('cx', 0).attr('cy', 46).attr('rx', 11).attr('ry', 13).attr('fill', C.crimson);
  const sparks = root.append('g').attr('stroke', C.ink).attr('stroke-width', 9).attr('stroke-linecap', 'round'), lines = [...Array(7)].map(() => sparks.append('line'));
  let wl = null; if (word) { const w = measure(word, 34, {font: F.sans, weight: 900, track: .12}) + 50; wl = st.root.append('g'); sheet(st, wl, w, 62, {fill: C.crimson, torn: 'lr', seed: seed + 3, lift: 2}); t(wl, 0, 12, word, {font: F.sans, weight: 900, size: 34, color: C.card, anchor: 'middle', track: .12}); }
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {seed, wob: 30}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, 7 + br, p, 1);
    const sa = spring(fr, 5, 4), j = fr % 2;
    if (!sa || (p && p.op < .05)) sparks.attr('display', 'none');
    else { sparks.attr('display', null).attr('opacity', p?.op ?? 1); lines.forEach((l, i) => { const an = -Math.PI * .95 + i / 6 * Math.PI * 1.9 - .4, r0 = (r + 36 + j * 8) * 1, r1 = r0 + 24 + hash(i + j, seed) * 14; l.attr('x1', px(Math.cos(an) * r0)).attr('y1', px(Math.sin(an) * r0)).attr('x2', px(Math.cos(an) * r1)).attr('y2', px(Math.sin(an) * r1)); });
      sparks.attr('transform', `translate(${px(x + (p?.dx ?? 0))} ${px(y + (p?.dy ?? 0))})`); }
    if (wl) { const wp = pose(fr, 8, outF, {from: [0, 80], seed: seed + 6, lag: 2, wob: 8}); place(wl, x + (wp ? 0 : 0) + bx, y + r * .85 + by, -4 + br, wp); }
  }};
}

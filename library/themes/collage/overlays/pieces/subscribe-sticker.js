import {rig, pose, place, boil, disc, t, C, F, hash, frame, spring, put, px} from './_ov.js';

// SUBSCRIBE STICKER, collage OVERLAY (see-through, top band, default right of the speaker's head: centre 830, 410, radius 120): a die-cut tomato sticker with a thick
// white border and a paper bell slaps on with a hard overshoot; the bell then rings (it swings on the stepped clock and settles) and a sun-yellow "1"
// notification dot pops on its shoulder. Falls at life. Props: word (SUBSCRIBE), x, y, r (120), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {word: 'SUBSCRIBE', x: 830, y: 410, r: 120};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 13, r = props.r ?? defaults.r, k = r / 120, x = props.x ?? defaults.x, y = props.y ?? defaults.y, word = String(props.word ?? defaults.word).toUpperCase();
  const root = st.root.append('g'), s = root.append('g').attr('transform', `scale(${k})`); disc(st, s, 120, C.crimson, {seed, n: 16});
  const bell = s.append('g').attr('transform', 'translate(0 -22)');
  const bw = bell.append('g'); bw.attr('transform', 'translate(0 -40)');
  bw.append('path').attr('d', 'M-40 66 C-40 20 -34 -4 0 -8 C34 -4 40 20 40 66 L56 82 L-56 82 Z').attr('fill', C.card).attr('stroke', C.card2).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
  bw.append('circle').attr('cx', 0).attr('cy', -14).attr('r', 9).attr('fill', C.card); bw.append('circle').attr('cx', 0).attr('cy', 98).attr('r', 11).attr('fill', C.card);
  bw.append('path').attr('d', 'M-26 62 C-26 30 -22 12 -8 6').attr('fill', 'none').attr('stroke', C.stone).attr('stroke-width', 5).attr('stroke-linecap', 'round');
  t(s, 0, 88, word, {font: F.sans, weight: 900, size: 25, color: C.card, anchor: 'middle', track: .1});
  const dot = s.append('g'); dot.append('circle').attr('r', 27).attr('fill', C.sun).attr('stroke', C.card).attr('stroke-width', 6); t(dot, 0, 12, '1', {font: F.mono, weight: 700, size: 34, color: C.ink, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {seed, wob: 28}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -6 + br, p);
    const ring = Math.max(0, fr - 6), sw = ring ? Math.sin(ring * 1.5) * 24 * Math.exp(-ring * .13) : 0; bell.attr('transform', `translate(0 -22) rotate(${sw.toFixed(2)})`);
    const d = spring(fr, 9, 5); d ? put(dot, 66, -60, 0, Math.max(.2, 1 - .6 * d.e), 1) : dot.attr('display', 'none');
  }};
}

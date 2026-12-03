import {rig, pose, place, boil, sheet, marker, t, C, F, hash, measure, frame, clamp, px, tape} from './_ov.js';

// SCRIBBLE DIVIDER, collage OVERLAY (see-through, top band, y 330): a tomato marker scribble runs across the frame left to right, drawn in 8 stepped
// pulls (a zig-zag with a second, fainter ink pass under it), then a torn white scrap with a word in black Fraunces slaps onto the middle of it.
// Splits sections ("Part two", "But wait", "The result"). The line is the only thing across the frame; the word scrap is small. Falls at life.
// Props: word, x (540), y (330), w (960), color (crimson|sky|ink|sun), life, seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {word: 'But wait', x: 540, y: 330, w: 960, color: 'crimson'};
const COL = {crimson: C.crimson, sky: C.sky, ink: C.ink, sun: C.sun};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 23, W = Math.min(980, props.w ?? defaults.w), x = props.x ?? defaults.x, y = props.y ?? defaults.y, word = String(props.word ?? defaults.word), col = COL[props.color] ?? C.crimson;
  const root = st.root.append('g'), zig = (amp, off, n) => [...Array(n + 1)].map((_, i) => [-W / 2 + i / n * W, (i % 2 ? amp : -amp) * (.7 + hash(i, seed + off) * .5) + (hash(i, seed + off + 9) - .5) * 6]);
  const under = marker(root, zig(14, 3, 34), {color: C.ink, width: 4, seed: seed + 3, wob: 1.8}).n.attr('opacity', .45), line = marker(root, zig(18, 1, 30), {color: col, width: 12, seed, wob: 2});
  const underM = {n: under}, size = 56, w = measure(word, size, {font: F.head, weight: 900}) + 80, tag = root.append('g'); sheet(st, tag, w, 96, {fill: C.card, torn: 'tblr', seed: seed + 6, lift: 2}); t(tag, 0, size * .34, word, {size, anchor: 'middle'});
  tape(tag, 80, 28, {fill: C.sun}).attr('transform', `translate(${px(-w / 2 + 12)} -42) rotate(-22)`); void underM;
  return {seek(t_) {
    const fr = frame(t_), [bx, by, br] = boil(fr, seed), q = Math.min(1, Math.floor(clamp((fr - 1) / 8) * 8) / 8), p0 = pose(fr, 1, outF, {seed, wob: 0, len: 1}), fall = p0 && outF != null && fr > outF ? p0 : null;
    root.attr('transform', `translate(${px(x + bx + (fall?.dx ?? 0))} ${px(y + by + (fall?.dy ?? 0))}) rotate(${((fall?.rot ?? 0) + br * .4).toFixed(2)})`).attr('opacity', fall ? fall.op.toFixed(2) : null);
    line.set(q); under.attr('display', q > 0 ? null : 'none').attr('stroke-dasharray', `${Math.max(0, q - .04).toFixed(3)} 2`);
    const a = pose(fr, 10, null, {seed, wob: 10}); a ? tag.attr('display', null).attr('transform', `translate(0 0) rotate(${(-2 + a.rot).toFixed(2)}) scale(${a.sc.toFixed(3)})`) : tag.attr('display', 'none');
  }};
}

import {rig, pose, place, boil, sheet, tape, t, C, F, text, measure, frame, px} from './_ov.js';

// TIMESTAMP TAB, collage OVERLAY (see-through, top band, default top-left, tab top y 262): a kraft folder tab with a running mono mm:ss:ff timecode
// (it counts real seconds from `from`, the frames tick at 12 fps) and a caps label on the tab, a tomato tape strip on the corner. Slides in from the left edge.
// Props: label, from (seconds, 0), x (left edge 60), y (top 262), align (left|right), life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {label: 'Chapter 2', from: 42, x: 60, y: 262};
const two = n => String(Math.floor(n)).padStart(2, '0');

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 17, label = String(props.label ?? defaults.label).toUpperCase(), W = 400, H = 120, TW = Math.max(220, measure(label, 28, {font: F.sans, weight: 800, track: .12}) + 60), TH = 46;
  const left = props.align === 'right' ? (props.x ?? 1020) - W : props.x ?? defaults.x, top = props.y ?? defaults.y, cx = left + W / 2;
  const root = st.root.append('g'); const tab = root.append('g').attr('transform', `translate(${px(-W / 2 + TW / 2)} ${px(-H / 2 - TH / 2 + 4)})`); sheet(st, tab, TW, TH + 10, {fill: C.clay, torn: 't', seed, lift: 1});
  t(tab, 0, 9, label, {font: F.sans, weight: 800, size: 28, color: C.ink, anchor: 'middle', track: .12});
  sheet(st, root, W, H, {fill: C.clay, torn: 'lrb', seed: seed + 2, lift: 2});
  const num = text(root, 0, 24, '', {font: F.mono, weight: 700, size: 64, color: C.ink, anchor: 'middle'}); root.append('circle').attr('cx', -W / 2 + 30).attr('cy', -H / 2 + 24).attr('r', 10).attr('fill', C.crimson);
  tape(root, 90, 32, {fill: C.crimson}).attr('transform', `translate(${px(W / 2 - 30)} ${px(H / 2 - 8)}) rotate(-28)`);
  const f0 = (props.from ?? defaults.from);
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [-500, 0], seed, wob: 4}), [bx, by, br] = boil(fr, seed), tt = f0 + t_, secs = Math.floor(tt), ff = Math.min(11, Math.floor((tt - secs) * 12 + 1e-4));
    num.text(`${two(secs / 60)}:${two(secs % 60)}:${two(ff)}`);
    place(root, cx + bx, top + TH + H / 2 - 4 + by, -2 + br, p);
  }};
}

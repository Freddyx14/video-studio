import {rig, pose, place, boil, sheet, t, C, F, text, hash, frame, spring, put, measure, px} from './_ov.js';

// PROGRESS STRIPS, collage OVERLAY (see-through, top band, y 270-440): a row of torn paper strips lies on the table, pale kraft with a dashed outline; one by
// one (every 3 frames from `startAt`) they are covered by a tomato strip that slaps on with overshoot, until `value` of `steps` are done. A label scrap
// sits above and a mono n/steps sun disc at the end. Props: label, steps (5), value (3), x (540), y (top, 270), w (860), startAt (s, .5), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {label: 'Step by step', steps: 5, value: 3, x: 540, y: 270, w: 860};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 15, N = Math.max(2, Math.min(8, props.steps ?? defaults.steps)), V = Math.min(N, props.value ?? defaults.value), W = props.w ?? defaults.w, x = props.x ?? defaults.x, y = (props.y ?? defaults.y), label = String(props.label ?? defaults.label);
  const gap = 12, sw = (W - 70 - gap * (N - 1)) / N, a0 = Math.round((props.startAt ?? .5) * 12);
  const root = st.root.append('g'), lw = measure(label, 44, {font: F.head, weight: 900}) + 64, lab = root.append('g').attr('transform', `translate(${px(-W / 2 + lw / 2 + 10)} 0) rotate(-2)`);
  sheet(st, lab, lw, 78, {fill: C.card, torn: 'tblr', seed, lift: 2}); t(lab, 0, 15, label, {size: 44, anchor: 'middle'});
  const strips = [...Array(N)].map((_, i) => {
    const cx = -W / 2 + 35 + sw / 2 + i * (sw + gap), cy = 96, rot = (hash(i, seed) - .5) * 4;
    const base = root.append('g').attr('transform', `translate(${px(cx)} ${px(cy)}) rotate(${rot.toFixed(2)})`); sheet(st, base, sw, 56, {fill: C.stone, torn: 'lr', seed: seed + i, lift: 1});
    base.append('rect').attr('x', -sw / 2 + 8).attr('y', -20).attr('width', sw - 16).attr('height', 40).attr('fill', 'none').attr('stroke', C.umber).attr('stroke-opacity', .5).attr('stroke-width', 2.5).attr('stroke-dasharray', '9 7');
    const top = root.append('g'); sheet(st, top, sw + 6, 60, {fill: i === V - 1 ? C.sun : C.crimson, torn: 'lr', seed: seed + 30 + i, lift: 2});
    return {top, cx, cy, rot, i};
  });
  const nb = root.append('g'); nb.append('circle').attr('r', 44).attr('fill', C.sun).attr('stroke', C.card).attr('stroke-width', 7); const nt = t(nb, 0, 13, '', {font: F.mono, weight: 700, size: 36, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -200], seed, wob: 3}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, br, p);
    let done = 0;
    strips.forEach(s => { const f0 = a0 + s.i * 3; const a = s.i < V ? spring(fr, f0, 5) : null; if (!a) { s.top.attr('display', 'none'); return; } done++; put(s.top, s.cx, s.cy, s.rot + a.e * 5, Math.max(.2, 1 - .7 * a.e), 1); });
    put(nb, W / 2 - 24, 4, 6, 1, 1); nt.text(`${done}/${N}`).style('font-size', done > 9 ? '30px' : '34px');
  }};
}

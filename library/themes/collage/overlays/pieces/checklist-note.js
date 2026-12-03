import {rig, pose, place, boil, taped, marker, tickPts, C, F, text, measure, frame, clamp, px} from './_ov.js';

// CHECKLIST ON A TORN NOTE, collage OVERLAY (see-through, top band y 250-590): a taped sheet of lined paper with a title and up to four lines; a tomato
// marker tick draws itself beside each line on its `at` time (or every `step` s from `tickAt`), the ticked line gets a sun-yellow highlight swipe.
// Props: title, items ["text" | {text, at}], x (540), y (top 250), w (700), tickAt (0.7 s), step (0.6 s), life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'Before you post', items: ['Hook in 2 seconds', 'Captions on', 'One clear ask'], x: 540, y: 250, w: 700};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 9, items = (props.items ?? defaults.items).slice(0, 4).map((it, i) => typeof it === 'string' ? {text: it, at: (props.tickAt ?? .7) + i * (props.step ?? .6)} : {at: (props.tickAt ?? .7) + i * (props.step ?? .6), ...it});
  const W = props.w ?? defaults.w, pitch = 56, h = 140 + (items.length - 1) * pitch + 30, x = props.x ?? defaults.x, y = (props.y ?? defaults.y) + h / 2;
  const root = st.root.append('g'), card = taped(st, root, W, h, {fill: C.card, seed, tapeFill: C.crimson, tapeAt: 0, tapeRot: 2, tapeW: 130});
  for (let i = 0; i < items.length; i++) card.body.append('line').attr('x1', -W / 2 + 28).attr('x2', W / 2 - 28).attr('y1', -h / 2 + 140 + i * pitch).attr('y2', -h / 2 + 140 + i * pitch).attr('stroke', C.sky).attr('stroke-opacity', .35).attr('stroke-width', 2.5);
  card.body.append('line').attr('x1', -W / 2 + 84).attr('x2', -W / 2 + 84).attr('y1', -h / 2 + 52).attr('y2', h / 2 - 10).attr('stroke', C.crimson).attr('stroke-opacity', .5).attr('stroke-width', 3);
  text(card.body, -W / 2 + 108, -h / 2 + 72, String(props.title ?? defaults.title), {font: F.head, weight: 900, size: 44, color: C.ink});
  const rows = items.map((it, i) => {
    const by = -h / 2 + 140 + i * pitch, tw = measure(it.text, 38, {font: F.sans, weight: 700}), g = card.body.append('g');
    const hl = marker(g, [[-W / 2 + 104, by - 16], [-W / 2 + 112 + tw, by - 18]], {color: C.sun, width: 34, seed: seed + i, wob: 1.2});
    text(g, -W / 2 + 108, by - 4, it.text, {font: F.sans, weight: 700, size: 38, color: C.ink});
    const tk = marker(g, tickPts(-W / 2 + 46, by - 12, 46), {color: C.crimson, width: 9, seed: seed + 20 + i, wob: 1.6});
    return {hl, tk, at: it.at};
  });
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -380], seed, wob: 7}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, 1.2 + br, p);
    rows.forEach(r => { const q = (fr / 12 - r.at) * 12; r.tk.set(q / 4); r.hl.set((q - 2) / 4); });
  }};
}

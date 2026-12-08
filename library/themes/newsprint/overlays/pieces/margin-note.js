import {C, stage, line, wrap, scribble, tape, span, leave, clamp} from '../../kit.js';
import {pop, wob, mono, arrow, strip} from './_np.js';

// A sticky note slapped onto the footage and taped there: a heavy scrawled line (*marked* word in red italic serif),
// then a red marker arrow whips over to the thing it is about and circles it.
// Props: label, note, x, y (note top-left), w, to [x, y] (null = no arrow), size, field (paper = pink note | ink).
export const meta = {duration: 3, live: true};
export const defaults = {label: 'fix this', note: 'Tighter *here*', x: 90, y: 1130, w: 430, to: [770, 1000], size: 74, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), dark = props.field === 'ink', fg = dark ? C.paper : C.ink, x = props.x ?? 90, y = props.y ?? 1130, w = props.w ?? 430, size = props.size ?? 74;
  const arr = wrap(props.note, size, w - 72), h = Math.max(240, 112 + arr.length * size * 1.1 + 40), to = props.to;
  const note = st.root.append('g'); note.append('path').attr('d', `M${x} ${y}H${x + w}V${y + h - 46}L${x + w - 46} ${y + h}H${x}Z`).attr('fill', dark ? C.night : C.blush).attr('filter', st.url('lift'));
  note.append('path').attr('d', `M${x + w} ${y + h - 46}L${x + w - 46} ${y + h}L${x + w - 40} ${y + h - 40}Z`).attr('fill', dark ? C.night2 : C.card).attr('opacity', .75);
  tape(note, x + w / 2, y, {w: 170, h: 46, rot: 2, color: dark ? C.blush : C.fog, opacity: .85});
  mono(note, x + 36, y + 72, `// ${strip(props.label ?? '').toLowerCase()}`, {size: 26, weight: 700, color: dark ? C.blush : C.wine});
  const ls = arr.map((s, i) => line(st, note, s, x + 36, y + 100 + size * .86 + i * size * 1.1, size, {color: fg, accent: dark ? C.blush : C.crimson}));
  let ar = null, ring = null;
  if (to) { const above = to[1] < y, from = above ? [x + w * .82, y - 24] : [to[0] < x ? x - 16 : x + w + 16, y + h * .45], d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, end = [to[0] - (to[0] - from[0]) / d * 100, to[1] - (to[1] - from[1]) / d * 84];
    ar = arrow(st.root.append('g'), from, end, {bend: to[0] > from[0] ? -.25 : .25}); ring = scribble(st.root, to[0], to[1], 82, 62, {width: 9}); }
  const life = props.life ?? meta.duration;
  return {seek(t) { const q = leave(t, life, .26);
    pop(note, x + w / 2, y, span(t, 0, .45), {out: q, from: 1.45, rot: 14, dy: -70, tilt: -3.5 + wob(t, 0, .9)});
    ls.forEach((l, i) => l.set(span(t, .16 + i * .14, .42)));
    ar?.draw(span(t, .45, .35) * (1 - clamp(q * 2))); ring?.draw(span(t, .75, .35) * (1 - clamp(q * 2)));
  }};
}

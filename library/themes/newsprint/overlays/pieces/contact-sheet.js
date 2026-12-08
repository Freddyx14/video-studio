import {C, stage, line, measure, fit, picture, scribble, tape, pad, hash, loadImages, span, leave, clamp} from '../../kit.js';
import {pop, wob, mono, box, pill, burst, strip} from './_np.js';

// A pile of prints slapped onto the table: each frame (your images, or halftone tints) drops big and lands crooked with
// its tape, a red counter pill ticks up with them and the picked one gets a marker ring while the rest step back.
// Props: title, note, count, cols, images, step, startAt, x, y (top), w, field, ratio (frame h/w), pick (ringed at pickAt),
// counter and numbers (false = print no figures at all, for when the count is not a fact), glyph ('play' = a play mark).
export const meta = {duration: 4, live: true};
export const defaults = {title: 'Every *reel*', note: 'pulled in', count: 12, cols: 6, images: [], step: .09, startAt: .25, x: 70, y: 890, w: 875, field: 'paper', ratio: 1.34, pick: null, pickAt: 1.6, counter: true, numbers: true, glyph: ''};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 890, w = props.w ?? 875, n = props.count ?? 12, cols = props.cols ?? 6, ratio = props.ratio ?? 1.34, gap = 16, dark = ['ink', 'wine', 'maroon'].includes(props.field);
  const fw = (w - gap * (cols - 1)) / cols, fh = fw * ratio, foot = props.numbers === false ? 12 : 46, top = y + 134;
  const imgs = await loadImages((props.images ?? []).slice(0, n), 240, Math.round(240 * ratio));
  const ts = fit(props.title ?? '', w - 420, 68), tw = measure(props.title ?? '', ts) + 60, head = st.root.append('g');
  box(st, head, x, y, tw, ts * 1.45, {fill: dark ? C.night : C.card, r: 22}); const ttl = line(st, head, props.title ?? '', x + 30, y + ts * 1.02, ts, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson});
  const note = props.note ? pill(st, st.root, x + tw + 18, y + ts * .72 - 25, strip(props.note).toLowerCase(), {size: 26, bg: C.blush, fg: C.ink}) : null;
  const ctr = props.counter === false ? null : st.root.append('g'); let ct = null; if (ctr) { box(st, ctr, x + w - 180, y + 8, 180, 76, {fill: C.crimson, r: 38}); ct = mono(ctr, x + w - 90, y + 58, '', {size: 34, weight: 700, anchor: 'middle', color: C.card}); }
  const layer = st.root.append('g');
  const cells = Array.from({length: n}, (_, i) => { const cx = x + (i % cols) * (fw + gap), cy = top + Math.floor(i / cols) * (fh + foot + gap), g = layer.append('g');
    box(st, g, cx - 5, cy - 5, fw + 10, fh + foot + 10, {r: 8});
    picture(st, g, {x: cx + 3, y: cy + 3, w: fw - 6, h: fh - 6, image: imgs[i] ?? null, tint: ['wall', 'plaid', 'skin', 'shade', 'wine', 'hair'][(i * 5 + Math.floor(i / cols)) % 6], border: false});
    if (props.glyph === 'play') { g.append('circle').attr('cx', cx + fw / 2).attr('cy', cy + fh / 2).attr('r', 28).attr('fill', C.card); g.append('path').attr('d', `M${cx + fw / 2 - 9} ${cy + fh / 2 - 14}l23 14l-23 14z`).attr('fill', C.crimson); }
    if (props.numbers !== false) mono(g, cx + fw / 2, cy + fh + 31, pad(i + 1), {size: 26, weight: 700, anchor: 'middle'});
    if (i % 2 === 0) tape(g, cx + fw / 2, cy - 4, {w: fw * .55, h: 24, rot: (hash(i, 9) - .5) * 16, opacity: .9});
    return {g, cx: cx + fw / 2, cy: cy + fh / 2, tilt: (hash(i, 4) - .5) * 8, i}; });
  const pk = props.pick == null ? null : cells[props.pick]; let ring = null, sp = null; if (pk) { const over = st.root.append('g'); ring = scribble(over, pk.cx, pk.cy + foot / 2, fw * .72, (fh + foot) * .66, {width: 10}); sp = burst(over, pk.cx, pk.cy, {r: fh * .7, len: 34}); }
  const life = props.life ?? meta.duration, s0 = props.startAt ?? .25, step = props.step ?? .09, pa = props.pickAt ?? 1.6;
  return {seek(t) {
    const o = leave(t, life, .28); pop(head, x + tw / 2, y + 50, span(t, 0, .45), {out: o, dx: -300, rot: -8, tilt: -1.5}); ttl.set(span(t, .1, .45));
    if (note) pop(note.g, note.cx, note.cy, span(t, .25, .45), {out: o, rot: 16, tilt: 3});
    let shown = 0;
    cells.forEach(c => { const a = span(t, s0 + c.i * step, .4), on = pk && t >= pa; if (a > .15) shown++;
      pop(c.g, c.cx, c.cy, a, {out: clamp(o * 1.4 - (c.i % cols) * .07), from: 1.7, rot: c.tilt * 5, dy: -70, tilt: c.tilt + wob(t, c.i, .8), side: c.i % 2 ? 1 : -1, scale: on && c === pk ? 1 + .12 * Math.min(1, (t - pa) * 5) : 1});
      if (on && c !== pk) c.g.attr('opacity', .55 * (1 - o)); });
    if (pk) { if (t >= pa) pk.g.raise(); }
    if (ctr) { ct.text(`${pad(shown)} / ${pad(n)}`); pop(ctr, x + w - 90, y + 46, span(t, .15, .45), {out: o, side: 1, from: .2, rot: 14, scale: shown < n && t > s0 ? 1 + Math.abs(Math.sin(t / step * Math.PI)) * .05 : 1}); }
    ring?.draw(span(t, pa + .05, .35) * (1 - clamp(o * 2))); sp?.set(span(t, pa + .2, .45));
  }};
}

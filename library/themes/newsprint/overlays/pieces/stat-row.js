import {C, stage, count, span, leave, glide, clamp, POP} from '../../kit.js';
import {pop, wob, mono, monoW, grot, grotFit, box, pill, strip} from './_np.js';

// The numbers as phone widgets: two to four square tiles spring in crooked, each counting its figure up while a little
// stack of bars ticks full under it; the first tile is signal red. With "use": "project" an item may name a `key` of the
// project's own counts so the figures are true by construction.
// Props: title, items [{value | key, label, suffix, decimals}], x, y (top), w, field, note, use.
export const meta = {duration: 3.5, live: true};
export const defaults = {title: 'the numbers', items: [{value: 12, label: 'cuts'}, {value: 3, label: 'rooms'}, {value: 1, label: 'message'}], x: 70, y: 260, w: 940, field: 'paper', note: 'illustrative'};

const lookup = (p, key) => p ? ({cuts: p.edl?.cuts, pauses: p.edl?.pauses?.length, before: p.edl?.before, after: p.edl?.after, segments: p.edl?.segments?.length}[key] ?? p[key]) : null;
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 260, w = props.w ?? 940, proj = props.use === 'project' ? props.project : null, dark = ['ink', 'wine', 'maroon'].includes(props.field);
  const items = (props.items ?? []).map(it => ({...it, value: it.key ? lookup(proj, it.key) ?? it.value ?? 0 : it.value})), n = Math.max(1, items.length), gap = 22, cw = (w - gap * (n - 1)) / n, h = 340, top = y + 86;
  const tiles = items.map((it, i) => { const cx = x + i * (cw + gap), ty = top + (i % 2 ? 24 : 0), hot = i === 0, g = st.root.append('g'), fg = hot ? C.card : dark ? C.paper : C.ink;
    box(st, g, cx, ty, cw, h, {fill: hot ? C.crimson : dark ? C.night : C.card, r: 42});
    const lb = strip(it.label ?? '').toLowerCase(), ls = Math.max(24, Math.min(30, 30 * (cw - 44) / monoW(lb, 30, 700))); mono(g, cx + 28, ty + 58, lb, {size: ls, weight: 700, color: hot ? C.card : dark ? C.fog : C.mute});
    const full = `${Number(it.value).toFixed(it.decimals ?? 0)}${it.suffix ?? ''}`, size = grotFit(full, cw - 52, 160, 900);
    const fig = grot(g, cx + 24, ty + 208, full, {size, weight: 900, color: fg});
    const m = 8, bw = (cw - 56 - (m - 1) * 6) / m, bars = Array.from({length: m}, (_, k) => ({r: g.append('rect').attr('x', cx + 28 + k * (bw + 6)).attr('width', bw).attr('rx', 4).attr('fill', hot ? C.card : C.crimson), bh: 20 + k * 9, base: ty + h - 28}));
    return {it, g, fig, bars, cx: cx + cw / 2, cy: ty + h / 2, i}; });
  const title = props.title ? pill(st, st.root, x, y, strip(props.title).toLowerCase(), {size: 30, bg: C.night, fg: C.paper, dot: true}) : null;
  const note = props.note ? pill(st, st.root, x + w, top + h + 52, strip(props.note), {size: 26, anchor: 'end', bg: C.card, fg: C.ink}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) { const o = leave(t, life, .3);
    if (title) pop(title.g, title.cx, title.cy, span(t, 0, .4), {out: o, tilt: -2.5 + wob(t, 0, .8), dx: -200});
    for (const k of tiles) { const at = .1 + k.i * .14, p = glide(span(t, at + .1, .8));
      pop(k.g, k.cx, k.cy, span(t, at, .45), {out: clamp(o * 1.3 - k.i * .1), rot: k.i % 2 ? 18 : -18, dy: 190, tilt: (k.i % 2 ? 2 : -2) + wob(t, k.i, .8)});
      k.fig.text(`${count(Number(k.it.value).toFixed(k.it.decimals ?? 0), p)}${k.it.suffix ?? ''}`);
      k.bars.forEach((b, j) => { const q = POP(span(t, at + .2 + j * .075, .35)), live = j === k.bars.length - 1 ? 1 + Math.sin(t * 6 + k.i) * .08 : 1, bh = Math.max(0, b.bh * q * live); b.r.attr('y', b.base - bh).attr('height', bh); }); }
    if (note) pop(note.g, note.cx, note.cy, span(t, .7, .4), {out: o, tilt: 2});
  }};
}

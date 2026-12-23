import {C, F, M, stage, g, line, card, chip, fit, measure, up, span, glide} from '../../kit.js';
import {page, sc, fade, outOf, typer, trace, dim} from './_local.js';

// Input and output: an upper terminal pane types the top word, an oscilloscope trace runs between the panes carrying
// the caption, and the lower pane opens with the bottom word in glowing lime mono. The note locks on as a status chip.
// Props: top, bottom, caption, note, labels (4), field.
export const meta = {duration: 4.5, live: true};
export const defaults = {top: 'Think', bottom: 'ship', caption: 'start before\nyou feel ready', note: 'a rough draft is fine', labels: ['pipeline', 'live', 'stdin', 'stdout'], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props);
  const a = sc(props.top).replace(/\*/g, ''), b = `*${sc(props.bottom, false).replace(/\*/g, '')}*`, nh = props.note ? (sq ? 90 : 150) : 0, mid = sq ? 170 : 280;
  const ph = Math.min(sq ? 270 : 420, (pg.h - 110 - mid - nh) / 2), top = pg.mid - (2 * ph + mid + nh) / 2, y2 = top + ph + mid;
  const size = Math.min(fit([a, b], w - 110, 290), ph - 90);
  const p1 = card(st, st.root, {field: st.field.name, x: M, y: top, w, h: ph}), p2 = card(st, st.root, {field: st.field.name, x: M, y: y2, w, h: ph});
  const h1 = typer(p1.body, M + 32, top + 46, '> entrada', {size: 28, color: dim(st)}), h2 = typer(p2.body, M + 32, y2 + 46, '> salida', {size: 28, color: st.accent});
  const base = y => y + 40 + (ph - 40) / 2 + size * .34;
  const la = line(st, p1.body, a, W / 2, base(top), size, {anchor: 'middle'}), lb = line(st, p2.body, b, W / 2, base(y2), size, {anchor: 'middle'});
  const cy = top + ph + mid / 2, full = g(st).append('path').attr('fill', 'none').attr('stroke', st.accent).attr('stroke-width', 4), amp = mid * .28;
  const cap = props.caption ? String(props.caption).split('\n').map(up) : [], co = {font: F.mono, weight: 500, track: .06}, cw = Math.max(0, ...cap.map(s => measure(s, 28, co))) + 64, ch = cap.length * 42 + 30;
  const box = g(st); if (cap.length) box.append('rect').attr('x', W / 2 - cw / 2).attr('y', cy - ch / 2).attr('width', cw).attr('height', ch).attr('fill', C.night).attr('stroke', C.rule).attr('stroke-width', 2);
  const cps = cap.map((s, i) => typer(box, W / 2, cy - ch / 2 + 46 + i * 42, s, {size: 28, anchor: 'middle', track: .06}));
  const drop = g(st).append('rect').attr('width', 16).attr('height', 16).attr('x', W / 2 - 8).attr('fill', st.fg);
  const nt = props.note ? chip(st, st.root, W / 2, y2 + ph + nh * .62, props.note, {size: fit(`[ ${up(props.note)} ]`, w - 80, 36, {font: F.mono, weight: 700, track: .04})}) : null;
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3); pg.seek(t, 0, out);
    p1.set({a: span(t, .05, .4), b: q}); h1.seek(t, .3, out); la.set(span(t, .35, .45), q);
    full.attr('d', trace(M, cy, w, amp, {q: glide(span(t, .8, .5)), phase: t * .9})).attr('opacity', fade(t, .8, out));
    box.attr('opacity', fade(t, .95, out)); cps.forEach((c, i) => c.seek(t, 1 + i * .3, null, 45));
    const k = span(t, 1.05, .45); drop.attr('y', top + ph + k * (mid - 16)).attr('opacity', k > 0 && k < 1 ? 1 : 0);
    p2.set({a: span(t, 1.4, .4), b: q}); h2.seek(t, 1.6, out); lb.set(span(t, 1.7, .5), q);
    nt?.set(span(t, 2.4, .3)); if (out != null && t > out) nt?.g.attr('opacity', fade(t, -1, out));
  }};
}

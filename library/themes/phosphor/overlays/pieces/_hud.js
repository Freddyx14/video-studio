// Shared terminal / HUD helpers for the phosphor overlays: night panels with a command header, mono readouts, type-on,
// flicker-on, segmented meters and CRT open/collapse. Every value is set from t.
import {C, F, card, text, measure, typed, clamp, span, glide, easeIn, leave, hash} from '../../kit.js';

/** Panel grounds. Every one is a night screen; field names from other themes map onto them. */
const NIGHT = {bg: C.card, fg: C.ink, accent: C.crimson, sub: C.umber, line: C.rule};
const FIELDS = {paper: NIGHT, ink: {...NIGHT, bg: C.maroon}, wine: {...NIGHT, bg: C.blush, line: C.wine}, crimson: {bg: C.crimson, fg: C.night, accent: C.night, sub: C.blush, line: C.blush}};
const ALIAS = {stone: 'paper', card: 'paper', maroon: 'ink', black: 'ink', blush: 'wine', accent: 'crimson'};
export const hud = name => FIELDS[name] ?? FIELDS[ALIAS[name]] ?? NIGHT;

export const clean = s => String(s ?? '').replace(/\*/g, '');
export const slug = s => clean(s).toLowerCase().trim().replace(/\s+/g, '_');
export const mw = (s, size, weight = 500) => measure(clean(s), size, {font: F.mono, weight});
export const fitMono = (s, width, max, weight = 500) => Math.min(max, 100 * width / Math.max(1, mw(s, 100, weight)));
export function mono(parent, x, y, str, {size = 28, color = C.ink, anchor = 'start', weight = 500, track = 0, opacity = 1} = {}) {
  return text(parent, x, y, str, {font: F.mono, size, weight, color, anchor, track, opacity}).attr('xml:space', 'preserve').style('white-space', 'pre');
}
/** Type a string into a node with a block cursor while it is being typed. */
export const typeOn = (node, str, q) => node.text(typed(str, q) + (q > 0 && q < 1 ? '█' : ''));
/** Flicker-on opacity: dark, dim, on, dim, on. */
export const flick = (t, at, len = .2) => { const q = span(t, at, len); return q <= 0 ? 0 : q >= 1 ? 1 : [.3, 1, .15, .85, 1][Math.floor(q * 5)]; };
export const blink = (t, rate = 2) => Math.floor(t * rate * 2) % 2 === 0 ? 1 : .18;
export const line = (parent, x1, y1, x2, y2, color = C.rule, width = 2) => (parent.root ?? parent).append('line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2).attr('stroke', color).attr('stroke-width', width);
export const box = (parent, x, y, w, h, {fill = 'none', stroke = null, sw = 2, op = 1} = {}) => { const n = (parent.root ?? parent).append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('fill', fill).attr('fill-opacity', op); if (stroke) n.attr('stroke', stroke).attr('stroke-width', sw); return n; };
export const shape = (parent, d, {fill = 'none', stroke = null, sw = 2} = {}) => { const n = (parent.root ?? parent).append('path').attr('d', d).attr('fill', fill); if (stroke) n.attr('stroke', stroke).attr('stroke-width', sw); return n; };
export const ring = (parent, cx, cy, r, {fill = 'none', stroke = null, sw = 2} = {}) => { const n = (parent.root ?? parent).append('circle').attr('cx', cx).attr('cy', cy).attr('r', r).attr('fill', fill); if (stroke) n.attr('stroke', stroke).attr('stroke-width', sw); return n; };
export const hex = (cx, cy, r) => 'M' + Array.from({length: 6}, (_, i) => { const a = Math.PI / 3 * i - Math.PI / 2; return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; }).join('L') + 'Z';
/** A segmented meter of n cells; set(q) lights them one by one (the head cell is bright). */
export function meter(parent, x, y, w, h, n, {color = C.crimson, off = C.rule, gap = 5, vertical = false} = {}) {
  const g = (parent.root ?? parent).append('g'), len = vertical ? h : w, c = (len - gap * (n - 1)) / n;
  const cells = Array.from({length: n}, (_, i) => box(g, vertical ? x : x + i * (c + gap), vertical ? y + h - (i + 1) * c - i * gap : y, vertical ? w : c, vertical ? c : h, {fill: off}));
  return {g, cells, cell: c, set(q, col = color) { const k = Math.round(clamp(q) * n); cells.forEach((r, i) => r.attr('fill', i < k ? col : off).attr('fill-opacity', i < k ? (i === k - 1 ? 1 : .8) : .5)); return k; }};
}
/** CRT open (a) / collapse (b) for any group around a centre. */
export function crt(node, cx, cy, a, b = 0) {
  const sy = Math.max(.012, glide(clamp(a * 1.25)) * (1 - easeIn(b))), sx = .15 + .85 * glide(clamp(a * 2.5));
  return node.attr('transform', `translate(${cx} ${cy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-cx} ${-cy})`).attr('opacity', a <= 0 || b >= 1 ? 0 : a > .6 && a < .72 ? .4 : 1);
}
/** A night terminal window with an optional command header ("> title" typed, [ TAG ] at the right). seek(t, life). */
export function panel(st, {x, y, w, h, field = 'paper', title = '', tag = '', pad = 36} = {}) {
  const f = hud(field), cd = card(st, st.root, {x, y, w, h, field: 'paper', chrome: false});
  cd.g.select('rect').attr('fill', f.bg);
  const tg = tag ? mono(cd.body, x + w - pad, y + 46, `[ ${clean(tag).toUpperCase()} ]`, {size: 26, color: f.accent, anchor: 'end', weight: 700}) : null;
  const str = title ? `> ${clean(title)}` : '', room = w - pad * 2 - (tag ? mw(`[ ${tag.toUpperCase()} ]`, 26, 700) + 24 : 0), size = title ? Math.max(24, fitMono(str, room, 30)) : 30;
  const hd = title ? mono(cd.body, x + pad, y + 46, '', {size, color: f.fg}) : null;
  if (title || tag) line(cd.body, x + 2, y + 68, x + w - 2, y + 68, f.line);
  return {g: cd.g, body: cd.body, f, head: hd, tag: tg, seek(t, life, exit = .28) {
    cd.set({a: span(t, 0, .36), b: life ? leave(t, life, exit) : 0});
    if (hd) typeOn(hd, str, span(t, .12, .4)); tg?.attr('opacity', flick(t, .3));
  }};
}
/** An oscilloscope path from x0 to x1 around y; the noise moves with t. */
export function wave(x0, x1, y, amp, t, {seed = 1, n = 90, q = 1} = {}) {
  let d = ''; const m = Math.max(1, Math.round(n * clamp(q)));
  for (let i = 0; i <= m; i++) { const u = i / n, env = .25 + .75 * Math.abs(Math.sin(u * 9 + seed + t * 2.1)), v = Math.sin(u * 71 - t * 11 + seed) * .55 + (hash(i, seed + Math.floor(t * 14)) - .5) * .9;
    d += `${i ? 'L' : 'M'}${(x0 + (x1 - x0) * u).toFixed(1)} ${(y + v * env * amp).toFixed(1)}`; }
  return d;
}

// Overlay helpers of the newsprint theme: springy objects (slabs, pills, red marker strokes, bursts) on top of ../../kit.js.
import {C, F, text, measure, clamp, ease, easeIn, POP, runs} from '../../kit.js';

export const strip = s => runs(s).map(r => r.text).join('');
/** A slow idle wobble: something keeps moving. */
export const wob = (t, seed = 0, amp = 1, speed = 2.2) => Math.sin(t * speed + seed * 1.9) * amp;
export const blink = (t, rate = 1.6) => Math.floor(t * rate * 2) % 2 ? .25 : 1;
/** Spring a group in around (cx, cy) and whip it off sideways. a = arrival 0..1, out = exit 0..1. */
export function pop(node, cx, cy, a = 1, {out = 0, from = .4, rot = 10, dx = 0, dy = 60, tilt = 0, side = -1, scale = 1} = {}) {
  const e = POP(a), q = easeIn(out), s = Math.max(0, (from + (1 - from) * e) * scale);
  node.attr('transform', `translate(${(cx + dx * (1 - e) + side * q * 1200).toFixed(1)} ${(cy + dy * (1 - e)).toFixed(1)}) rotate(${(tilt + (1 - e) * rot + side * q * 10).toFixed(2)}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`)
    .attr('opacity', (clamp(a * 5) * (1 - clamp(out * 1.05 - .05))).toFixed(3));
  return node;
}
export const grot = (parent, x, y, str, {size = 48, weight = 800, color = C.ink, anchor = 'start', track = -.015} = {}) => text(parent, x, y, str, {font: F.grot, size, weight, color, anchor, track});
export const mono = (parent, x, y, str, {size = 26, weight = 500, color = C.ink, anchor = 'start', track = .02} = {}) => text(parent, x, y, str, {font: F.mono, size, weight, color, anchor, track});
export const grotW = (str, size, weight = 800) => measure(str, size, {font: F.grot, weight, track: -.015});
export const monoW = (str, size = 26, weight = 500) => measure(str, size, {font: F.mono, weight, track: .02});
export const grotFit = (str, width, max, weight = 800) => Math.min(max, 100 * width / Math.max(1, grotW(str, 100, weight)));
export const box = (st, parent, x, y, w, h, {fill = C.card, r = 24, shadow = true} = {}) => { const n = parent.append('rect').attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', h).attr('rx', r).attr('fill', fill); if (shadow) n.attr('filter', st.url('lift')); return n; };
/** A mono pill; (x, y) = left (or end/middle by anchor), top. Returns {g, w, h, x, cx, cy, t, dot}. */
export function pill(st, parent, x, y, str, {size = 28, bg = C.crimson, fg = C.card, dot = false, anchor = 'start', shadow = true} = {}) {
  const g = parent.append('g'), h = Math.round(size * 1.9), dw = dot ? size * 1.05 : 0, w = monoW(str, size, 700) + size * 1.5 + dw, x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  box(st, g, x0, y, w, h, {fill: bg, r: h / 2, shadow});
  const d = dot ? g.append('circle').attr('cx', x0 + size * .95).attr('cy', y + h / 2).attr('r', size * .27).attr('fill', fg) : null;
  const t = mono(g, x0 + size * .75 + dw, y + h / 2 + size * .35, str, {size, weight: 700, color: fg});
  return {g, w, h, x: x0, cx: x0 + w / 2, cy: y + h / 2, t, dot: d};
}
/** A red marker stroke through points (smoothed); draw(q). */
export function marker(parent, pts, {color = C.crimson, width = 10, smooth = true} = {}) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  if (smooth && pts.length > 2) { for (let i = 1; i < pts.length - 1; i++) d += `Q${pts[i][0]} ${pts[i][1]} ${(+pts[i][0] + +pts[i + 1][0]) / 2} ${(+pts[i][1] + +pts[i + 1][1]) / 2}`; d += `L${pts.at(-1)[0]} ${pts.at(-1)[1]}`; }
  else for (const p of pts.slice(1)) d += `L${p[0]} ${p[1]}`;
  const node = parent.append('path').attr('d', d).attr('fill', 'none').attr('stroke', color).attr('stroke-width', width).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('pathLength', 1).attr('stroke-dasharray', '1 2');
  const self = {node, draw(q) { q = clamp(q); node.attr('stroke-dashoffset', 1 - q).attr('opacity', q > .001 ? 1 : 0); return self; }};
  return self.draw(0);
}
/** A quick two-pass underline under x0..x1 at y. */
export const underline = (parent, x0, x1, y, o) => marker(parent, [[x0, y + 6], [(x0 + x1) / 2, y - 6], [x1, y - 2], [(x0 + x1) / 2 + 40, y + 14], [x1 - 30, y + 18]], o);
/** A curved arrow with a hand-drawn head. */
export function arrow(parent, from, to, {bend = .25, width = 9, color = C.crimson} = {}) {
  const [x0, y0] = from, [x1, y1] = to, mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
  const pts = Array.from({length: 15}, (_, i) => { const u = i / 14; return [+((1 - u) ** 2 * x0 + 2 * u * (1 - u) * mx + u * u * x1).toFixed(1), +((1 - u) ** 2 * y0 + 2 * u * (1 - u) * my + u * u * y1).toFixed(1)]; });
  const ang = Math.atan2(y1 - my, x1 - mx), h = k => [+(x1 - Math.cos(ang + k) * width * 4).toFixed(1), +(y1 - Math.sin(ang + k) * width * 4).toFixed(1)];
  const body = marker(parent, pts, {width, color}), head = marker(parent, [h(.55), [x1, y1], h(-.55)], {width, color, smooth: false});
  return {draw(q) { body.draw(q / .75); head.draw((q - .75) / .25); }};
}
/** Short strokes flying out from a point. set(q) 0..1: out and gone. */
export function burst(parent, cx, cy, {n = 8, r = 80, len = 34, color = C.crimson, width = 8, phase = 0} = {}) {
  const g = parent.append('g').attr('stroke', color).attr('stroke-width', width).attr('stroke-linecap', 'round');
  const ls = Array.from({length: n}, (_, i) => ({a: phase + i / n * Math.PI * 2, l: g.append('line')}));
  const self = {g, set(q) { const e = ease(q); for (const {a, l} of ls) { const r0 = r + e * len * 1.6, r1 = r0 + len * (1 - e * .7); l.attr('x1', cx + Math.cos(a) * r0).attr('y1', cy + Math.sin(a) * r0).attr('x2', cx + Math.cos(a) * r1).attr('y2', cy + Math.sin(a) * r1); } g.attr('opacity', q <= 0 || q >= 1 ? 0 : 1 - q * q); return self; }};
  return self.set(0);
}
export const heart = (parent, x, y, s, color = C.crimson) => parent.append('path').attr('d', `M${x} ${y + s * .42}C${x - s * .62} ${y} ${x - s * .5} ${y - s * .5} ${x - s * .22} ${y - s * .46}C${x - s * .08} ${y - s * .44} ${x} ${y - s * .34} ${x} ${y - s * .24}C${x} ${y - s * .34} ${x + s * .08} ${y - s * .44} ${x + s * .22} ${y - s * .46}C${x + s * .5} ${y - s * .5} ${x + s * .62} ${y} ${x} ${y + s * .42}Z`).attr('fill', color);
export const tickPath = (x, y, s) => [[x - s * .5, y], [x - s * .12, y + s * .38], [x + s * .55, y - s * .38]];
/** A deterministic barcode. */
export function barcode(parent, x, y, w, h, {color = C.ink, seed = 3} = {}) {
  let d = '', cx = x, i = 0; while (cx < x + w) { const bw = Math.min(3 + ((i * 7 + seed * 5) % 4) * 2, x + w - cx); d += `M${cx} ${y}h${bw}v${h}h${-bw}z`; cx += bw + 4 + ((i * 5 + seed) % 3) * 2; i++; }
  return parent.append('path').attr('d', d).attr('fill', color);
}

// Helpers shared by the newsprint ("signal press") text effects that the kit does not have: sentence case, accent marks,
// wrapping, the "// section" header strip, and the physical objects (springy groups, pills, ticks, torn edges, hearts).
import {C, F, M, clamp, span, mix, easeIn, POP, furniture, measure, wrap, text, tone, fieldOf} from '../../kit.js';
import ZONE from '/library/_shared/safe-zone.json' with {type: 'json'};   // the app's safe zone: the same numbers the quality check uses

/** Other themes write headlines in capitals; newsprint is sentence case. Mixed-case text passes through. */
export function sc(s, first = true) {
  s = String(s ?? ''); if (s.replace(/[^A-Za-z]/g, '').length < 2 || s !== s.toUpperCase()) return s;
  const l = s.toLowerCase().replace(/\bi\b/g, 'I'); return first ? l.replace(/[a-z]/, c => c.toUpperCase()) : l;
}
/** Sentence case for a stack of lines: only the first line gets the capital. */
export function scAll(arr) { arr = [].concat(arr ?? []).map(String); return arr.every(s => s === s.toUpperCase()) ? arr.map((s, i) => sc(s, i === 0)) : arr; }
/** Mark the first of `words` found in str as the *italic accent* (no-op when str already has a mark). */
export function mark(str, words) {
  str = String(str ?? ''); if (str.includes('*')) return str;
  for (const w of [].concat(words ?? []).map(String).filter(Boolean)) {
    const m = str.match(new RegExp(`(^|[^A-Za-z0-9])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![A-Za-z0-9])`, 'i'));
    if (m) { const i = m.index + m[1].length; return `${str.slice(0, i)}*${m[2]}*${str.slice(i + m[2].length)}`; }
  }
  return str;
}
/** The largest size (<= max) at which str wraps into at most maxLines lines of `width` (and maxH tall). */
export function fitWrap(str, width, max, maxLines = 3, o = {}, {min = 34, maxH = Infinity, leading = 1.12} = {}) {
  let size = max, ls;
  for (;; size *= .95) { ls = wrap(str, size, width, o); if (size <= min || (ls.length <= maxLines && ls.length * size * leading <= maxH && ls.every(l => measure(l, size, o) <= width))) break; }
  return {size, lines: ls};
}
/** Where the *key* word of a headline row sits: {x0, w} (null when the row has none). `row` is a kit line(). */
export function keyRect(str, row, size) {
  const p = String(str).split('*'); if (p.length < 3) return null;
  return {x0: row.x0 + measure(p[0], size), w: measure(`*${p[1]}*`, size)};
}
/** The header strip of a title card: "// labels0" and labels1 on top, labels 2 and 3 at the foot. */
export function page(st, labels = [], {footColor = null, headColor = null} = {}) {
  // In a tall frame the strips sit inside the app's safe zone: the head's words below its top bar, the foot's above its caption and buttons.
  const q = clamp((st.H - 1080) / 840), yT = mix(112, ZONE.top + 48, q), yB = st.H - mix(112, 1920 - ZONE.bottom + 54, q), L = [].concat(labels ?? []);
  const a = L[0] || L[1] ? furniture(st, st.root, {left: L[0], right: L[1], y: yT, color: headColor}) : null;
  const b = L[2] || L[3] ? furniture(st, st.root, {left: L[2], right: L[3], y: yB, above: false, x1: tall(st) && yB > ZONE.split ? ZONE.rightLow : null, color: footColor}) : null;
  return {top: yT, bottom: yB, mid: (yT + yB) / 2, h: yB - yT, seek(t, at = 0, out = null) { const qo = out == null ? 0 : span(t, out, .28); a?.(span(t, at, .5), qo); b?.(span(t, at + .12, .5), qo); }};
}
/** Title cards hold their last state unless the storyboard gives them a life. */
export const outOf = (props, len = .35) => props?.life ? Math.max(.6, props.life - len) : null;
export {M, ZONE};
/** A 9:16 frame, where the app draws its own bars and buttons over the picture. */
export const tall = st => st.H >= 1900;
export const labelW = (str, size = 28, o = {}) => Math.max(0, ...String(str ?? '').split('\n').map(s => measure(s.toUpperCase().replace(/\*/g, ''), size, {font: F.mono, weight: 500, track: .06, ...o})));
/** Colours of an object (a card) for a field name: paper means the white card. */
export function surf(name = 'paper') {
  const f = fieldOf(name), white = f.name === 'paper';
  return {bg: white ? C.card : f.bg, fg: f.fg, accent: f.dark ? (f.name === 'ink' ? C.crimson : C.blush) : C.crimson, sub: f.sub, dark: f.dark, name: f.name};
}
export const box = (parent, x, y, w, h, {fill = C.card, r = 28, shadow = null, stroke = null, sw = 3, opacity = 1} = {}) => {
  const n = parent.append('rect').attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', Math.max(0, h)).attr('rx', r).attr('fill', fill).attr('opacity', opacity);
  if (shadow) n.attr('filter', shadow); if (stroke) n.attr('stroke', stroke).attr('stroke-width', sw); return n;
};
/** The theme's entrance for any group: springs past its size from an offset and a tilt, keeps bobbing, whips off left.
 *  Returns (t, out) => progress. cx, cy = the object's centre; tilt = resting angle; bob = idle drift in px. */
export function spring(node, {cx = 540, cy = 960, at = 0, len = .45, dx = 0, dy = 110, from = .55, rot = 9, tilt = 0, bob = 3, phase = 0} = {}) {
  const f = (t, out = null) => {
    const q = span(t, at, len), e = POP(q), b = out == null ? 0 : easeIn(span(t, out, .28)), idle = clamp((t - at - len) * 2);
    const x = (1 - e) * dx - b * 1500, y = (1 - e) * dy + Math.sin(t * 2.2 + phase) * bob * idle, r = tilt + (1 - e) * rot - b * 10 + Math.sin(t * 1.7 + phase * 2) * bob * .12 * idle, s = Math.max(0, from + (1 - from) * e);
    node.attr('transform', `translate(${(cx + x).toFixed(1)} ${(cy + y).toFixed(1)}) rotate(${r.toFixed(2)}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`).attr('opacity', (clamp(q * 5) * (1 - b * b)).toFixed(3));
    return q;
  };
  f(0); return f;
}
/** The object type sits on over footage: ground paper = white card, ink = dark phone surface, none = no card (a glow). */
export function slab(mode = 'paper', color = 'ink') {
  const none = mode === 'none', dark = mode === 'ink' || (none && tone(color) === C.card) || (none && tone(color) === C.paper);
  return {fill: none ? null : dark ? C.night : C.card, fg: dark ? C.paper : C.ink, acc: C.crimson, sub: dark ? C.fog : C.umber, glow: none ? (dark ? 'shade' : 'halo') : null, dark};
}
/** A pill with mono (or grotesque) text. anchor: start | middle | end at x; y is its centre. */
export function pill(parent, x, y, str, {size = 28, h = null, fill = C.crimson, color = C.card, font = F.mono, weight = 700, track = .06, anchor = 'middle', pad = null, caps = true, dot = null, shadow = null, maxW = 940} = {}) {
  const s = caps ? String(str ?? '').toUpperCase() : String(str ?? ''), H = h ?? size * 1.9, p = pad ?? H * .5, dw = dot ? size : 0;
  let z = size, w = measure(s, z, {font, weight, track}) + 2 * p + dw; if (w > maxW) { z *= (maxW - 2 * p - dw) / (w - 2 * p - dw); w = maxW; }
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, g = parent.append('g');
  box(g, x0, y - H / 2, w, H, {fill, r: H / 2, shadow});
  const d = dot ? g.append('circle').attr('cx', x0 + p + z * .22).attr('cy', y).attr('r', z * .24).attr('fill', dot) : null;
  text(g, x0 + p + dw, y + z * .35, s, {font, weight, size: z, track, color});
  return {g, w, h: H, x0, cx: x0 + w / 2, cy: y, dot: d};
}
/** A tick that draws. */
export function check(parent, cx, cy, s, {color = C.card, width = null} = {}) {
  const len = s * 1.5, n = parent.append('path').attr('d', `M${cx - s * .45} ${cy + s * .02}L${cx - s * .12} ${cy + s * .34}L${cx + s * .48} ${cy - s * .36}`).attr('fill', 'none').attr('stroke', tone(color)).attr('stroke-width', width ?? s * .22).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('stroke-dasharray', `${len} ${len}`);
  const self = {draw(q) { n.attr('stroke-dashoffset', (len * (1 - clamp(q))).toFixed(1)).attr('opacity', q > 0 ? 1 : 0); return self; }};
  return self.draw(0);
}
export const heartD = s => `M0 ${s * .42}C${-s * .1} ${s * .34} ${-s * .55} ${s * .06} ${-s * .55} ${-s * .2}C${-s * .55} ${-s * .52} ${-s * .14} ${-s * .58} 0 ${-s * .26}C${s * .14} ${-s * .58} ${s * .55} ${-s * .52} ${s * .55} ${-s * .2}C${s * .55} ${s * .06} ${s * .1} ${s * .34} 0 ${s * .42}Z`;
/** Hearts that keep floating up from (x, y) after `at`. Returns seek(t, out). */
export function hearts(parent, x, y, {at = 0, n = 4, size = 44, rise = 190, spread = 46} = {}) {
  const hs = Array.from({length: n}, () => parent.append('path').attr('d', heartD(size)).attr('fill', C.crimson).attr('opacity', 0));
  return (t, out = null) => hs.forEach((h, i) => { const u = (t - at) / 1.5 - i / n, k = u < 0 ? 0 : u % 1; h.attr('transform', `translate(${(x + Math.sin(k * 7 + i * 2) * spread).toFixed(1)} ${(y - k * rise).toFixed(1)}) scale(${(POP(clamp(k * 3)) * (1 - k * .45)).toFixed(3)})`).attr('opacity', u < 0 || (out != null && t > out) ? 0 : (1 - k * k).toFixed(3)); });
}
/** A torn (zigzag) edge from x0 to x1 at height y, as path commands (no leading M). */
export function zig(x0, x1, y, depth = 12, step = 28) {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / step)); let d = '';
  for (let i = 0; i <= n; i++) d += `L${(x0 + (x1 - x0) * i / n).toFixed(1)} ${(y + (i % 2 ? depth : 0)).toFixed(1)}`;
  return d;
}

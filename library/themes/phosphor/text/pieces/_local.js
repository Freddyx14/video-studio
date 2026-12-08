// Helpers shared by the phosphor (night terminal) text pieces that the kit does not have. Candidates for kit.js are marked KIT.
import {C, F, M, clamp, span, mix, ease, easeIn, hash, furniture, measure, wrap, tone, text, card, scanlines, up} from '../../kit.js';
import ZONE from '/library/_shared/safe-zone.json' with {type: 'json'};   // the app's safe zone: the same numbers the quality check uses

/** KIT. Capitals from another theme are set in sentence case. Mixed-case text passes through. */
export function sc(s, first = true) {
  s = String(s ?? ''); if (s.replace(/[^A-Za-z]/g, '').length < 2 || s !== s.toUpperCase()) return s;
  const l = s.toLowerCase().replace(/\bi\b/g, 'I'); return first ? l.replace(/[a-z]/, c => c.toUpperCase()) : l;
}
/** Sentence case for a stack of lines: only the first line gets the capital. */
export function scAll(arr) { arr = [].concat(arr ?? []).map(String); return arr.every(s => s === s.toUpperCase()) ? arr.map((s, i) => sc(s, i === 0)) : arr; }
/** KIT. Mark the first of `words` found in str as the *key word* (no-op when str already has a mark). */
export function mark(str, words) {
  str = String(str ?? ''); if (str.includes('*')) return str;
  for (const w of [].concat(words ?? []).map(String).filter(Boolean)) {
    const m = str.match(new RegExp(`(^|[^A-Za-z0-9])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![A-Za-z0-9])`, 'i'));
    if (m) { const i = m.index + m[1].length; return `${str.slice(0, i)}*${m[2]}*${str.slice(i + m[2].length)}`; }
  }
  return str;
}
/** KIT. The largest size (<= max) at which str wraps into at most maxLines lines of `width` (and maxH tall). */
export function fitWrap(str, width, max, maxLines = 3, o = {}, {min = 34, maxH = Infinity, leading = 1.12} = {}) {
  let size = max, ls;
  for (;; size *= .95) { ls = wrap(str, size, width, o); if (size <= min || (ls.length <= maxLines && ls.length * size * leading <= maxH && ls.every(l => measure(l, size, o) <= width))) break; }
  return {size, lines: ls};
}
/** Title cards hold their last state unless the storyboard gives them a life. */
export const outOf = (props, len = .35) => props?.life ? Math.max(.6, props.life - len) : null;
/** KIT. Flicker on at `at` (stepped, like a tube catching), flicker off at `out` (null = stay). Returns an opacity. */
export function fade(t, at, out = null, len = .22) {
  const q = span(t, at, len); if (q <= 0) return 0;
  let v = q < .25 ? 1 : q < .45 ? .12 : q < .66 ? .85 : q < .8 ? .35 : 1;
  if (out != null) { const o = span(t, out, .22); if (o > 0) v *= o < .25 ? .25 : o < .5 ? .85 : o < 1 ? .15 : 0; }
  return v;
}
/** A block cursor's blink. */
export const blink = (t, hz = 2.4) => Math.floor(t * hz * 2) % 2 ? 0 : 1;
export const slug = s => String(s ?? '').replace(/\*/g, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
/** KIT. CRT collapse of a group about (cx, cy): q = 0 open .. 1 gone (a bright line, then nothing). */
export function crt(node, cx, cy, q) {
  const sx = 1 - .5 * easeIn(clamp(q * 1.6 - .6)), sy = Math.max(.008, 1 - easeIn(q) * 1.1);
  node.attr('transform', q > 0 ? `translate(${cx} ${cy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-cx} ${-cy})` : null);
  node.attr('opacity', q >= 1 ? 0 : 1); return node;
}
/** KIT. Mono readout that types itself behind a block. seek(t, at, out, cps). Returns {node, w, x0, seek}. */
export function typer(parent, x, y, str, {size = 28, color = C.ink, anchor = 'start', font = F.mono, weight = 500, track = .02, caret = true} = {}) {
  str = String(str ?? ''); const w = measure(str.replace(/\*/g, ''), size, {font, weight, track}), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const node = text(parent, x0, y, '', {font, size, weight, track, color}).attr('xml:space', 'preserve').style('white-space', 'pre');
  return {node, w, x0, seek(t, at = 0, out = null, cps = 45) {
    const chars = [...str], k = Math.max(0, Math.min(chars.length, Math.floor((t - at) * cps)));
    node.text(chars.slice(0, k).join('') + (caret && k > 0 && k < chars.length ? '█' : '')).attr('opacity', out == null ? 1 : fade(t, -1, out)); return this; }};
}
/** KIT. A segmented meter: n cells; set(q) lights them in steps, the newest in off-white while filling. */
export function segments(parent, x, y, w, h, n, {color = C.crimson, off = C.rule, gap = 6, vertical = false} = {}) {
  const grp = (parent.root ?? parent).append('g'), len = ((vertical ? h : w) - gap * (n - 1)) / n;
  const cells = Array.from({length: n}, (_, i) => grp.append('rect').attr('x', vertical ? x : x + i * (len + gap)).attr('y', vertical ? y + h - len - i * (len + gap) : y).attr('width', vertical ? w : len).attr('height', vertical ? len : h).attr('fill', tone(off)));
  return {g: grp, set(q, head = true) { const k = Math.floor(clamp(q) * n + 1e-6); cells.forEach((c, i) => c.attr('fill', i < k ? (head && i === k - 1 && k < n ? C.ink : tone(color)) : tone(off))); return this; }};
}
/** KIT. A ring of tick marks around (cx, cy). set(q) lights the share q clockwise from the top. */
export function ticks(parent, cx, cy, r0, r1, n, {color = C.crimson, off = C.rule, width = 6} = {}) {
  const grp = (parent.root ?? parent).append('g'), every = Math.max(1, Math.round(n / 12));
  const ls = Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2, ri = i % every ? r0 : r0 - (r1 - r0) * .35;
    return grp.append('line').attr('x1', cx + Math.cos(a) * ri).attr('y1', cy + Math.sin(a) * ri).attr('x2', cx + Math.cos(a) * r1).attr('y2', cy + Math.sin(a) * r1).attr('stroke', tone(off)).attr('stroke-width', width); });
  return {g: grp, set(q) { const k = Math.round(clamp(q) * n); ls.forEach((l, i) => l.attr('stroke', i < k ? tone(color) : tone(off))); return this; }};
}
/** An arc path from angle a0 to a1 (degrees, clockwise from the top). */
export function arc(cx, cy, r, a0, a1) {
  const p = a => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)], [x0, y0] = p(a0), [x1, y1] = p(a0 + Math.min(359.9, a1 - a0));
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
/** An oscilloscope trace across x..x+w around y. kind: 'noise' | 'square' | 'sine'; q = drawn share; phase moves it. */
export function trace(x, y, w, amp, {q = 1, phase = 0, kind = 'noise', n = 140} = {}) {
  let d = ''; const last = Math.round(n * clamp(q));
  for (let i = 0; i <= last; i++) {
    const u = i / n, v = kind === 'square' ? (Math.floor(u * 7 + phase) % 2 ? 1 : -1) : kind === 'sine' ? Math.sin((u * 3 + phase) * 2 * Math.PI)
      : (Math.sin((u * 9 + phase) * 6.283) * .6 + (hash(i, Math.floor(phase * 14)) - .5) * .9) * Math.pow(Math.sin(Math.PI * u), .6);
    d += `${i ? 'L' : 'M'}${(x + w * u).toFixed(1)} ${(y - v * amp).toFixed(1)}`;
  }
  return d || `M${x} ${y}`;
}
/** KIT. The screen of a title card: a status bar at the top (labels 0, 1) and at the foot (labels 2, 3), a tick
 *  ruler down the left edge and a slow scan band, so the screen is always live. */
export function page(st, labels = []) {
  if (st.field.name === 'maroon') st.accent = C.crimson;
  // In a tall frame the strips sit inside the app's safe zone: the head's words below its top bar, the foot's above its caption and buttons.
  const q = clamp((st.H - 1080) / 840), yT = mix(112, ZONE.top + 48, q), yB = st.H - mix(112, 1920 - ZONE.bottom + 54, q), L = [].concat(labels ?? []);
  let d = ''; for (let y = yT + 30, i = 0; y < yB - 20; y += 24, i++) d += `M22 ${y}h${i % 5 ? 10 : 22}`;
  const ruler = st.root.append('path').attr('d', d).attr('stroke', C.rule).attr('stroke-width', 2);
  const gid = st.uid('sweep'), gr = st.defs.append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  [[0, 0], [1, .08]].forEach(([o, a]) => gr.append('stop').attr('offset', o).attr('stop-color', C.crimson).attr('stop-opacity', a));
  const sweep = st.root.append('rect').attr('x', 0).attr('width', st.W).attr('height', 170).attr('fill', `url(#${gid})`);
  const bars = st.root.append('g');
  const a = L[0] || L[1] ? furniture(st, bars, {left: L[0], right: L[1], y: yT}) : null;
  const b = L[2] || L[3] ? furniture(st, bars, {left: L[2], right: L[3], y: yB, above: false, x1: tall(st) && yB > ZONE.split ? ZONE.rightLow : null}) : null;
  if (light(st)) bars.selectAll('text, rect, line').each(function () { for (const k of ['fill', 'stroke']) if (this.getAttribute(k) === C.crimson) this.setAttribute(k, st.accent); });
  return {top: yT, bottom: yB, mid: (yT + yB) / 2, h: yB - yT, seek(t, at = 0, out = null) {
    const qo = out == null ? 0 : span(t, out, .28); a?.(span(t, at, .5), qo); b?.(span(t, at + .12, .5), qo);
    ruler.attr('opacity', fade(t, at, out)); sweep.attr('y', ((t * 520 + 300) % (st.H + 600)) - 300).attr('opacity', 1 - qo); }};
}
/** KIT. The backing of an overlay on footage: a terminal panel (mode paper = dark, ink = light) or nothing but a glow
 *  (none). Returns {body, dark, fg, acc, sub, shadow, set({a, b})}. */
export function ground(st, parent, {x, y, w, h, mode = 'paper', color = 'ink', chrome = false} = {}) {
  const none = mode === 'none', light = mode === 'ink' || (none && tone(color) === C.paper);
  const cd = none ? null : card(st, parent, {x, y, w, h, field: light ? 'ink' : 'paper', chrome});
  const body = cd ? cd.body : (parent.root ?? parent).append('g');
  if (cd) scanlines(body, {x, y, w, h, color: light ? 'paper' : 'ink', opacity: .045});
  return {body, dark: !light, fg: light ? C.paper : C.ink, acc: light ? C.blush : C.crimson, sub: light ? C.fog : C.umber,
    shadow: none ? (light ? 'shade' : 'halo') : null, set(o = {}) { if (cd) cd.set(o); else crt(body, x + w / 2, y + h / 2, o.b ?? 0); }};
}
export {M, up, ZONE};
/** A 9:16 frame, where the app draws its own bars and buttons over the picture. */
export const tall = st => st.H >= 1900;
/** The light grounds of the theme (off-white and lime). */
export const light = st => ['ink', 'wine'].includes(st.field.name);
/** Secondary type on a title card, lifted to the readable grey on dark grounds. */
export const dim = st => light(st) ? st.sub : C.umber;
/** An unlit cell or tick on this ground. */
export const off = st => light(st) ? C.umber : C.rule;
/** Meter and tick colours on this ground. */
export const lit = st => ({color: st.accent, off: off(st)});

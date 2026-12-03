// Shared helpers for the "frame" pieces (magazine-cover, pip-recursive, tile-wall): merlot tints for the see-through
// placeholders, rectangle maths and a merlot sheet with a hole in it.
import {C, hash, mix} from '../../kit.js';

/** Soft two-colour tints (top-left -> bottom-right) for placeholder pictures and tiles: merlot tints, rose, cream, gold. */
export const TINTS = {
  moss: [C.umber, C.wine], soft: [C.muted, C.umber], cream: [C.surface, C.fog], gold: [C.accent, C.clay],
  fog: [C.line, C.wine], clay: [C.clay, C.umber], deep: [C.wine, C.deep], mist: [C.fog, C.line],
};
const NAMES = Object.keys(TINTS);
/** A [from, to] colour pair: an array of two colours, a name from TINTS, or anything else ('seed') a seeded pick for tile i. */
export function tintPair(tint, i = 0, seed = 0) {
  if (Array.isArray(tint) && tint.length >= 2) return tint;
  if (TINTS[tint]) return TINTS[tint];
  const a = Math.floor(hash(i, seed + 1) * NAMES.length), b = (a + 1 + Math.floor(hash(i, seed + 7) * (NAMES.length - 1))) % NAMES.length;
  return [TINTS[NAMES[a]][0], TINTS[NAMES[b]][1]];
}
/** A diagonal linear gradient in defs; returns its url(). */
export function gradient(st, [c0, c1]) {
  const id = st.uid('gr'), gr = st.defs.append('linearGradient').attr('id', id).attr('x1', 0).attr('y1', 0).attr('x2', 1).attr('y2', 1);
  gr.append('stop').attr('offset', 0).attr('stop-color', c0); gr.append('stop').attr('offset', 1).attr('stop-color', c1);
  return `url(#${id})`;
}
export const lerpRect = (a, b, q) => ({x: mix(a.x, b.x, q), y: mix(a.y, b.y, q), w: mix(a.w, b.w, q), h: mix(a.h, b.h, q)});
/** A huge rectangle with a rectangular hole (use with fill-rule evenodd). */
export const holePath = (r, big = 8000) => `M${-big} ${-big}H${big}V${big}H${-big}Z M${r.x.toFixed(2)} ${r.y.toFixed(2)}H${(r.x + r.w).toFixed(2)}V${(r.y + r.h).toFixed(2)}H${r.x.toFixed(2)}Z`;
/** Zoom about the focal point that carries `rect` onto the whole frame at scale k = W / rect.w. Returns {k, fx, fy}. */
export const focalFor = (rect, W = 1080) => { const k = W / rect.w; return {k, fx: rect.x * k / (k - 1), fy: rect.y * k / (k - 1)}; };

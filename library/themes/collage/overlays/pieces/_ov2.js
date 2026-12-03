// Helpers for the second set of collage overlays (link-card .. comment-reply). Pure in t; only theme roles.
import {spring, put, measure, hash, px} from './_ov.js';
export * from './_ov.js';
/** shrink a size until the string fits maxW */
export const fit = (str, size, maxW, o = {}) => Math.min(size, maxW / Math.max(1, measure(str, 100, o)) * 100);
/** a child pops (elastic) at frame f0 at x, y, tilted rot; hidden before. returns true when visible */
export function sub(g, fr, f0, x, y, rot = 0, base = 1, len = 6) {
  const a = spring(fr, f0, len);
  if (!a) { g.attr('display', 'none'); return false; }
  put(g, x, y, rot + a.e * 14, Math.max(.2, base * (1 - .5 * a.e)), 1); return true;
}
/** a ragged burst (spiky star) path, radius r, n spikes */
export function burstD(r, n = 12, seed = 1) {
  const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = (i % 2 ? r * .72 : r) * (.94 + hash(i, seed) * .12); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return 'M' + p.map(q => `${px(q[0])} ${px(q[1])}`).join('L') + 'Z';
}
/** a tiny person glyph (head + shoulders) in colour c, fits ~ r */
export function personGlyph(g, r, c) {
  g.append('circle').attr('cx', 0).attr('cy', -r * .25).attr('r', r * .3).attr('fill', c);
  g.append('path').attr('d', `M${-r * .6} ${r * .6} Q${-r * .6} ${r * .1} 0 ${r * .1} Q${r * .6} ${r * .1} ${r * .6} ${r * .6}Z`).attr('fill', c);
}

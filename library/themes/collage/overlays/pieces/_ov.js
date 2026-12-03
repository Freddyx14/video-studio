// Shared helpers for the collage OVERLAYS (see-through graphics laid over footage). Everything is paper on the table: torn sheets with white
// fibre rims, washi tape, hand-drawn marker lines. Motion runs on the stepped 12 fps clock: an elastic entrance (<= 0.3 s), a boil of +-1 px,
// and an exit that is a fall (the scrap is shaken off the table at `life`). Every value is a pure function of t (hash() only for ragged edges).
// Overlays are drawn over a person: default placement is the band above the speaker's head (y 232-600) or under the chin (graphics end by y ~1470).
import {stage, C, F, text, measure, wrap, hash, clamp} from '../../kit.js';
import {paperDefs, sheet, tornPath, tape, scrap} from './_paper.js';
import {frame, FPS, fall, spring, put, f1, handArrow, handCircle, tapeStrip, seedOf} from '../../text/pieces/_fx.js';

export {C, F, text, measure, wrap, hash, clamp, paperDefs, sheet, tornPath, tape, scrap, frame, FPS, fall, spring, put, f1, handArrow, handCircle, tapeStrip, seedOf};
export const px = n => (+n).toFixed(1);

/** stage + shadows + the frame the exit falls from. life (s) = when the player wants it gone; it leaves 0.7 s early. */
export function rig(el, props) {
  const st = stage(el, {mode: 'overlay'});
  return {st, pp: paperDefs(st), outF: props.life ? Math.round((props.life - .7) * FPS) : null, seed: props.seed ?? 1};
}
/** where a scrap is at frame fr: entrance from frame f0 (elastic, optional slide-in `from` [dx, dy]), a fall from outF (+ lag frames). null = not there yet. */
export function pose(fr, f0, outF, {len = 6, from = null, seed = 1, lag = 0, wob = 6} = {}) {
  const a = spring(fr, f0, len); if (!a) return null;
  let dx = 0, dy = 0, rot = a.e * wob, op = 1, sc = Math.max(.2, 1 - .5 * a.e);
  if (from && a.u < 1) { dx = from[0] * (1 - a.u); dy = from[1] * (1 - a.u); }
  if (outF != null) { const tt = (fr - outF - lag) / FPS; if (tt > 0) { const f = fall(tt, hash(seed, 9)); dx += f.dx; dy += f.dy; rot += f.r; op = f.op; sc *= f.s; } }
  return {dx, dy, rot, sc, op, e: a.e, u: a.u};
}
/** put group g at (x, y) tilted rot deg with pose p (null hides it) */
export const place = (g, x, y, rot, p, extra = 1) => p ? put(g, x + p.dx, y + p.dy, rot + p.rot, p.sc * extra, p.op) : g.attr('display', 'none');
/** the +-1 px stop-motion boil of a whole object */
export const boil = (fr, seed) => { const k = (fr + seed) % 3; return [(hash(k, seed + 40) - .5) * 2.4, (hash(k, seed + 50) - .5) * 2.4, (hash(k, seed + 60) - .5) * 1.2]; };

/** one line of type on the sheet, centred or left; returns the text node */
export const t = (parent, x, y, str, o = {}) => text(parent, x, y, str, {font: F.head, weight: 900, size: 48, color: C.ink, ...o});
/** a torn sheet with a tape strip across its top edge, origin = centre. returns {g, body} (add children to body) */
export function taped(st, parent, w, h, {fill = C.card, seed = 1, torn = 'tblr', tapeFill = C.blush, tapeAt = 0, tapeRot = -4, lift = 2, tapeW = 130} = {}) {
  const g = (parent.root ?? parent).append('g'), s = sheet(st, g, w, h, {fill, seed, torn, lift});
  const body = g.append('g');
  if (tapeFill) { const tp = tape(g, tapeW, 38, {fill: tapeFill}); tp.attr('transform', `translate(${px(tapeAt)} ${px(-h / 2 + 4)}) rotate(${tapeRot})`); }
  return {g, body, sheet: s};
}
/** a hand-drawn marker stroke that is revealed by q (0..1); the path is a polyline through pts, wobbled by seed */
export function marker(parent, pts, {color = C.crimson, width = 8, seed = 1, wob = 2.2} = {}) {
  const d = 'M' + pts.map((p, i) => `${px(p[0] + (hash(i, seed) - .5) * wob * 2)} ${px(p[1] + (hash(i, seed + 7) - .5) * wob * 2)}`).join('L');
  const n = parent.append('path').attr('d', d).attr('fill', 'none').attr('stroke', color).attr('stroke-width', width).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('pathLength', 1);
  return {n, set(q) { q = clamp(q); q <= 0 ? n.attr('display', 'none') : n.attr('display', null).attr('stroke-dasharray', `${q.toFixed(3)} 2`); }};
}
/** a big die-cut sticker disc (thick white border + soft shadow); origin = centre */
export function disc(st, parent, r, fill, {seed = 1, lift = 2, n = 14} = {}) {
  const pp = paperDefs(st), g = (parent.root ?? parent).append('g'), pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.cos(a) * r * (1 + (hash(i, seed) - .5) * .035), Math.sin(a) * r * (1 + (hash(i, seed) - .5) * .035)]); }
  const d = 'M' + pts.map(p => `${px(p[0])} ${px(p[1])}`).join('L') + 'Z', b = g.append('g').attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
  b.append('path').attr('d', d).attr('fill', C.card).attr('stroke', C.card).attr('stroke-width', 22).attr('stroke-linejoin', 'round');
  b.append('path').attr('d', d).attr('fill', fill);
  g.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .35);
  return g;
}
/** a five-pointed paper star path, radius r */
export const starD = (r, seed = 1, k = .47) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 2, rr = (i % 2 ? r * k : r) * (.95 + hash(i, seed) * .1); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return 'M' + p.map(q => `${px(q[0])} ${px(q[1])}`).join('L') + 'Z'; };
/** a hand tick path (for marker()) centred on x, y with size s */
export const tickPts = (x, y, s) => [[x - s * .5, y + s * .02], [x - s * .15, y + s * .42], [x + s * .55, y - s * .5]];

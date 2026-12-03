// Shared helpers for the fast collage effects: a stepped 12 fps clock, a hard elastic overshoot (~60%, 2-3 rebounds in 5 frames)
// and a torn-paper strip with text. Everything is a pure function of the frame number.
import {C, F, text, hash, measure} from '../../kit.js';
import {sheet, tornPath, paperDefs} from '../../overlays/pieces/_paper.js';
export {frame, FPS, fall, pop as stick, tapeStrip, handArrow, handCircle, planWord, makeWord, seedOf} from './_collage.js';

/** elastic value for frame fr, starting at f0, over len frames: e goes 1 -> 0 with ringing; null before f0 */
export const spring = (fr, f0, len = 5) => { const u = (fr - f0) / len; if (u < 0) return null; if (u >= 1) return {e: 0, u: 1}; return {e: Math.exp(-5.5 * u) * Math.cos(3.3 * Math.PI * u), u}; };
export const f1 = n => (+n).toFixed(1);
/** a torn strip of paper with one line of type, centred on 0,0; returns {g, w, h} */
export function strip(st, parent, str, {size = 64, fill = C.clay, color = C.ink, font = F.grot, weight = 800, seed = 3, padX = 36, padY = 22, lift = 1, sides = 'tblr', minW = 0} = {}) {
  const w = Math.max(minW, measure(str, size, {font, weight}) + padX * 2), h = size * 1.25 + padY, pp = paperDefs(st), g = (parent.root ?? parent).append('g');
  const body = g.append('g').attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
  body.append('path').attr('d', tornPath(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, {seed: seed + 5, amp: 3, step: 11, sides})).attr('fill', C.card2);
  body.append('path').attr('d', tornPath(-w / 2, -h / 2, w, h, {seed, amp: 2.8, step: 11, sides})).attr('fill', fill);
  body.append('path').attr('d', tornPath(-w / 2, -h / 2, w, h, {seed, amp: 2.8, step: 11, sides})).attr('fill', pp.fibre).attr('opacity', .4);
  text(g, 0, size * .34, str, {font, weight, size, anchor: 'middle', color});
  return {g, w, h};
}
/** place a group with a position, rotation and scale (frame-stepped) */
export const put = (g, x, y, rot, sc, op = 1) => g.attr('display', op <= .01 ? 'none' : null).attr('opacity', op >= .999 ? null : op.toFixed(2)).attr('transform', `translate(${f1(x)} ${f1(y)}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(3)})`);
export {C, F, hash, sheet, tornPath, paperDefs, text, measure};

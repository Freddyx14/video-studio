import {C} from '../../kit.js';
import {draw} from './_dense.js';
import {makeObject, ell, circ, W, sp4} from './_obj.js';

// Fig. 1: a cup of coffee as a printed illustration. Cream outline drawn on first, then flat cream and stone fills (slightly off-register), wine hairline shading,
// the gold band as the one spot colour, steam that keeps curling; then the figure label, the caption and two leader lines.
const BODY = 'M-200 -50C-205 70-170 160-105 195Q0 225 105 195C170 160 205 70 200 -50';
const SHADE = 'M200 -50C205 70 170 160 105 195Q70 207 40 212C120 160 165 60 165 -24Z';
const o = makeObject({
  dur: 4.2, cy: 900,
  notes: {fig: 'FIG. 1', caption: 'El vapor sube despacio.', leaders: [{p: [130, 68], to: [300, -40], side: 'r', text: 'BORDE DORADO'}, {p: [40, -46], to: [-300, -190], side: 'l', text: 'ROSETA'}]},
  items: () => [
    // fills, back to front
    {k: 'f', d: 'M-300 205C-300 252-150 266 0 266C150 266 300 252 300 205Z', c: C.stone, a: 1.2, b: 1.8},
    {k: 'f', d: ell(0, 205, 300, 56), c: C.surface, a: 1.2, b: 1.8},
    {k: 'f', d: ell(0, 207, 214, 36), c: C.stone, a: 1.4, b: 1.9},
    {k: 'f', d: 'M194 -10C305 -28 335 105 214 142L200 108C255 82 252 35 196 38Z', c: C.stone, a: 1.3, b: 1.8},
    {k: 'f', d: BODY + 'A200 46 0 0 1-200 -50Z', c: C.surface, a: 1.3, b: 1.8},
    {k: 'f', d: SHADE, c: C.stone, a: 1.5, b: 2.0},
    {k: 'f', d: 'M-196 40Q0 100 196 40L192 62Q0 122 -192 62Z', c: C.accent, a: 1.6, b: 2.1},
    {k: 'f', d: ell(0, -50, 200, 46), c: C.surface, a: 1.4, b: 1.9},
    {k: 'f', d: ell(0, -48, 178, 38), c: C.ink, a: 1.5, b: 2.0},
    {k: 'f', d: ell(-206, 226, 30, 20), c: C.wine, a: 2.1, b: 2.5, nr: false},
    // hairline shading
    {k: 'h', d: SHADE, c: C.wine, a: 1.9, b: 2.5, gap: 8},
    {k: 'h', d: ell(0, 207, 214, 36), c: C.wine, a: 2.0, b: 2.6, gap: 11, op: .7},
    // outlines: the silhouette in cream, the inner lines in ink
    {k: 'l', d: ell(0, 205, 300, 56), a: .1, b: .9},
    {k: 'l', d: 'M-300 205C-300 252-150 266 0 266C150 266 300 252 300 205', a: .25, b: 1.0},
    {k: 'l', d: 'M194 -10C305 -28 335 105 214 142', a: .5, b: 1.2},
    {k: 'l', d: 'M196 38C252 35 255 82 200 108', a: .65, b: 1.2},
    {k: 'l', d: BODY, a: .4, b: 1.3},
    {k: 'l', d: ell(0, -50, 200, 46), a: .8, b: 1.5},
    {k: 'l', d: ell(0, -48, 178, 38), a: 1.0, b: 1.6},
    {k: 'l', d: 'M-196 40Q0 100 196 40', c: C.ink, a: 1.2, b: 1.8},
    {k: 'l', d: 'M-192 62Q0 122 192 62', c: C.ink, a: 1.3, b: 1.9},
    {k: 'l', d: ell(0, 207, 214, 36), c: C.ink, a: .9, b: 1.6, op: .6},
    // rosette
    {k: 'l', d: ell(0, -48, 118, 22), a: 1.9, b: 2.4, op: .9},
    {k: 'l', d: ell(0, -48, 66, 12), a: 2.0, b: 2.5, op: .9},
    {k: 'l', d: 'M0 -66C-8 -52 8 -46 0 -30', a: 2.1, b: 2.6, op: .9},
    {k: 'l', d: 'M-26 224C-10 214 8 234 26 224', c: C.surface, a: 2.3, b: 2.7, op: .0},
    // steam
    {k: 'x', init: g => {
      const wisps = [[-78, 0, 1.6, 0], [4, 1.9, 1.9, .2], [82, 3.7, 1.7, .4]].map(([x0, ph, s, d]) => ({n: g.append('path').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', W).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round'), x0, ph, s, d}));
      return t => wisps.forEach(({n, x0, ph, s, d}) => {
        let dd = ''; for (let i = 0; i <= 14; i++) dd += (i ? 'L' : 'M') + (x0 + Math.sin(i * .5 + ph + t * 1.7) * (8 + i * 2.6)).toFixed(1) + ' ' + (-100 - i * 19 * s).toFixed(1);
        n.attr('d', dd); const q = Math.max(0, Math.min(1, (t - 1.9 - d) / .9)); draw(n, q * q * (3 - 2 * q), 520); n.attr('opacity', q > 0 ? .95 : 0);
      });
    }},
  ],
});
export const {meta, defaults, mount} = o;

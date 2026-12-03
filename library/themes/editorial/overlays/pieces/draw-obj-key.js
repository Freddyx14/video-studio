import {C} from '../../kit.js';
import {makeObject, circ, rrp, sp4} from './_obj.js';

// Fig. 5: an antique key as a printed illustration. The key is the one gold spot: a flat gold fill, slightly off-register against its cream outline, wine hairline
// shading on the underside, ink engraving and studs; then figure label, caption and two leaders. Tilted.
const BX = -215, BOW = circ(BX, 0, 112), HOLE = circ(BX, 0, 52);
const LOBES = [[BX - 120, 0], [BX, -120], [BX, 120]].map(([x, y]) => circ(x, y, 46));
const SHAFT = rrp(-100, -21, 372, 42, 21);
const BIT = 'M160 20V104Q160 118 174 118H196Q208 118 208 106V78H228V110Q228 122 240 122H258Q270 122 270 110V20Z';
const o = makeObject({
  dur: 4.2, cy: 880, tilt: 38, lift: {x: 6, y: -16},
  notes: {fig: 'FIG. 5', caption: 'The one that opens it.', leaders: [{p: [BX, -112], to: [-300, -250], side: 'l', text: 'BOW'}, {p: [250, 70], to: [300, 270], side: 'r', text: 'BIT'}]},
  clips: {key: [...LOBES, 'eo:' + BOW + HOLE, SHAFT, BIT]},
  items: () => {
    const arcD = (r, a0, a1) => { const p = a => `${(BX + Math.cos(a * Math.PI / 180) * r).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * r).toFixed(1)}`; return `M${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}`; };
    return [
      ...LOBES.flatMap((d, i) => [{k: 'f', d, c: C.accent, a: 1.2 + i * .08, b: 1.7 + i * .08}, {k: 'l', d, a: .1 + i * .12, b: .8 + i * .12}]),
      {k: 'f', d: BIT, c: C.accent, a: 1.3, b: 1.8},
      {k: 'f', d: BOW + HOLE, c: C.accent, eo: true, a: 1.2, b: 1.7},
      {k: 'f', d: SHAFT, c: C.accent, a: 1.3, b: 1.8},
      {k: 'f', d: rrp(-92, -33, 24, 66, 10), c: C.stone, a: 1.7, b: 2.1},
      {k: 'f', d: rrp(-40, -30, 20, 60, 9), c: C.stone, a: 1.8, b: 2.2},
      {k: 'f', d: 'M40 -34L66 0L40 34L14 0Z', c: C.surface, a: 2.0, b: 2.5},
      ...Array.from({length: 8}, (_, i) => ({k: 'f', d: circ(BX + Math.cos(i / 8 * 6.2832) * 82, Math.sin(i / 8 * 6.2832) * 82, 5.5), c: C.wine, a: 2.0 + i * .05, b: 2.4 + i * .05, nr: true})),
      {k: 'f', d: rrp(90, -3, 130, 6, 3), c: C.wine, a: 2.2, b: 2.6, nr: true},
      {k: 'h', d: 'M-370 8H300V160H-370Z', c: C.wine, a: 1.9, b: 2.6, gap: 8, clip: 'key'},
      // outline
      {k: 'l', d: BIT, a: .5, b: 1.1}, {k: 'l', d: BOW, a: .45, b: 1.1}, {k: 'l', d: HOLE, a: .6, b: 1.2}, {k: 'l', d: SHAFT, a: .7, b: 1.3},
      {k: 'l', d: circ(BX, 0, 82), c: C.ink, a: .9, b: 1.5, op: .8},
      {k: 'l', d: 'M40 -34L66 0L40 34L14 0Z', c: C.ink, a: 1.0, b: 1.6},
      {k: 'l', d: 'M14 0H66M40 -34V34', c: C.ink, a: 2.3, b: 2.7, op: .6},
      {k: 'l', d: arcD(96, 195, 275), c: C.ink, a: 1.9, b: 2.5, op: .5},
      {k: 'x', init: g => {
        const s = [[-330, -135, .9, 0], [290, 110, 1, .35]].map(([x, y, sc, d]) => ({n: g.append('path').attr('d', sp4(30)).attr('fill', C.surface), x, y, sc, d}));
        return t => s.forEach(({n, x, y, sc, d}) => { const q = ((Math.max(0, t - 2.6 - d) * .8) % 1), k = t > 2.6 + d ? Math.sin(q * Math.PI) : 0; n.attr('transform', `translate(${x} ${y}) rotate(-38) scale(${(k * sc).toFixed(3)})`).attr('opacity', k.toFixed(3)); });
      }},
    ];
  },
});
export const {meta, defaults, mount} = o;

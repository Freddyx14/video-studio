import {C} from '../../kit.js';
import {makeObject, ell, circ, rrp, sp4} from './_obj.js';

// Fig. 2: a lightbulb as a printed illustration. Cream outline drawn on, flat cream glass with a single gold disc of light behind the filament, stone screw base,
// wine hairline shading on the shaded side, short rays; then figure label, caption and two leaders.
const GLASS = 'M-72 170C-72 120-235 70-235 -90C-235 -235-130 -310 0 -310C130 -310 235 -235 235 -90C235 70 72 120 72 170Z';
const FIL = 'M-38 40L-38 0L-19 -45L0 -10L19 -45L38 0L38 40';
const SHADE = 'M72 170C72 120 235 70 235 -90C235 -150 215 -205 180 -245C204 -150 190 -45 150 20C122 70 92 112 72 170Z';
const rays = Array.from({length: 9}, (_, i) => { const a = (-180 + i * 22.5) * Math.PI / 180, r0 = 286, r1 = r0 + (i % 2 ? 36 : 66); return `M${(Math.cos(a) * r0).toFixed(1)} ${(-90 + Math.sin(a) * r0).toFixed(1)}L${(Math.cos(a) * r1).toFixed(1)} ${(-90 + Math.sin(a) * r1).toFixed(1)}`; });
const bands = [[-78, 168, 156, 46, 16], [-70, 218, 140, 42, 16], [-62, 262, 124, 38, 14]];
const o = makeObject({
  dur: 4.2, cy: 880,
  notes: {fig: 'FIG. 2', caption: 'An idea, switched on.', leaders: [{p: [0, -10], to: [-300, -150], side: 'l', text: 'FILAMENT'}, {p: [70, 240], to: [300, 240], side: 'r', text: 'BASE'}]},
  items: () => [
    ...bands.map(([x, y, w, h, r], i) => ({k: 'f', d: rrp(x, y, w, h, r), c: C.stone, a: 1.3 + i * .1, b: 1.8 + i * .1})),
    {k: 'f', d: 'M-34 304H34Q30 340 0 346Q-30 340 -34 304Z', c: C.ink, a: 1.6, b: 2.0},
    {k: 'f', d: GLASS, c: C.surface, a: 1.2, b: 1.9},
    {k: 'f', d: SHADE, c: C.stone, a: 1.5, b: 2.1},
    {k: 'f', d: circ(0, -40, 86), c: C.accent, a: 1.8, b: 2.4},
    {k: 'h', d: SHADE, c: C.wine, a: 2.0, b: 2.6, gap: 8},
    ...bands.map(([x, y, w, h, r], i) => ({k: 'h', d: rrp(x + w * .55, y, w * .45, h, r), c: C.wine, a: 2.1, b: 2.6, gap: 7, op: .8})),
    // outline
    ...bands.map(([x, y, w, h, r], i) => ({k: 'l', d: rrp(x, y, w, h, r), a: .6 + i * .12, b: 1.2 + i * .12})),
    {k: 'l', d: 'M-34 304H34Q30 340 0 346Q-30 340 -34 304', a: .95, b: 1.4},
    {k: 'l', d: GLASS, a: .1, b: 1.2},
    {k: 'l', d: 'M-38 170V40', c: C.ink, a: .9, b: 1.4},
    {k: 'l', d: 'M38 170V40', c: C.ink, a: .95, b: 1.4},
    {k: 'l', d: FIL, c: C.ink, a: 1.0, b: 1.7},
    {k: 'l', d: 'M-196 -50C-202 -135-172 -205-112 -250', c: C.ink, a: 1.9, b: 2.4, op: .7},
    ...rays.map((d, i) => ({k: 'l', d, a: 2.0 + i * .05, b: 2.4 + i * .05})),
    {k: 'x', init: g => {
      const s = [[-250, -330, .8, 0], [262, -290, 1, .3]].map(([x, y, sc, d]) => ({n: g.append('path').attr('d', sp4(30)).attr('fill', C.surface), x, y, sc, d}));
      return t => s.forEach(({n, x, y, sc, d}) => { const q = ((Math.max(0, t - 2.5 - d) * .8) % 1), k = t > 2.5 + d ? Math.sin(q * Math.PI) : 0; n.attr('transform', `translate(${x} ${y}) scale(${(k * sc).toFixed(3)}) rotate(${(q * 60).toFixed(0)})`).attr('opacity', k.toFixed(3)); });
    }},
  ],
});
export const {meta, defaults, mount} = o;

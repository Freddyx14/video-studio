import {C} from '../../kit.js';
import {makeObject, ell, circ, sp4} from './_obj.js';

// Fig. 3: a rocket as a printed illustration. Cream outline drawn on, flat cream hull, ink nose and band, wine fins with cream hairlines, ONE gold spot (the porthole ring),
// a flat flame that flickers; then figure label, caption and two leaders. Tilted to fly up and right.
const HULL = 'M0 -310C100 -230 125 -90 112 70L112 130H-112L-112 70C-125 -90 -100 -230 0 -310Z';
const NOSE = 'M0 -310C60 -265 88 -200 98 -150Q0 -118 -98 -150C-88 -200 -60 -265 0 -310Z';
const FINL = 'M-112 10C-175 60 -205 140 -208 215C-170 205 -140 190 -112 165Z';
const FINR = 'M112 10C175 60 205 140 208 215C170 205 140 190 112 165Z';
const NOZ = 'M-62 130L-84 188Q0 204 84 188L62 130Z';
const SHADE = 'M0 -310C100 -230 125 -90 112 70L112 130H62L62 70C68 -80 58 -220 0 -310Z';
const o = makeObject({
  dur: 4.2, cy: 860, tilt: 36, lift: {x: 18, y: -26},
  notes: {fig: 'FIG. 3', caption: 'Despegue, línea a línea.', leaders: [{p: [0, -50], to: [-300, -190], side: 'l', text: 'VENTANA'}, {p: [-170, 150], to: [-300, 60], side: 'l', text: 'ALETA'}]},
  clips: {hull: [HULL]},
  items: () => [
    {k: 'x', init: g => {
      const outer = g.append('path').attr('fill', C.stone).attr('stroke', C.surface).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
      const core = g.append('path').attr('fill', C.surface);
      const puffs = [0, 1, 2].map(() => g.append('circle').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 3));
      const fl = (w, h, y0) => `M${-w} ${y0}C${-w * 1.3} ${y0 + h * .55} ${-w * .35} ${y0 + h * .85} 0 ${y0 + h}C${w * .35} ${y0 + h * .85} ${w * 1.3} ${y0 + h * .55} ${w} ${y0}Z`;
      return t => {
        const k = Math.max(0, Math.min(1, (t - 2.0) / .7)), kk = k * k * (3 - 2 * k), fz = 1 + .08 * Math.sin(t * 17) + .05 * Math.sin(t * 29);
        outer.attr('d', fl(58, 230 * kk * fz, 186)).attr('opacity', kk); core.attr('d', fl(26, 130 * kk * fz, 186)).attr('opacity', kk);
        puffs.forEach((c, i) => { const q = ((Math.max(0, t - 2.4) * .55 + i / 3) % 1), on = t > 2.4 ? 1 : 0; c.attr('cx', (Math.sin(i * 2 + q * 3) * 22).toFixed(1)).attr('cy', (270 + q * 140).toFixed(1)).attr('r', (8 + q * 20).toFixed(1)).attr('opacity', (on * (1 - q) * .8).toFixed(3)); });
      };
    }},
    {k: 'f', d: FINL, c: C.wine, a: 1.2, b: 1.8}, {k: 'f', d: FINR, c: C.wine, a: 1.2, b: 1.8},
    {k: 'f', d: NOZ, c: C.stone, a: 1.3, b: 1.8},
    {k: 'f', d: HULL, c: C.surface, a: 1.2, b: 1.8},
    {k: 'f', d: SHADE, c: C.stone, a: 1.5, b: 2.0},
    {k: 'f', d: NOSE, c: C.ink, a: 1.3, b: 1.8},
    {k: 'f', d: 'M-118 36H118V76H-118Z', c: C.ink, a: 1.6, b: 2.1, clip: 'hull'},
    {k: 'f', d: circ(0, -50, 62), c: C.accent, a: 1.6, b: 2.2},
    {k: 'f', d: circ(0, -50, 45), c: C.ink, a: 1.8, b: 2.3},
    {k: 'f', d: circ(10, -44, 14), c: C.surface, a: 2.1, b: 2.5},
    ...[-84, -56, -28, 28, 56, 84].map((x, i) => ({k: 'f', d: circ(x, 56, 5), c: C.surface, a: 2.0 + i * .05, b: 2.4 + i * .05, nr: true})),
    {k: 'h', d: SHADE, c: C.wine, a: 2.0, b: 2.6, gap: 8},
    {k: 'h', d: FINL, c: C.surface, a: 2.1, b: 2.6, gap: 9, op: .6}, {k: 'h', d: FINR, c: C.surface, a: 2.1, b: 2.6, gap: 9, op: .6},
    // outline
    {k: 'l', d: HULL, a: .1, b: 1.1}, {k: 'l', d: NOSE, a: .5, b: 1.1},
    {k: 'l', d: FINL, a: .35, b: 1.0}, {k: 'l', d: FINR, a: .45, b: 1.05}, {k: 'l', d: NOZ, a: .7, b: 1.2},
    {k: 'l', d: circ(0, -50, 62), a: .8, b: 1.4}, {k: 'l', d: circ(0, -50, 45), c: C.ink, a: .95, b: 1.5},
    {k: 'l', d: 'M-118 36H118M-118 76H118', a: 1.2, b: 1.8, clip: 'hull', c: C.surface},
    {k: 'x', init: g => {
      const s = [[-250, -250, .8, 0], [260, -40, 1, .25], [-280, 40, .6, .5]].map(([x, y, sc, d]) => ({n: g.append('path').attr('d', sp4(30)).attr('fill', C.surface), x, y, sc, d}));
      return t => s.forEach(({n, x, y, sc, d}) => { const q = ((Math.max(0, t - 2.5 - d) * .75) % 1), k = t > 2.5 + d ? Math.sin(q * Math.PI) : 0; n.attr('transform', `translate(${x} ${y}) rotate(-36) scale(${(k * sc).toFixed(3)})`).attr('opacity', k.toFixed(3)); });
    }},
  ],
});
export const {meta, defaults, mount} = o;

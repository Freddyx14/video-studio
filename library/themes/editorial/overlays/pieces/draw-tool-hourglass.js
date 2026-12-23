import {C, span} from '../../kit.js';
import {lerp} from './_dense.js';
import {tool, rrD, hatchD, REG, HAIR} from './_tool.js';

// EDITORIAL drawing: an hourglass as a printed illustration. Cream ink outline, flat stone plates and posts offset against it, hairline hatching for the shade side,
// ONE gold spot colour: the sand, which runs through the neck. Fig. 1 + leader + italic caption underneath.
export const meta = {duration: 4, live: true};
export const defaults = {dur: 4};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj;
  const GLASS = 'M-84 -146C-84 -70 -10 -42 -8 0C-10 42 -84 70 -84 146H84C84 70 10 42 8 0C10 -42 84 -70 84 -146Z';
  const glassCp = T.clip(GLASS);

  // glass: flat dark interior, then the sand (clipped to the glass), then the outline
  T.shape(g, GLASS, {fill: C.deep, fop: .55, reg: REG, stroke: null, t0: .3, f0: 1.0});
  const sand = g.append('g').attr('clip-path', glassCp), topSand = sand.append('path').attr('fill', C.accent), botSand = sand.append('path').attr('fill', C.accent);
  const ck1 = T.liveClip(), ck2 = T.liveClip();
  const hTop = sand.append('g').attr('clip-path', ck1.url), hBot = sand.append('g').attr('clip-path', ck2.url);
  [hTop, hBot].forEach(h => h.append('path').attr('d', hatchD(-100, -150, 100, 150, 7)).attr('stroke', C.ink).attr('stroke-width', HAIR).attr('opacity', .8));
  const stream = sand.append('path').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 3).attr('stroke-linecap', 'round');
  T.hatch(g.append('g').attr('clip-path', glassCp), 'M30 -150H90V150H30Z', [20, -150, 90, 150], {gap: 9, color: C.surface, op: .28, t0: 1.0, t1: 1.7});
  T.shape(g, GLASS, {t0: .25, t1: 1.25, fill: null});
  T.shape(g, 'M-68 -128C-68 -72 -22 -50 -20 -30M-68 128C-68 96 -50 80 -36 70', {stroke: C.surface, sop: .6, t0: 1.1, t1: 1.6});
  // posts, plates
  [-98, 98].forEach((x, i) => {
    T.shape(g, rrD(x - 7, -150, 14, 300, 7), {fill: C.stone, reg: REG, t0: .6 + i * .1, t1: 1.3 + i * .1, f0: 1.2});
    [-70, -35, 35, 70].forEach((y, k) => T.shape(g, `M${x - 7} ${y}H${x + 7}`, {stroke: C.ink, sw: 2, t0: 1.3 + k * .05, t1: 1.5 + k * .05}));
  });
  [-172, 144].forEach((y, i) => {
    T.shape(g, rrD(-118, y, 236, 28, 14), {fill: C.surface, reg: REG, t0: .1 + i * .1, t1: .9 + i * .1, f0: 1.0});
    T.hatch(g, rrD(-118, y, 236, 28, 14), [-118, y, 118, y + 28], {gap: 7, t0: 1.1, t1: 1.6, op: .5});
    T.shape(g, `M0 ${y + 6}L7 ${y + 14}L0 ${y + 22}L-7 ${y + 14}Z`, {fill: C.wine, stroke: C.ink, sw: 2, t0: 1.2, t1: 1.6, f0: 1.5});
  });
  T.note({dot: [28, 118], to: [190, 36], part: 'arena', caption: 'El tiempo, grano a grano.'});

  return {seek(t) {
    T.frame(t);
    const f = span(t, 1.5, 1.7) * .85, vis = span(t, 1.3, .4);
    const ys = lerp(-112, -16, f), dip = lerp(2, 9, f), pk = lerp(146, 66, f), m = lerp(4, 22, f);
    const top = `M-100 ${ys}Q0 ${ys + dip * 2} 100 ${ys}V0H-100Z`, bot = `M-100 146V${pk + m}Q0 ${pk - m * .6} 100 ${pk + m}V146Z`;
    topSand.attr('d', top).attr('opacity', vis); botSand.attr('d', bot).attr('opacity', vis);
    ck1.path.attr('d', `M14 ${ys}H100V0H14Z`); const yAt = x => { const u = (x + 100) / 200; return (1 - u) ** 2 * (pk + m) + 2 * u * (1 - u) * (pk - m * .6) + u * u * (pk + m); };
    ck2.path.attr('d', `M14 146V${yAt(14)}L56 ${yAt(56)}L100 ${yAt(100)}V146Z`);
    hTop.attr('opacity', vis); hBot.attr('opacity', vis);
    stream.attr('d', `M0 -30V${pk - m * .6 + 2}`).attr('stroke-dasharray', '9 7').attr('stroke-dashoffset', (-t * 46).toFixed(1)).attr('opacity', vis * (1 - span(t, 2.95, .1)) * .9);
  }};
}

import {C, span, ease, MAIN} from '../../kit.js';
import {tool, rrD, circD, REG} from './_tool.js';

// EDITORIAL drawing: an open book as a printed illustration. Cream ink outline, flat wine cover and cream pages offset against it, hairline hatching in the gutter,
// ONE gold spot colour: the ribbon. A page lifts, curls and turns over to the left. Fig. 1 + leader + italic caption underneath.
export const meta = {duration: 4, live: true};
export const defaults = {dur: 4};

const W = 178;
const pageD = s => s < 0 ? `M-4 -92C-50 -110 -120 -112 -${W} -94V92C-120 74 -50 76 -4 96Z` : `M4 -92C50 -110 120 -112 ${W} -94V92C120 74 50 76 4 96Z`;
const lines = (x0, y0, ws, step = 18) => ws.map((w, i) => `M${x0} ${y0 + i * step}H${x0 + w}`).join('');

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj;
  T.shape(g, rrD(-208, -104, 416, 230, 24), {fill: C.wine, reg: REG, t0: .1, t1: 1.0, f0: 1.0});
  T.hatch(g, 'M0 -102H184Q206 -102 206 -80V102Q206 124 184 124H0Z', [0, -110, 210, 130], {gap: 9, color: C.surface, op: .3, t0: 1.0, t1: 1.7});
  T.shape(g, rrD(-198, -94, 396, 210, 16), {stroke: C.surface, sop: .55, t0: .9, t1: 1.6, fill: null});
  T.shape(g, 'M-184 100C-120 82 -50 84 -4 104M184 100C120 82 50 84 4 104', {stroke: C.surface, sop: .7, t0: .6, t1: 1.1});
  T.shape(g, pageD(-1), {fill: C.surface, reg: REG, t0: .3, t1: 1.2, f0: 1.1});
  T.shape(g, pageD(1), {fill: C.surface, reg: REG, t0: .3, t1: 1.2, f0: 1.1});
  const leftTxt = g.append('g'), rightPic = g.append('g'), rightNew = g.append('g').attr('opacity', 0);
  T.shape(leftTxt, lines(-148, -62, [112, 124, 96, 124, 118, 70], 20), {stroke: C.ink, sw: 2, sop: .7, t0: 1.1, t1: 1.7});
  T.shape(leftTxt, 'M-148 -76H-96', {stroke: C.wine, t0: 1.0, t1: 1.3});
  T.shape(rightPic, circD(112, -52, 20), {fill: C.stone, stroke: C.ink, t0: 1.3, t1: 1.7, f0: 1.6});
  T.shape(rightPic, 'M26 -4L64 -34L88 -14L116 -42L152 -4Z', {fill: C.wine, stroke: C.ink, t0: 1.3, t1: 1.8, f0: 1.7});
  T.shape(rightPic, lines(28, 24, [124, 96, 112], 20), {stroke: C.ink, sw: 2, sop: .7, t0: 1.5, t1: 1.9});
  rightNew.append('path').attr('d', 'M28 -64H100M28 -44H150M28 -24H132M28 -4H150M28 16H110').attr('stroke', C.ink).attr('stroke-width', 2).attr('opacity', .7).attr('stroke-linecap', 'round');
  rightNew.append('path').attr('d', 'M120 56L128 48L136 56L128 64Z').attr('fill', C.wine);
  // gutter shade: hairline hatching either side of the spine
  [[-36, -4], [4, 36]].forEach(([a, b], i) => T.hatch(g, `M${a} -100H${b}V100H${a}Z`, [a, -100, b, 100], {gap: 6, t0: 1.1 + i * .1, t1: 1.7, op: .55}));
  T.shape(g, 'M0 -96V100', {stroke: C.ink, sw: 2, t0: .9, t1: 1.3});
  // ribbon: the ONE gold spot colour
  T.shape(g, 'M-6 118V158L6 146L18 158V120', {fill: C.accent, reg: [3, 3], t0: .8, t1: 1.4, f0: 1.3});
  // the turning page (drawn live from t): front = picture side, back = lines
  const turn = g.append('g').attr('opacity', 0), fp = turn.append('path').attr('fill', C.surface), fshade = turn.append('path').attr('fill', C.ink), fo = turn.append('path').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 3).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
  const front = turn.append('g'), back = turn.append('g');
  front.append('circle').attr('cx', 112).attr('cy', -52).attr('r', 20).attr('fill', C.stone).attr('stroke', C.ink).attr('stroke-width', 3);
  front.append('path').attr('d', 'M26 -4L64 -34L88 -14L116 -42L152 -4Z').attr('fill', C.wine).attr('stroke', C.ink).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
  front.append('path').attr('d', lines(28, 24, [124, 96, 112], 20)).attr('stroke', C.ink).attr('stroke-width', 2).attr('stroke-linecap', 'round').attr('opacity', .7);
  back.append('path').attr('d', lines(28, -62, [116, 124, 100, 124, 80], 20)).attr('stroke', C.ink).attr('stroke-width', 2).attr('stroke-linecap', 'round').attr('opacity', .7);
  T.note({dot: [6, 148], to: [-150, 40], part: 'ribbon', anchor: 'end', caption: 'Turn the page. Keep your place.'});

  return {seek(t) {
    T.frame(t);
    const q = MAIN(span(t, 1.85, .95)), ph = q * Math.PI, c = Math.cos(ph), s = Math.sin(ph), X = W * c, bul = 18 * s, flip = t >= 1.85;
    turn.attr('opacity', flip ? 1 : 0); rightPic.attr('opacity', flip ? 0 : 1); rightNew.attr('opacity', flip ? ease(span(t, 2.1, .5)) : 0);
    const e = c < 0 ? -4 : 4, d = `M${e} -92C${X * .3} ${-108 - bul} ${X * .75} ${-112 - bul * 1.2} ${X} ${-94 - bul * .5}V${92 + bul * .3}C${X * .75} ${76 + bul * 1.1} ${X * .3} ${74 + bul} ${e} 96Z`;
    fp.attr('d', d).attr('transform', 'translate(4 5)'); fo.attr('d', d); fshade.attr('d', d).attr('opacity', (.18 * s).toFixed(3));
    front.attr('transform', `scale(${c.toFixed(3)} 1)`).attr('opacity', c > 0 ? 1 : 0); back.attr('transform', `scale(${c.toFixed(3)} 1)`).attr('opacity', c < 0 ? 1 : 0);
  }};
}

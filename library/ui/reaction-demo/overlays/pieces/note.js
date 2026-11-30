import {stage, group, node, measure} from '../../../reel-kit/ui.js';

// One or two short white lines, centred, with a soft shadow and no box: words that look typed in the app itself
// ("never editing by hand again" over a reaction, "the result:" over the result). The piece has no entrance and no
// exit: it is whole on its first frame and gone on the cut, like the picture under it.
// Props: lines, y (the first line's centre), size (the largest type size; it shrinks until the longest line fits
// `maxWidth`), weight.
const FONT = 'Inter, "Inter Tight", system-ui, sans-serif';
export const meta = {duration: 3, live: true};
export const defaults = {lines: ['never editing by hand again'], y: 420, size: 50, weight: 500, maxWidth: 960};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), g = group(svg), lines = [].concat(p.lines).filter(Boolean).slice(0, 3);
  let size = p.size;
  while (size > 30 && lines.some(line => measure(svg, line, size, p.weight, FONT) > p.maxWidth)) size -= 2;
  lines.forEach((line, i) => node(g, 'text', {x: 540, y: p.y + i * size * 1.28, 'font-family': FONT, 'font-size': size, 'font-weight': p.weight,
    fill: '#FFFFFF', 'text-anchor': 'middle', 'dominant-baseline': 'central', stroke: 'rgba(0,0,0,.28)', 'stroke-width': size * .05,
    'stroke-linejoin': 'round', 'paint-order': 'stroke fill',
    style: `white-space:pre;filter:drop-shadow(0 ${size * .04}px ${size * .14}px rgba(0,0,0,.6))`}, line));
  return {seek() {}};
}

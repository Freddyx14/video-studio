import {fadeOut, stage, group, measure, outlined} from '../../ui.js';

// The video's promise as two short lines above the speaker's head ("5 Videos to Watch" / "This Weekend"):
// white with a dark edge, no box, on screen from the very first frame of the hook and again over the closing ask.
// Props: lines (one or two; the piece shrinks the type until the longest fits `maxWidth`), y (the first line's centre;
// 300 keeps it under the app's top bar), size (the largest type size), weight.
export const meta = {duration: 2.5, live: true};
export const defaults = {lines: ['5 Videos to Watch', 'This Weekend'], y: 300, size: 74, weight: 600, maxWidth: 900};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), g = group(svg), lines = [].concat(p.lines).filter(Boolean).slice(0, 3);
  let size = p.size;
  while (size > 40 && lines.some(line => measure(svg, line, size, p.weight) > p.maxWidth)) size -= 2;
  lines.forEach((line, i) => outlined(g, 540, p.y + i * size * 1.2, line, size, p.weight));
  return {seek(t) { g.setAttribute('opacity', fadeOut(t, p.life, .08)); }};      // fully formed at t = 0: a hook has no entrance
}

import {clamp, easeBack, fadeOut, stage, group, rr, text, measure} from '../../ui.js';

// The question the three tiles answer ("For Writing?"), as one white pill with dark words on the speaker's chest. It
// stays for the whole round, so someone who joins late still knows what is being ranked.
// Props: text, y (the pill's centre; 1400 sits on the chest and above the app's own caption), size, maxWidth (the type
// shrinks until the line fits).
export const meta = {duration: 4, live: true};
export const defaults = {text: 'For Writing?', y: 1400, size: 66, maxWidth: 860};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), g = group(svg), line = String(p.text ?? '');
  let size = p.size;
  while (size > 36 && measure(svg, line, size, 600) > p.maxWidth) size -= 2;
  const h = size * 1.5, w = measure(svg, line, size, 600) + size * .9;
  rr(g, 540 - w / 2, p.y - h / 2, w, h, size * .24, '#FFFFFF', {filter: svg.softShadow});
  text(g, 540, p.y + 1, line, size, 600, '#0F0F0F', 'middle', {'dominant-baseline': 'central'});
  return {
    seek(t) {
      const k = easeBack(t / .16);
      g.setAttribute('opacity', clamp(t / .05 + .5) * fadeOut(t, p.life, .08));
      g.setAttribute('transform', `translate(540 ${p.y}) scale(${.92 + .08 * k}) translate(-540 ${-p.y})`);
    },
  };
}

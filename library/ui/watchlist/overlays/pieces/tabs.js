import {clamp, easeBack, fadeOut, stage, group, rr, text, measure} from '../../ui.js';

// White label tabs with dark words, stacked and centred above the speaker's head: an item's label ("#1 Learning") or
// the closing ask as lines ("Follow me" / "comment GUIDE" / "share with a friend"). Each line gets its own tab, sized
// to its words, so a stack reads like the app's own text labels.
// Props: lines (one string per tab), y (the first tab's centre; 300 keeps it under the app's top bar), size, gap
// (space between tabs: 0 makes them touch, like one block).
export const meta = {duration: 3, live: true};
export const defaults = {lines: ['#1 Learning'], y: 300, size: 58, gap: 0};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), g = group(svg), lines = [].concat(p.lines).filter(Boolean);
  const h = p.size * 1.5, pad = p.size * .42;
  lines.forEach((line, i) => {
    const w = measure(svg, line, p.size, 600) + pad * 2, cy = p.y + i * (h + p.gap);
    rr(g, 540 - w / 2, cy - h / 2, w, h, p.size * .24, '#FFFFFF');
    text(g, 540, cy + 1, line, p.size, 600, '#0F0F0F', 'middle');
  });
  const mid = p.y + (lines.length - 1) * (h + p.gap) / 2;
  return {
    seek(t) {
      const k = easeBack(t / .16);
      g.setAttribute('opacity', clamp(t / .05 + .5) * fadeOut(t, p.life, .08));
      g.setAttribute('transform', `translate(540 ${mid}) scale(${.92 + .08 * k}) translate(-540 ${-mid})`);
    },
  };
}

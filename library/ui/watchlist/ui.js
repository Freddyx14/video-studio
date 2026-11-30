// Drawing kit for ui/watchlist: the media window of a "videos to watch" listicle (hook clip, video cards, title, tabs)
// in frame pixels (1080x1920). The SVG basics are shared with the reel kit; this file adds the window's own geometry,
// colours and text helpers. All drawn in code, no logos.
export {clamp, easeOut, easeInOut, easeBack, fadeOut, uid, stage, node, group, rr, circle, text, measure, fit, clipRect, image, loadImages, F} from '../reel-kit/ui.js';
import {measure, node, F} from '../reel-kit/ui.js';

/**
 * The one media window every piece shares, so the hook clip and the cards swap in the same place: under the speaker's
 * chin, inside the side margins. A card is a 16:9 thumbnail (width x 9/16) plus its text strip; the clip is `clipHeight` tall
 * (the height of a card at this width, so nothing around the window moves when they swap).
 */
export const WINDOW = {x: 70, y: 930, width: 940, clipHeight: 703};
export const YT = {card: '#FFFFFF', text: '#0F0F0F', muted: '#606060', badge: '#000000', dark: '#0F0F0F', darkText: '#F1F1F1', darkMuted: '#AAAAAA'};

/** Break a string into at most `max` lines that fit `width`; the last line gets an ellipsis when words are left over. */
export function wrap(svg, s, width, size, weight, max = 2) {
  const words = String(s ?? '').split(/\s+/).filter(Boolean), lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = line ? line + ' ' + words[i] : words[i];
    if (!line || measure(svg, next, size, weight) <= width) { line = next; continue; }
    if (lines.length === max - 1) {                                    // no room for another line: cut this one short
      let cut = line + ' ' + words.slice(i).join(' ');
      while (cut.length > 3 && measure(svg, cut + '…', size, weight) > width) cut = cut.slice(0, -1);
      lines.push(cut.trimEnd() + '…'); return lines;
    }
    lines.push(line); line = words[i];
  }
  if (line) lines.push(line);
  return lines;
}

/** White words with a dark edge and a soft shadow, readable on any footage without a box. */
export function outlined(p, x, y, s, size, weight = 600, anchor = 'middle') {
  return node(p, 'text', {x, y, 'font-family': F, 'font-size': size, 'font-weight': weight, fill: '#FFFFFF', 'text-anchor': anchor, 'dominant-baseline': 'central',
    stroke: 'rgba(0,0,0,.5)', 'stroke-width': size * .09, 'stroke-linejoin': 'round', 'paint-order': 'stroke fill',
    style: `white-space:pre;filter:drop-shadow(0 ${size * .04}px ${size * .12}px rgba(0,0,0,.55))`}, s);
}

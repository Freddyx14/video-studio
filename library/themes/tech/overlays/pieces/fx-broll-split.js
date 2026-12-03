import {C, stage, unit, photo, chip, label, fx, up, span, snap} from '../../kit.js';

// Split screen: a rounded b-roll window drops over the top half (an image if `image` is given, otherwise glowing rings and a play mark)
// with a price-style sticker chip on its corner and a glowing divider; the speaker's footage stays in the bottom half. Props: image, sticker, tag.
export const meta = {duration: 4, live: true};
export const defaults = {image: null, sticker: '$29 / MO', tag: 'B-ROLL'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, x = 40, y = 235, w = 1000, h = 660;
  const u = unit(st, st.root, {x, y, w, h, r: 46, from: [0, -140], alpha: 1.2});
  const cx = x + w / 2, cy = y + h / 2;
  if (p.image) photo(st, u.g, {x, y, w, h, r: 46, image: p.image, wash: .15});
  else {
    [0, 1, 2].forEach(i => u.g.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3).attr('r', 90 + i * 70).attr('opacity', .5 - i * .13));
    u.g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 62).attr('fill', C.accent).attr('fill-opacity', .22).attr('filter', fx('glow'));
    u.g.append('path').attr('d', 'M-16 -22 L26 0 L-16 22 Z').attr('transform', `translate(${cx} ${cy})`).attr('fill', C.white).attr('stroke', C.white).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
    label(u.g, x + 44, y + 70, up(p.tag), {size: 24, weight: 700, track: .34, color: C.dim});
  }
  const line = st.root.append('rect').attr('y', 910).attr('height', 6).attr('rx', 3).attr('fill', C.accent).attr('filter', fx('glow'));
  const tag = chip(st, st.root, p.sticker, {x: x + w - 36, y: y + h - 56, size: 28, dot: 'accent', align: 'end', mono: true});
  const life = p.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    u.set(span(t, .05, .85), span(t, out, .45));
    const a = snap(span(t, .45, .8)) * (1 - snap(span(t, out, .35)));
    line.attr('width', 900 * a).attr('x', 90 + 450 * (1 - a)).attr('opacity', a > 0 ? 1 : 0);
    tag.set(span(t, 1.0, .5) * (1 - snap(span(t, out, .3))));
  }};
}

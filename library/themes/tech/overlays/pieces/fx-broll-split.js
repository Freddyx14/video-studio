import {C, stage, unit, portrait, chip, label, fx, up, span, snap} from '../../kit.js';

// Split screen: a rounded b-roll window drops over the top half (an image if `image` is given, otherwise the sample presenter)
// with a price-style sticker chip on its corner and a glowing divider; the speaker's footage stays in the bottom half. Props: image, sticker, tag.
export const meta = {duration: 4, live: true};
export const defaults = {image: null, sticker: '$29 / MO', tag: 'B-ROLL'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, x = 40, y = 235, w = 1000, h = 660;
  const u = unit(st, st.root, {x, y, w, h, r: 46, from: [0, -140], alpha: 1.2});
  const pic = await portrait(st, u.g, {x, y, w, h, r: 46, image: p.image, sample: 2, focus: .58});
  if (!p.image) {
    u.g.append('rect').attr('x', x + 28).attr('y', y + 28).attr('width', 200).attr('height', 62).attr('rx', 31).attr('fill', C.ink).attr('fill-opacity', .74);
    label(u.g, x + 128, y + 68, up(p.tag), {size: 24, weight: 700, track: .3, anchor: 'middle'});
  }
  const line = st.root.append('rect').attr('y', 910).attr('height', 6).attr('rx', 3).attr('fill', C.accent).attr('filter', fx('glow'));
  const tag = chip(st, st.root, p.sticker, {x: x + w - 36, y: y + h - 56, size: 28, dot: 'accent', align: 'end', mono: true});
  const life = p.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    u.set(span(t, .05, .85), span(t, out, .45));
    pic.zoom(1 + .05 * span(t, 0, life));
    const a = snap(span(t, .45, .8)) * (1 - snap(span(t, out, .35)));
    line.attr('width', 900 * a).attr('x', 90 + 450 * (1 - a)).attr('opacity', a > 0 ? 1 : 0);
    tag.set(span(t, 1.0, .5) * (1 - snap(span(t, out, .3))));
  }};
}

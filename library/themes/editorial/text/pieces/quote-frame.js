import {C, F, stage, label, lines, ornament, eyebrow, foil, span, glide, clamp} from '../../kit.js';
import {page, sc, fitWrap, fade, gone, outOf} from './_local.js';

// A pull quote inside a thin double hairline frame (rounded) with a diamond at each corner; the frame draws first, then the
// eyebrow, the quote rising line by line (one *marked* word in italic foil), an ornament and the attribution. Props: quote, by, role, tag, field.
export const meta = {duration: 6, live: true};
export const defaults = {quote: 'Done beats *perfect* every single time', by: 'Note to self', role: 'Pinned since day one', tag: 'In their words', field: 'wine'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W} = st, pg = page(st, []), out = outOf(props), dark = st.field.dark, sub = dark ? C.rose : C.umber;
  const fx = 72, fw = W - 2 * fx, pad = 78, tw = fw - 2 * pad, ah = (props.by ? 56 : 0) + (props.role ? 46 : 0), th = props.tag ? 84 : 0;
  const {size, lines: ls} = fitWrap(sc(props.quote), tw, 128, 7, {}, {maxH: pg.h - 2 * pad - 150 - ah - th});
  const bh = th + ls.length * size * 1.04 + 40 + 44 + ah, fh = bh + 2 * pad, fy = pg.mid - fh / 2;
  const frames = [[0, 22, 2.5], [16, 10, 1.5]].map(([i, r, sw]) => st.root.append('rect').attr('x', fx + i).attr('y', fy + i).attr('width', fw - 2 * i).attr('height', fh - 2 * i)
    .attr('rx', r).attr('fill', 'none').attr('stroke', st.accent).attr('stroke-width', sw).attr('pathLength', 1).attr('stroke-dasharray', 1).attr('stroke-dashoffset', 1));
  const dm = [[fx + 16, fy + 16], [fx + fw - 16, fy + 16], [fx + 16, fy + fh - 16], [fx + fw - 16, fy + fh - 16]].map(([x, y]) =>
    st.root.append('path').attr('d', `M${x} ${y - 13}L${x + 13} ${y}L${x} ${y + 13}L${x - 13} ${y}Z`).attr('fill', foil(st)).attr('opacity', 0));
  const y = fy + pad;
  const eb = props.tag ? eyebrow(st.root, W / 2, y + 26, props.tag, {size: 28, color: st.accent, anchor: 'middle'}) : null;
  const hd = lines(st, st.root, ls, W / 2, y + th, size, {anchor: 'middle', font: F.head}), ry = hd.bottom + 40;
  const orn = ornament(st.root, W / 2, ry, 220, {color: st.accent, anchor: 'middle'});
  const by = props.by ? label(st.root, W / 2, ry + 62, props.by, {size: 30, color: st.fg, anchor: 'middle'}) : null;
  const role = props.role ? label(st.root, W / 2, ry + 62 + 46, props.role, {size: 28, color: sub, weight: 500, anchor: 'middle'}) : null;
  const t0 = 1.3, end = t0 + ls.length * .3;
  return {seek(t) {
    const o = gone(t, out);
    frames.forEach((f, i) => f.attr('stroke-dashoffset', (1 - glide(span(t, .15 + i * .3, 1.1))).toFixed(4)).attr('opacity', 1 - o));
    dm.forEach((d, i) => d.attr('opacity', (clamp((t - .9 - i * .25) / .3) * (1 - o)).toFixed(3)));
    eb?.seek(span(t, 1.0, .6) * (1 - o)); hd.seek(t, t0, out, .3, .6);
    orn.draw(glide(span(t, end + .1, .6)) * (1 - o)); by?.attr('opacity', fade(t, end + .55, out)); role?.attr('opacity', fade(t, end + .85, out));
  }};
}

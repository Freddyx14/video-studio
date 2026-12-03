// Shared helpers for the "panels" group: grade-wipe, line-panel, pop-cards, icon-strike, comment-cta, follow-chip.
import {C, F, clamp, span, mix, FR, wrap, measure} from '../../kit.js';

export const PANEL = C.ink;
/** span in frames: sp(t, startSeconds, frames) -> 0..1 */
export const sp = (t, start, frames) => span(t, start, FR(frames));
export const lerp = mix;
/** Blur an element by px (0 = none). Pure function of the value. */
export const blurTo = (node, px) => node.style('filter', px > .25 ? `blur(${px.toFixed(1)}px)` : null);
export const setRect = (node, x, y, w, h) => node.attr('x', x.toFixed(1)).attr('y', y.toFixed(1)).attr('width', Math.max(0, w).toFixed(1)).attr('height', Math.max(0, h).toFixed(1));

/** A rounded dark merlot panel with a thin cream border (15%) that can collapse to a bare line.
 *  set(cx, cy, w, h, show) positions it; returns whether it is open enough to show contents. `content` is clipped to the panel. */
export function panelBox(st, parent, {radius = 36} = {}) {
  const grp = parent.append('g'), cid = st.uid('pn');
  const cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('rx', radius);
  const body = grp.append('rect').attr('fill', PANEL).attr('fill-opacity', .97).attr('rx', radius);
  const content = grp.append('g').attr('clip-path', `url(#${cid})`);
  const edge = grp.append('rect').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .15).attr('stroke-width', 3).attr('rx', radius);
  const bar = grp.append('rect').attr('fill', C.cream);
  return {g: grp, content, set(cx, cy, w, h, show = true) {
    grp.attr('opacity', show && w > 1 ? 1 : 0); if (!show || w <= 1) return false;
    const open = h > 8, x = cx - w / 2, y = cy - h / 2;
    for (const n of [body, edge]) { setRect(n, x, y, w, h); n.attr('opacity', open ? 1 : 0); }
    setRect(cr, x, y, w, h); content.attr('opacity', h > 40 ? 1 : 0);
    setRect(bar, x, cy - 2, w, 4).attr('opacity', open ? 0 : 1); return open;
  }};
}

/** A generic film-strip glyph, centred on 0,0 in a box of size s. */
export function filmGlyph(parent, s, {color = C.cream, op = 1} = {}) {
  const gr = parent.append('g').attr('opacity', op), w = s * .78, h = s * .6, r = s * .06;
  gr.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', r).attr('fill', 'none').attr('stroke', color).attr('stroke-width', s * .06);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) gr.append('rect').attr('x', side * (w / 2 - s * .13) - s * .035).attr('y', -h / 2 + s * .08 + i * (h - s * .16) / 3 - s * .03).attr('width', s * .07).attr('height', s * .06).attr('rx', 2).attr('fill', color);
  gr.append('rect').attr('x', -w * .26).attr('y', -h * .3).attr('width', w * .52).attr('height', h * .6).attr('rx', r * .6).attr('fill', color).attr('opacity', .28);
  return gr;
}
/** Play triangle centred on 0,0, about s tall. */
export const playGlyph = (parent, s, color) => parent.append('path').attr('d', `M${-s * .34},${-s * .5} L${s * .56},0 L${-s * .34},${s * .5} Z`).attr('fill', color).attr('stroke', color).attr('stroke-width', s * .12).attr('stroke-linejoin', 'round');
/** A check mark path centred on 0,0. */
export const checkD = s => `M${-s * .5},${s * .02} L${-s * .14},${s * .38} L${s * .52},${-s * .36}`;
/** A heart outline of about s wide, centred on 0,0. */
export const heartD = s => { const k = s / 14; return `M0,${4 * k} C${-7 * k},${-1 * k} ${-4 * k},${-7 * k} 0,${-3 * k} C${4 * k},${-7 * k} ${7 * k},${-1 * k} 0,${4 * k} Z`; };

/** A label that fits: one line at `size`, else wrapped (up to `maxLines`) with the size shrunk until it fits. Returns {lines, size}. */
export function fitLabel(str, maxW, size, o = {}, maxLines = 2, minSize = 20) {
  for (let s = size; s >= minSize; s -= 2) { const ls = wrap(str, s, maxW, o); if (ls.length <= maxLines && ls.every(l => measure(l, s, o) <= maxW)) return {lines: ls, size: s}; }
  return {lines: wrap(str, minSize, maxW, o).slice(0, maxLines), size: minSize};
}

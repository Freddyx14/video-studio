import {C, stage, loadImages, span, hash, leave, FR, MAIN} from '../../kit.js';
import {tintPair, gradient, lerpRect, holePath, focalFor} from './_frames.js';

// Recursive picture-in-picture: the whole frame shrinks (6 f) into a white-bordered 9:16 window that shows the same frame
// (and so the window again, `levels` deep), then an infinite zoom INTO the window (9 f, scale W/window, i.e. the window becomes the
// frame) hands over to the next shot. An overlay cannot show the footage, so frames are a soft tinted placeholder (`tint`, or a
// `picture` URL); the area outside the window is a merlot fill at `outer` opacity (0 = the footage shows through).
// Props: levels, tint (name | [c1, c2]), picture (url), fill (placeholder opacity), outer (0..1), x, y, w (window, 9:16), at (shrink start, s),
// zoomAt (zoom start, s), shrinkFrames, zoomFrames, border (px).
export const meta = {duration: 1.6, live: true};
export const defaults = {levels: 4, tint: 'moss', picture: '', fill: .85, outer: 0, x: 378, y: 120, w: 324, begin: .1, zoomAt: 1.1, shrinkFrames: 6, zoomFrames: 9, border: 9};

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), W = 1080, H = 1920, life = props.life ?? meta.duration;
  const win = {x: p.x, y: p.y, w: p.w, h: p.w * H / W}, FULL = {x: 0, y: 0, w: W, h: H}, {k, fx, fy} = focalFor(win, W);
  const [pic] = p.picture ? await loadImages([p.picture], 540, 960) : [null];
  const root = st.root.append('g'), sheet = root.append('path').attr('fill', C.ink).attr('fill-rule', 'evenodd').attr('opacity', p.outer);
  const holder = root.append('g'), fills = [];
  // one frame = placeholder fill + (d > 0) a bordered window holding the frame again at window scale
  function frame(parent, d) {
    const g = parent.append('g'), pair = tintPair(p.tint, d, 3);
    const f = g.append(pic && d === p.levels ? 'image' : 'rect').attr('width', W).attr('height', H);
    if (pic && d === p.levels) f.attr('href', pic).attr('preserveAspectRatio', 'xMidYMid slice'); else f.attr('fill', gradient(st, d % 2 ? [pair[1], pair[0]] : pair));
    fills.push({node: f, d});
    let inner = null;
    if (d > 0) {
      inner = g.append('g').attr('transform', `translate(${win.x} ${win.y}) scale(${win.w / W} ${win.h / H})`);
      frame(inner, d - 1);
      g.append('rect').attr('x', win.x).attr('y', win.y).attr('width', win.w).attr('height', win.h).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', p.border);
    }
    return {g, inner};
  }
  const top = frame(holder, p.levels), edge = root.append('rect').attr('fill', 'none').attr('stroke', C.white);
  const zoomAt = Math.min(p.zoomAt, life - FR(p.zoomFrames) - FR(1));
  return {seek(t) {
    const sp = MAIN(span(t, p.begin, FR(p.shrinkFrames))), ze = MAIN(span(t, zoomAt, FR(p.zoomFrames))), s = Math.pow(k, ze);
    const r0 = lerpRect(FULL, win, sp), r = {x: fx + (r0.x - fx) * s, y: fy + (r0.y - fy) * s, w: r0.w * s, h: r0.h * s};
    root.attr('opacity', t < p.begin ? 0 : 1 - MAIN(span(ze, .85, .15))).style('filter', ze > 0 && ze < 1 ? `blur(${(Math.sin(ze * Math.PI) * 9).toFixed(1)}px)` : null);
    holder.attr('transform', `translate(${r.x.toFixed(2)} ${r.y.toFixed(2)}) scale(${(r.w / W).toFixed(5)} ${(r.h / H).toFixed(5)})`);
    top.inner?.attr('opacity', MAIN(span(sp, .45, .55)));
    const hand = 1 - MAIN(span(ze, .65, .35));                       // the frame's own placeholder clears as the window takes the whole frame
    fills.forEach(f => f.node.attr('opacity', (f.d === p.levels ? p.fill * hand : p.fill).toFixed(3)));
    edge.attr('x', r.x).attr('y', r.y).attr('width', r.w).attr('height', r.h).attr('stroke-width', p.border * s).attr('opacity', 1 - MAIN(span(ze, .8, .2)));
    sheet.attr('d', holePath(r)).attr('opacity', p.outer * (1 - ze));
  }};
}

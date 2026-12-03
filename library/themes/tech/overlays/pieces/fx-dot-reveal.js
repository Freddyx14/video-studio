import {C, stage, fx, span, snap, glide, settle, clamp} from '../../kit.js';

// The shot builds itself out of dots: an ink veil covers the frame and a grid of round windows opens from the centre in a ripple, each
// showing the footage underneath; the windows swell until they merge and the veil clears, with a thin brand-colour ring flaring on each
// dot as it opens. Props: cols (dots across), hold (s the dot picture stays before it merges).
export const meta = {duration: 3.4, live: true};
export const defaults = {cols: 30, hold: 1.1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W, H} = st, p = {...defaults, ...props}, cols = Math.round(p.cols), sp = W / cols, rows = Math.ceil(H / sp) + 1;
  const mid = st.defs.append('mask').attr('id', st.uid('dotmask')).attr('maskUnits', 'userSpaceOnUse').attr('x', 0).attr('y', 0).attr('width', W).attr('height', H);
  mid.append('rect').attr('width', W).attr('height', H).attr('fill', '#fff');
  const dots = [], rings = st.root.append('g').attr('filter', fx('glow'));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = (i + .5) * sp, cy = (j + .5) * sp + (H - rows * sp) / 2, d = Math.hypot(cx - W / 2, cy - H / 2) / Math.hypot(W / 2, H / 2);
    dots.push({c: mid.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', '#000'), r: rings.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3), d});
  }
  const veil = st.root.append('rect').attr('width', W).attr('height', H).attr('fill', C.ink).attr('mask', `url(#${mid.attr('id')})`);
  veil.node().parentNode.appendChild(rings.node());
  const life = p.life ?? meta.duration, merge = .3 + p.hold + .9;
  return {seek(t) {
    const grow = glide(span(t, merge - .2, .8)), clear = glide(span(t, merge + .5, .5));
    veil.attr('opacity', .93 * (1 - clear)).attr('display', clear >= 1 ? 'none' : null);
    dots.forEach(({c, r, d}) => {
      const q = settle(span(t, .1 + d * .9, .6)), rad = sp * (.42 * q + .5 * grow);
      c.attr('r', Math.max(0, rad));
      const flare = Math.sin(clamp(span(t, .1 + d * .9, .6)) * Math.PI) * (1 - grow);
      r.attr('r', Math.max(0, sp * .5 * q + 2)).attr('opacity', .85 * flare * (1 - clear));
    });
  }};
}

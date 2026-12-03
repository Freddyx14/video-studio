import {C, stage, chip, fx, span, glide, io, spring, mix, up} from '../../kit.js';

// A before/after slider: a glowing handle sweeps left to right across the frame; the side it has not reached yet stays
// dimmed and flat (BEFORE), the side it has crossed is clear (AFTER). Two glass chips name the sides.
// Props: before, after, y (the handle's height; keep it below the face).
export const meta = {duration: 3.2, live: true};
export const defaults = {before: 'BEFORE', after: 'AFTER', y: 1250};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, y = p.y;
  const veil = st.root.append('rect').attr('y', 0).attr('height', H).attr('fill', C.ink);
  const line = st.root.append('rect').attr('y', 0).attr('height', H).attr('width', 6).attr('rx', 3).attr('fill', C.white).attr('filter', fx('glow'));
  const hg = st.root.append('g').attr('filter', fx('lift'));
  hg.append('circle').attr('r', 54).attr('fill', C.ink).attr('fill-opacity', .72);
  hg.append('circle').attr('r', 54).attr('fill', C.white).attr('fill-opacity', .1);
  hg.append('circle').attr('r', 54).attr('fill', 'none').attr('stroke', C.white).attr('stroke-opacity', .6).attr('stroke-width', 3);
  hg.append('path').attr('d', 'M-14 -14 L-28 0 L-14 14 M14 -14 L28 0 L14 14').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const cb = chip(st, st.root, up(p.before), {x: 1010, y: 270, size: 24, align: 'end'});
  const ca = chip(st, st.root, up(p.after), {x: 70, y: 270, size: 24, dot: 'accent'});
  const life = props.life ?? meta.duration, out = Math.max(2.4, life - .45);
  return {seek(t) {
    const q = io(span(t, .35, 1.9)), x = mix(-70, W + 70, q), a = glide(span(t, 0, .25)) * (1 - glide(span(t, out, .4)));
    veil.attr('x', Math.max(0, x)).attr('width', Math.max(0, W - Math.max(0, x))).attr('opacity', .52 * a);
    line.attr('x', x - 3).attr('opacity', a * (x > -20 && x < W + 20 ? 1 : 0));
    hg.attr('transform', `translate(${x.toFixed(1)} ${y}) scale(${(.6 + .4 * spring(span(t, .1, .5))).toFixed(3)})`).attr('opacity', a * (x > -40 && x < W + 40 ? 1 : 0));
    cb.set(glide(span(W - x, 240, 160)) * a); ca.set(glide(span(x, 240, 160)) * a);
  }};
}

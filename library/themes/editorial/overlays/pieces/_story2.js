// Shared helpers for the "story2" concept pieces: hamster-wheel, content-ad, path-dropoff.
// All pieces draw in a local frame centred on (0,0), about 940 x 370 (the clear band y 230-600 of the 1080x1920 reel).
// `place(t)` puts that frame at props.x / props.y with props.scale and fades it out near props.life.
import {C, F, stage, span, FR, ease, leave, capH, measure, twoToneInk, twoToneGold} from '../../kit.js';

export const GW = 900;
export const GROT = {font: F.grot, weight: GW};
export const PANEL = C.ink, PANEL2 = C.wine, PANEL3 = C.umber;
/** span in frames: sp(t, startSeconds, frames) -> 0..1 */
export const sp = (t, start, frames) => span(t, start, FR(frames));
export const lerp = (a, b, q) => a + (b - a) * q;

/** Overlay stage + a root group placed by props {x, y, scale}; place(t) also animates the exit (fast) before `life`. */
export function band(el, p, life) {
  const st = stage(el, {mode: 'overlay'}), outer = st.root.append('g'), root = outer.append('g');
  return {st, root, place(t) {
    const out = ease(leave(t, life, .22)), s = (p.scale ?? 1) * (1 - .05 * out);
    outer.attr('transform', `translate(${p.x ?? 540} ${((p.y ?? 415) + out * 16).toFixed(1)}) scale(${s.toFixed(4)})`).attr('opacity', (1 - out).toFixed(3));
    return 1 - out;
  }};
}

/** A merlot pill (own surface, so the label stays cream) centred on 0,0 of its group. Returns {g, w, h}. */
export function pill(parent, str, {size = 36, pad = 26, track = .05, color = C.cream, fill = PANEL, border = true} = {}) {
  const o = {...GROT, track}, w = measure(str, size, o) + pad * 2, h = size * 1.55, g = parent.append('g');
  g.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', Math.min(16, h / 2)).attr('fill', fill);
  if (border) g.append('rect').attr('x', -w / 2 + 1).attr('y', -h / 2 + 1).attr('width', w - 2).attr('height', h - 2).attr('rx', Math.min(16, h / 2)).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .28).attr('stroke-width', 2);
  g.append('text').attr('x', track * size / 2).attr('y', capH(size, o) / 2).attr('text-anchor', 'middle').attr('fill', color)
    .style('font', `${GW} ${size}px ${F.grot}`).style('letter-spacing', `${track}em`).text(str);
  return {g, w, h};
}

/** A coin of radius r with a "$" (gold flips to dark gold over bright footage); centred on 0,0. */
export function coin(parent, r, {sign = '$'} = {}) {
  const g = parent.append('g');
  g.append('circle').attr('r', r).attr('fill', twoToneGold()).attr('stroke', C.ink).attr('stroke-width', Math.max(3, r * .12));
  g.append('circle').attr('r', r * .72).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-opacity', .45).attr('stroke-width', Math.max(2, r * .07));
  g.append('text').attr('y', capH(r * 1.15, GROT) / 2).attr('text-anchor', 'middle').attr('fill', C.ink).style('font', `${GW} ${r * 1.15}px ${F.grot}`).text(sign);
  return g;
}

/** Thick round-capped line used for the line art; colour is the two-tone ink so it reads on any footage. */
export const stroke = (parent, w = 9, color = null) => parent.append('line').attr('stroke', color ?? twoToneInk()).attr('stroke-width', w).attr('stroke-linecap', 'round');
export const setLine = (n, x1, y1, x2, y2) => n.attr('x1', x1.toFixed(1)).attr('y1', y1.toFixed(1)).attr('x2', x2.toFixed(1)).attr('y2', y2.toFixed(1));

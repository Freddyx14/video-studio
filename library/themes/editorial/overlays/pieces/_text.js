import {C, F, measure, text, clamp, span, mix, RISE, FR, ease, twoToneInk, twoToneGold} from '../../kit.js';

// Shared helpers of the merlot text group (serif-behind-head, grotesk-stack, payoff-word, caption-fly, prompt-bar).
export const plain = s => String(s ?? '').replace(/\*/g, '');
export const lerp = (a, b, q) => a + (b - a) * q;
export const GROT = {font: F.grot, weight: 900};
/** transform a node: scale s and rotate r (degrees) about (cx, cy), then move by (dx, dy). */
export const xf = (node, cx, cy, s = 1, r = 0, dx = 0, dy = 0) => node.attr('transform', `translate(${(cx + dx).toFixed(2)} ${(cy + dy).toFixed(2)}) rotate(${r.toFixed(2)}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`);
/** a blur of px pixels (none below a quarter pixel) */
export const blurTo = (node, px) => node.style('filter', px > .25 ? `blur(${px.toFixed(1)}px)` : null);

/** The italic serif payoff in four variants. seek(t, out): t = time in the piece, out = 0..1 exit progress.
 *  settle  lands at 140% and settles in 2 f (gold);  fade  fades in over 5 f;  wipe  wipes in from the left on a merlot box (gold);
 *  slam  merlot on a cream label, slams in from 150% tilted and settles to -4 degrees in 3 f.
 *  o: {variant, text, x (centre), y (baseline), size, at, setup (settle/fade: a cream setup before the word), color} */
export function payoff(st, parent, {variant = 'settle', text: str = 'Listo.', x = 540, y = 600, size = 160, at = .3, setup = '', setupAt = .05, color = null} = {}) {
  const word = plain(str), o = {font: F.italic}, wb = measure(word, size, o), ws = setup ? measure(plain(setup) + ' ', size, o) : 0, tot = wb + ws, x0 = x - tot / 2;
  const root = (parent.root ?? parent).append('g').attr('opacity', 0), cy = y - size * .3;
  const mk = (p, px, t, col) => text(p, px, y, t, {font: F.italic, size, color: col});
  if (variant === 'settle') {
    const su = setup ? mk(root, x0, plain(setup) + ' ', twoToneInk()) : null, gw = root.append('g'), wd = mk(gw, x0 + ws, word, color ?? twoToneGold()), wcx = x0 + ws + wb / 2;
    return {seek(t, out = 0) {
      su?.attr('opacity', ease(span(t, setupAt, FR(2))));
      const q = clamp((t - at) / FR(2)), e = 1 - Math.pow(1 - q, 3);
      wd.attr('opacity', t >= at ? 1 : 0); xf(gw, wcx, cy, mix(1.4, 1, e));
      root.attr('opacity', 1 - ease(out)).attr('transform', `translate(0 ${(-out * size * .25).toFixed(1)})`); }};
  }
  if (variant === 'fade') {
    const wd = mk(root, x0 + ws, word, color ?? twoToneInk()), su = setup ? mk(root, x0, plain(setup) + ' ', twoToneInk()) : null;
    return {seek(t, out = 0) { const a = ease(span(t, at, FR(5))); su?.attr('opacity', ease(span(t, setupAt, FR(4)))); wd.attr('opacity', a); root.attr('opacity', 1 - ease(out)); }};
  }
  if (variant === 'wipe') {
    const padX = size * .22, h = size * 1.12, bx = x - wb / 2 - padX, bw = wb + padX * 2, cid = st.uid('wipe'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', bx - 4).attr('y', y - size * .86).attr('height', h);
    const gg = root.append('g').attr('clip-path', `url(#${cid})`);
    gg.append('rect').attr('x', bx).attr('y', y - size * .86).attr('width', bw).attr('height', h).attr('fill', C.ink);
    mk(gg, x - wb / 2, word, color ?? C.gold);
    return {seek(t, out = 0) { const q = RISE(span(t, at, FR(4))); cr.attr('width', (bw + 8) * q); root.attr('opacity', t >= at ? 1 - ease(out) : 0); }};
  }
  // slam
  const padX = size * .26, h = size * 1.2, gs = root.append('g');
  gs.append('rect').attr('x', x - wb / 2 - padX).attr('y', y - size * .86).attr('width', wb + padX * 2).attr('height', h).attr('fill', C.cream);
  mk(gs, x - wb / 2, word, color ?? C.ink);
  const ccy = y - size * .86 + h / 2;
  return {seek(t, out = 0) {
    const q = clamp((t - at) / FR(3)), e = 1 - Math.pow(1 - q, 3);
    xf(gs, x, ccy, mix(1.5, 1, e), mix(-10, -4, e), 0, out * 40);
    root.attr('opacity', t >= at ? Math.min(1, (t - at) / FR(1)) * (1 - ease(out)) : 0); }};
}

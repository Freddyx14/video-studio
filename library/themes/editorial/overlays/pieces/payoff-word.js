import {C, F, stage, measure, fit, text, span, FR, RISE} from '../../kit.js';
import {payoff, plain} from './_text.js';

// The italic serif payoff right after a setup, in four variants (gold only on the hero answer):
//   settle  lands at 140% and settles in 2 frames, gold. Optional `setup` (cream, same line): "Claude" + "did."
//   fade    fades in and out, cream ("nothing.")
//   wipe    wipes in from the left on a merlot box, gold; optional `over` = a bigger grotesk word on a merlot box above it
//   slam    merlot on a cream label, slams in from ~150% tilted, settles at -4 degrees in 3 frames
// Props: variant, text, setup, over, x (centre), y (baseline), size (max, fitted to width), width, at (s, when the answer lands), color, life.
export const meta = {duration: 2.4, live: true};
export const defaults = {variant: 'settle', text: 'did.', setup: 'Claude', over: '', x: 540, y: 600, size: 200, width: 880, begin: .5};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), variant = props.variant ?? 'settle', o = {font: F.italic}, line = plain(props.text ?? 'did.');
  const setup = variant === 'settle' || variant === 'fade' ? props.setup : '';
  const full = (setup ? plain(setup) + ' ' : '') + line + (variant === 'wipe' || variant === 'slam' ? '  ' : '');
  const size = Math.min(props.size ?? 200, fit(full, props.width ?? 880, 1000, o));
  const X = props.x ?? 540, Y = props.y ?? 600, pw = payoff(st, st.root, {variant, text: line, setup, x: X, y: Y, size, at: props.begin ?? .5, color: props.color});
  let over = null;
  if (props.over) {
    const og = {font: F.grot, weight: 900}, s2 = fit(props.over, (props.width ?? 880) - 70, size * 1.3, og), w = measure(props.over, s2, og), px = s2 * .2, y2 = Y - size * .86 - s2 * 1.08 - 10;
    const cid = st.uid('ov'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', y2 - 6).attr('width', 1080).attr('height', s2 * 1.04 + 12);
    const inner = st.root.append('g').attr('clip-path', `url(#${cid})`).append('g'); inner.append('rect').attr('x', X - w / 2 - px).attr('y', y2).attr('width', w + px * 2).attr('height', s2 * 1.04).attr('fill', C.ink);
    text(inner, X - w / 2, y2 + s2 * .8, props.over, {...og, size: s2, color: C.cream});
    over = {inner, h: s2 * 1.1};
  }
  const life = props.life ?? meta.duration, exit = variant === 'fade' ? FR(8) : FR(4);
  return {seek(t) {
    const out = span(t, life - exit, exit);
    pw.seek(t, out);
    if (over) { const p = RISE(span(t, 0, FR(3))); over.inner.attr('transform', `translate(0 ${((1 - p) * over.h - out * over.h).toFixed(1)})`); }
  }};
}

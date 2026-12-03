import {C, STEP, stage, glass, word, label, fit, capH, measure, fx, up, span, snap, spring, glide} from '../../kit.js';

// A tag: a rounded frosted glass badge springs in on the beat (a small overshoot), the word in heavy capitals builds on it
// with a glowing dot, and the ring text runs as a tracked label along its foot. `r` is half the badge size. `solid: false`
// makes a deeper, darker badge.
export const meta = {duration: 3.5, live: true};
export const defaults = {text: 'NEW', ring: 'LIMITED RUN', x: 850, y: 380, r: 150, tilt: -6, solid: true};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), r = props.r ?? 150, x = props.x ?? 850, y = props.y ?? 380, solid = props.solid !== false, txt = up(props.text);
  const g = st.root.append('g'), inner = g.append('g');
  glass(st, inner, {x: -r, y: -r, w: r * 2, h: r * 2, r: r * .42, alpha: solid ? 1.2 : 1.6, tint: 'accent'});
  const size = fit(txt, r * 1.5, r * .86), cap = capH(size);
  const wd = word(inner, txt, 0, cap / 2 - r * .05, size, {color: C.white, seed: 5});
  inner.append('circle').attr('cx', 0).attr('cy', -r * .62).attr('r', r * .05).attr('fill', C.accent).attr('filter', fx('glow'));
  const ring = props.ring ? label(inner, 0, r - 30, up(props.ring), {size: Math.min(22, r * 1.4 / Math.max(4, String(props.ring).length) / .9), anchor: 'middle', track: .3, weight: 700, color: C.dim, opacity: 0}) : null;
  const life = props.life ?? meta.duration, out = Math.max(.8, life - .4);
  return {seek(t) {
    const a = spring(span(t, 0, .6)), b = snap(span(t, out + .1, .4)), s = Math.max(0.001, a * (1 - b)), rot = (props.tilt ?? -6) + (1 - Math.min(1, a)) * -14;
    g.attr('transform', `translate(${x} ${y}) rotate(${rot.toFixed(2)}) scale(${s.toFixed(3)})`).attr('opacity', glide(span(t, 0, .15)) * (1 - glide(b)));
    wd.seek(t, {at: .15, step: .05, hold: .07, out, outStep: .03});
    ring?.attr('opacity', glide(span(t, .4, .4)) * (t < out ? 1 : 0));
  }};
}

import {C, F, stage, unit, label, rule, span, glide, snap, up, fit} from '../../kit.js';

// A clean headline card drops from the top edge with a spring and settles above the head: kicker, two heavy lines (the second in the
// brand colour) and an accent rule that draws under them, all moving as one unit. Props: kicker, line1, line2.
export const meta = {duration: 3.6, live: true};
export const defaults = {kicker: 'THE PLAN', line1: 'Plan it once,', line2: 'reuse it.'};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, x = 50, y = 226, w = W - 100, h = 250;
  const u = unit(st, st.root, {x, y, w, h, r: 46, from: [0, -140]});
  const l1 = p.line1, l2 = p.line2, size = Math.min(76, fit([l1, l2], w - 100, 76, {weight: 800, track: -.01}));
  label(u.g, x + 50, y + 50, up(p.kicker), {size: 20, weight: 700, track: .3, color: C.dim});
  label(u.g, x + 50, y + 50 + size + 8, l1, {size, weight: 800, font: F.head, track: -.01, color: C.white});
  label(u.g, x + 50, y + 50 + size * 2 + 14, l2, {size, weight: 800, font: F.head, track: -.01, color: C.accent});
  const r = rule(u.g, x + 50, y + h - 12, x + 50 + 190, y + h - 12, {width: 6, color: C.accent});
  const life = props.life ?? meta.duration, out = life - .5;
  return {seek(t) {
    u.set(span(t, .1, .75), span(t, out, .45));
    r.draw(snap(span(t, .8, .5)));
  }};
}

import {C, F, stage, unit, word, label, fit, capH, measure, up, span, snap, glide, spring} from '../../kit.js';

// A clean two-line headline above the speaker's head: line one builds in white letter by letter; line two sits in a glass box tinted with the brand
// colour that springs in as ONE unit. Props: line1, line2, y (top of line one), size.
export const meta = {duration: 3.5, live: true};
export const defaults = {line1: 'How I plan', line2: 'every short video.', y: 280, size: 84};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W} = st, p = {...defaults, ...props}, o = {weight: 800, track: .02};
  const l1 = up(p.line1), l2 = up(p.line2), size = fit([l1, l2], 880, p.size, o), cap = capH(size, o);
  const y1 = p.y + cap, bh = size * 1.55, bw = measure(l2, size, o) + size * 1.1, bx = (W - bw) / 2, by = y1 + size * .42;
  const a = word(st.root, l1, W / 2, y1, size, {track: .02, lift: st, glow: false, seed: 4});
  const u = unit(st, st.root, {x: bx, y: by, w: bw, h: bh, r: bh / 2.6, tint: 'accent', from: [0, -30]});
  const b = word(u.g, l2, W / 2, by + bh / 2 + cap / 2, size, {track: .02, glow: false, seed: 9, lift: false});
  const life = p.life ?? meta.duration, out = Math.max(1.8, life - .5);
  return {seek(t) {
    a.seek(t, {at: .1, step: .035, hold: .08, out, outStep: .02});
    u.set(span(t, .6, .7), span(t, out, .4));
    b.seek(t, {at: .85, step: .03, hold: .08});
  }};
}

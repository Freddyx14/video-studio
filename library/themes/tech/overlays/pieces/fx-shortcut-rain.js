import {C, F, stage, glass, label, span, glide, hash, clamp} from '../../kit.js';

// Keyboard keys rain down the two sides of the frame (never through the speaker's face): glass keycaps that tumble as they fall under gravity
// and fade out near the bottom of the safe zone. Props: keys (the legends), count.
export const meta = {duration: 3.8, live: true};
export const defaults = {keys: ['K', 'J', 'Z', '⌘', '⇧', 'S', 'A', 'E', '⌃', 'V'], count: 16};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, keys = p.keys, n = p.count;
  const items = Array.from({length: n}, (_, i) => {
    const s = 104 + Math.round(hash(i, 1) * 36), left = i % 2 === 0, x = left ? 60 + s / 2 + hash(i, 2) * (230 - s) : 1020 - s / 2 - hash(i, 2) * (230 - s);
    const g = st.root.append('g'), accent = i % 4 === 0;
    glass(st, g, {x: -s / 2, y: -s / 2, w: s, h: s, r: 26, tint: accent ? 'accent' : null, shadow: false});
    label(g, 0, s * .18, keys[i % keys.length], {size: s * .5, anchor: 'middle', weight: 800, font: F.head, track: 0, color: accent ? 'accent' : 'white'});
    return {g, x, t0: .1 + i * .19, rot0: (hash(i, 3) - .5) * 50, spin: (hash(i, 4) - .5) * 160, s};
  });
  const life = props.life ?? meta.duration, out = Math.max(2.6, life - .4), G = 2500, TOP = 250, BOT = 1450;
  return {seek(t) {
    for (const k of items) {
      const dt = t - k.t0, y = TOP - 130 + .5 * G * Math.max(0, dt) ** 2 * .5 + 120 * Math.max(0, dt);
      const fadeIn = clamp(dt / .12), fadeOut = 1 - glide(span(y, BOT - 220, 200)), o = (1 - glide(span(t, out, .35)));
      k.g.attr('opacity', dt > 0 && y < BOT ? fadeIn * fadeOut * o : 0).attr('transform', `translate(${k.x.toFixed(1)} ${y.toFixed(1)}) rotate(${(k.rot0 + k.spin * Math.max(0, dt)).toFixed(1)})`);
    }
  }};
}

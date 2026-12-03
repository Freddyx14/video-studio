import {C, F, STEP, stage, word, chip, glass, fit, capH, measure, up, span, snap, glide, settle, spring} from '../../kit.js';

// A word in a pill: a frosted dark glass capsule opens from a small dot to the word's width with a soft spring, the word
// builds inside it in white, and the capsule closes and goes. A small glass tab sits under it. Props: word, y, size,
// sub (small label in the tab), align centre|left.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'TRENDING', y: 1580, size: 120, sub: 'THIS WEEK', align: 'centre'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W} = st, w = up(props.word), y = props.y ?? 1580;
  const size = fit(w, W * .78, props.size ?? 120), cap = capH(size), bw = measure(w, size) + size * .9, bh = cap + size * .8;
  const cx = props.align === 'left' ? 72 + bw / 2 : W / 2;
  const pill = glass(st, st.root, {x: cx - bw / 2, y: y - bh / 2, w: bw, h: bh, r: bh / 2, alpha: 1.35});
  const wd = word(st.root, w, cx, y + cap / 2, size, {seed: 8, lift: false});
  const tab = props.sub ? chip(st, st.root, up(props.sub), {x: cx, y: y + bh / 2 + 18, size: 19, dot: 'accent', align: 'middle'}) : null;
  const life = props.life ?? meta.duration, out = Math.max(.9, life - .45);
  return {seek(t) {
    const a = settle(span(t, 0, .55)), b = snap(span(t, out + .1, .4)), ww = Math.max(bh, bw * a) * (1 - b * .85), open = glide(span(t, 0, .2)) * (1 - glide(span(t, out + .2, .25)));
    pill.set({x: cx - ww / 2, w: ww, opacity: open});
    wd.seek(t, {at: .2, step: .04, hold: .07, out, outStep: .025});
    tab?.set(span(t, .35, .5) * (1 - snap(span(t, out, .3))));
  }};
}

import {C, STEP, stage, glass, word, label, fx, fit, capH, up, span, snap, glide, settle} from '../../kit.js';

// A tall rounded glass capsule slides down the frame edge with a soft settle, with a word stacked in it letter over
// letter, building from the top in heavy white capitals; a small tracked label at its foot. Leaves upward.
// Props: word, x (strip centre), width, top, bottom, label.
export const meta = {duration: 3.5, live: true};
export const defaults = {word: 'STYLE', x: 150, width: 170, top: 260, bottom: 1500, label: 'NO. 04'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), w = up(props.word), x = props.x ?? 150, sw = props.width ?? 170, top = props.top ?? 260, bot = props.bottom ?? 1500, H = bot - top;
  const cap0 = glass(st, st.root, {x: x - sw / 2, y: top, w: sw, h: H, r: sw / 2, alpha: 1.35});
  const n = [...w].length, size = Math.min(sw * .66, (H - 160) / Math.max(1, n) / .82), cap = capH(size), pitch = (H - 160) / Math.max(1, n);
  const letters = [...w].map((ch, i) => word(st.root, ch, x, top + 70 + pitch * i + pitch / 2 + cap / 2, size, {seed: i}));
  const lab = props.label ? label(st.root, x, bot - 44, up(props.label), {size: 18, anchor: 'middle', track: .3, opacity: 0}) : null;
  const life = props.life ?? meta.duration, out = Math.max(1, life - .45);
  return {seek(t) {
    const a = settle(span(t, 0, .6)), b = snap(span(t, out + .15, .5)), hh = Math.max(sw, H * a) * (1 - b * .9);
    cap0.set({y: top + H * b * .2 - 0, h: hh, opacity: glide(span(t, 0, .2)) * (1 - glide(span(t, out + .3, .25)))});
    letters.forEach((l, i) => l.seek(t, {at: .25 + i * .07, step: 0, hold: .09, out: out - (n - 1 - i) * .04, outStep: 0}));
    lab?.attr('opacity', .8 * glide(span(t, .6, .4)) * (1 - glide(span(t, out, .3))));
  }};
}

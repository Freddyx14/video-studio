import {C, STEP, stage, label, mono, rule, grad, up, pad, span, snap, glide} from '../../kit.js';

// A glowing gradient line draws across the frame (round caps); a caption in heavy tracked capitals rises onto it and a
// small mono index sits under it at the right. Props: caption, sub, index, y, x0, x1.
export const meta = {duration: 3.5, live: true};
export const defaults = {caption: 'THE NEW COLLECTION', sub: 'SPRING / SUMMER', index: '03', y: 1620, x0: 72, x1: 1008};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), y = props.y ?? 1620, x0 = props.x0 ?? 72, x1 = props.x1 ?? 1008;
  const rl = rule(st.root, x0, y, x1, y, {width: 5, color: grad(st, 'rc', [C.accent, C.violet, [1, C.violet, .0]], {x1: x0, x2: x1, user: true})});
  const cap = label(st.root, x0, y - 30, up(props.caption), {size: 40, track: .18, weight: 800, lift: true, opacity: 0});
  const sub = props.sub ? label(st.root, x0, y + 50, up(props.sub), {size: 20, track: .34, opacity: 0, lift: true}) : null;
  const idx = props.index ? mono(st.root, x1, y + 50, String(props.index).length < 3 && /^\d+$/.test(props.index) ? pad(+props.index) : up(props.index), {size: 22, anchor: 'end', lift: true, opacity: 0}) : null;
  const life = props.life ?? meta.duration, out = Math.max(1, life - .45);
  return {seek(t) {
    rl.range(snap(span(t, out, STEP * 2.5)), snap(span(t, 0, STEP * 3)));
    const a = glide(span(t, .2, .5)) * (1 - glide(span(t, out, .35)));
    cap.attr('opacity', a).attr('transform', `translate(0 ${((1 - glide(span(t, .2, .5))) * 22 + glide(span(t, out, .35)) * 10).toFixed(1)})`);
    sub?.attr('opacity', .85 * glide(span(t, .5, .5)) * (1 - glide(span(t, out, .3)))); idx?.attr('opacity', glide(span(t, .4, .5)) * (1 - glide(span(t, out, .3))));
  }};
}

import {C, STEP, stage, label, word, rule, grad, fit, up, span, snap, glide} from '../../kit.js';

// A minimal opening credit: a role in small tracked capitals over a name in heavy capitals that rises letter by letter, a
// short glowing line between, at the bottom-left of the frame. Props: role, name, x, y, align left|right.
export const meta = {duration: 3, live: true};
export const defaults = {role: 'DIRECTED BY', name: 'YOUR NAME', x: 72, y: 1600, align: 'left'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), right = props.align === 'right', x = right ? (props.x === defaults.x ? 1008 : props.x) : props.x ?? 72, y = props.y ?? 1600, anchor = right ? 'end' : 'start';
  const role = label(st.root, x, y, up(props.role), {size: 22, anchor, track: .36, lift: true, opacity: 0});
  const x1 = x + (right ? -90 : 90), rl = rule(st.root, x, y + 26, x1, y + 26, {width: 4, color: grad(st, 'cr', [C.accent, C.violet], {x1: Math.min(x, x1), x2: Math.max(x, x1), user: true})});
  const N = up(props.name), size = Math.min(58, fit(N, 800, 58)), name = word(st.root, N, x, y + 96, size, {anchor, track: .04, lift: true, seed: 6});
  const life = props.life ?? meta.duration, out = Math.max(1, life - .4);
  return {seek(t) {
    const a = glide(span(t, 0, .4)) * (1 - glide(span(t, out, .3)));
    role.attr('opacity', .85 * a).attr('transform', `translate(0 ${((1 - glide(span(t, 0, .4))) * 12).toFixed(1)})`);
    rl.range(snap(span(t, out, .3)), snap(span(t, .2, .5)));
    name.seek(t, {at: .3, step: .03, hold: .07, out, outStep: .02});
  }};
}

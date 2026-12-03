import {C, STEP, stage, glass, word, label, rule, grad, measure, capH, fit, fx, up, span, snap, glide, settle} from '../../kit.js';

// A name strap: a frosted glass card glides in from the left edge with a soft settle, the name builds in heavy capitals
// on it, a glowing gradient line draws under it and the role rises in tracked small capitals. Leaves the way it came.
export const meta = {duration: 4, live: true};
export const defaults = {name: 'ALEX RIVERA', role: 'MAKES THINGS MOVE', y: 1540};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), name = up(props.name), y = props.y ?? 1540, x0 = 56;
  const size = fit(name, 760, 76), cap = capH(size), h = cap + 140, w = measure(name, size) + 120;
  const gl = glass(st, st.root, {x: x0, y: y - h / 2, w, h, r: 40, alpha: 1.3});
  const dot = st.root.append('circle').attr('cx', x0 + 40).attr('cy', y - h / 2 + 52 + cap / 2).attr('r', 8).attr('fill', C.accent).attr('filter', fx('glow'));
  const nm = word(st.root, name, x0 + 68, y - h / 2 + 40 + cap, size, {anchor: 'start', seed: 2});
  const lx1 = x0 + 68 + Math.min(w - 136, 240), rl = rule(st.root, x0 + 68, y - h / 2 + 40 + cap + 26, lx1, y - h / 2 + 40 + cap + 26, {width: 4, color: grad(st, 'lt', [C.accent, C.violet], {x1: x0 + 68, x2: lx1, user: true})});
  const role = props.role ? label(st.root, x0 + 68, y + h / 2 - 32, up(props.role), {size: 22, track: .3, color: C.white, opacity: 0}) : null;
  const life = props.life ?? meta.duration, out = Math.max(.9, life - .55);
  return {seek(t) {
    const a = settle(span(t, 0, .6)), b = snap(span(t, out + .1, .5)), dx = -(1 - Math.min(1.04, a)) * (w + x0) - b * (w + x0), op = glide(span(t, 0, .2)) * (1 - glide(b));
    gl.set({x: x0 + dx, opacity: op}); dot.attr('cx', x0 + 40 + dx).attr('opacity', op);
    nm.root.attr('transform', `translate(${dx.toFixed(1)} 0)`); rl.node.attr('transform', `translate(${dx.toFixed(1)} 0)`); role?.attr('transform', `translate(${dx.toFixed(1)} 0)`);
    nm.seek(t, {at: .25, step: .035, hold: .07, out, outStep: .02});
    rl.draw(snap(span(t, .55, .5)) * (t < out ? 1 : 0));
    role?.attr('opacity', .8 * glide(span(t, .75, .4)) * (t < out ? 1 : 0));
  }};
}

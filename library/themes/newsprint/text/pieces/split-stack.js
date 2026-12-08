import {C, F, M, stage, g, text, line, rule, fit, capH, span, ease, POP} from '../../kit.js';
import {page, sc, outOf, box, spring, pill} from './_local.js';

// A flipped switch: the top word sits on a white app card, a big toggle flips on (red) with the caption beside it, and
// the bottom word, red italic, springs in on a dark card while the old one dims. Props: top, bottom, caption, note, labels (4), field.
export const meta = {duration: 4.5, live: true};
export const defaults = {top: 'Think', bottom: 'bigger', caption: 'Flip the\nswitch', note: 'The first draft can be bad', labels: ['mindset', '1 tap', '', ''], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .72 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), lift = st.url('lift');
  const a = sc(props.top).replace(/\*/g, ''), b = `*${sc(props.bottom, false).replace(/\*/g, '')}*`, gap = 250 * u, nh = props.note ? 130 * u : 0;
  const ch = Math.min(430 * u, (pg.h - 90 * u - gap - nh) / 2), size = Math.min(fit([a, b], w - 110, 300), ch * .6), cap = capH(size), top = pg.mid - (2 * ch + gap + nh) / 2;
  const A = g(st); box(A, M, top, w, ch, {r: 44, shadow: lift});
  const la = line(st, A, a, W / 2, top + ch / 2 + cap / 2, size, {anchor: 'middle', color: C.ink});
  const veilA = box(A, M, top, w, ch, {fill: C.stone, r: 44, opacity: 0});
  const aIn = spring(A, {cx: W / 2, cy: top + ch / 2, at: 0, dy: -180, rot: -8, tilt: -2, bob: 4});
  const sw = 250 * u, sh = 132 * u, sy = top + ch + gap / 2, sx = M + 20, tg = g(st);
  const track = box(tg, sx, sy - sh / 2, sw, sh, {fill: C.rule, r: sh / 2, shadow: lift});
  const ring = tg.append('circle').attr('cy', sy).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 6);
  const knob = tg.append('circle').attr('cy', sy).attr('r', sh / 2 - 12).attr('fill', C.card).attr('filter', lift);
  const tgIn = spring(tg, {cx: sx + sw / 2, cy: sy, at: .35, dx: -220, dy: 0, rot: -14, bob: 0});
  let cpIn = null;
  if (props.caption) {
    const cl = String(props.caption).split('\n'), o = {font: F.grot, weight: 800}, avail = w - sw - 90, fz = Math.min(58 * u, fit(cl, avail, 70, o)), cg = g(st), x = sx + sw + 56;
    cl.forEach((s, i) => text(cg, x, sy - (cl.length - 1) * fz * .6 + i * fz * 1.2 + fz * .35, s, {...o, size: fz, color: st.fg}));
    cpIn = spring(cg, {cx: x + avail / 2, cy: sy, at: .55, dx: 200, dy: 0, rot: 8, bob: 3, phase: 1});
  }
  const yb = top + ch + gap, B = g(st); box(B, M, yb, w, ch, {fill: C.night, r: 44, shadow: lift});
  const lb = line(st, B, b, W / 2, yb + ch / 2 + cap / 2 - 10, size, {anchor: 'middle', accent: C.crimson});
  const mk = rule(B, W / 2 - lb.w / 2, yb + ch / 2 + cap / 2 + size * .27, W / 2 + lb.w / 2, yb + ch / 2 + cap / 2 + size * .2, {width: 9, color: C.crimson});
  const bIn = spring(B, {cx: W / 2, cy: yb + ch / 2, at: .9, dy: 260, rot: 10, tilt: 1.8, bob: 4, phase: 2});
  let ntIn = null;
  if (props.note) { const ng = g(st), ny = yb + ch + nh / 2 + 24; pill(ng, W / 2, ny, props.note, {size: 30, h: 76, fill: C.card, color: C.ink, dot: C.crimson, shadow: lift, maxW: w, caps: false}); ntIn = spring(ng, {cx: W / 2, cy: ny, at: 1.5, bob: 4, phase: 3}); }
  return {seek(t) {
    pg.seek(t, 0, out); aIn(t, out); tgIn(t, out); cpIn?.(t, out); bIn(t, out == null ? null : out + .05); ntIn?.(t, out);
    la.set(span(t, .06, .45), 0); lb.set(span(t, 1.02, .45), 0); mk.draw(ease(span(t, 1.45, .4)));
    const on = POP(span(t, .85, .4)), hot = t > .9, kx = sx + sh / 2 + (sw - sh) * on;
    knob.attr('cx', kx); track.attr('fill', hot ? C.crimson : C.rule); veilA.attr('opacity', (.55 * ease(span(t, 1, .4))).toFixed(3));
    const k = hot ? ((t - .9) % 1.1) / 1.1 : 0; ring.attr('cx', kx).attr('r', sh / 2 - 12 + k * 70).attr('opacity', hot ? ((1 - k) * .55).toFixed(3) : 0);
  }};
}

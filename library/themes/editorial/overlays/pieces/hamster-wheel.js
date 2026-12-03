import {C, span, mix, POP, RISE, MAIN, ease, twoToneInk} from '../../kit.js';
import {band, pill, coin, stroke, setLine, sp} from './_story2.js';

// "It is another type of hamster wheel to take that sponsorship money": a big wheel turns (bell-curve ease, so it
// winds up and winds down) with a little stick runner running in place at the bottom. A sponsorship coin hangs
// from a stick just ahead of the runner and never gets any closer. A merlot "SPONSOR DEAL" tag sits under the wheel.
// Props: label, begin (s, delay), spin (turns of the wheel), spinFor (s the wheel keeps turning), x, y (centre), scale.
export const meta = {duration: 3.2, live: true};
export const defaults = {label: 'SPONSOR DEAL', begin: .15, spin: 2, spinFor: 2.5, x: 540, y: 410, scale: 1};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, life = props.life ?? null, {root, place} = band(el, p, life);
  const R = 168, cx = -180, cy = 0, floor = cy + R - 14, rs = 1.25, rx = cx - 26;
  const ink = twoToneInk();

  // wheel
  const wheel = root.append('g');
  wheel.append('circle').attr('r', R).attr('fill', C.ink).attr('fill-opacity', .3);
  const spokes = wheel.append('g');
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; spokes.append('line').attr('x1', 0).attr('y1', 0).attr('x2', Math.cos(a) * (R - 6)).attr('y2', Math.sin(a) * (R - 6)).attr('stroke', ink).attr('stroke-width', 4).attr('stroke-opacity', .4).attr('stroke-linecap', 'round'); }
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; spokes.append('circle').attr('cx', Math.cos(a) * (R - 22)).attr('cy', Math.sin(a) * (R - 22)).attr('r', 4.5).attr('fill', ink).attr('opacity', .45); }
  wheel.append('circle').attr('r', R).attr('fill', 'none').attr('stroke', ink).attr('stroke-width', 11);
  wheel.append('circle').attr('r', 15).attr('fill', ink);
  wheel.append('circle').attr('r', 6).attr('fill', C.ink);
  // two feet under the wheel
  const feet = root.append('g');

  // runner (stick figure, running to the right)
  const runner = root.append('g');
  const legs = [stroke(runner, 11), stroke(runner, 11), stroke(runner, 11), stroke(runner, 11)], arms = [stroke(runner, 9), stroke(runner, 9), stroke(runner, 9), stroke(runner, 9)];
  stroke(runner, 12).attr('x1', 0).attr('y1', -62).attr('x2', 9).attr('y2', -108);
  runner.append('circle').attr('cx', 16).attr('cy', -128).attr('r', 17).attr('fill', ink);
  const hip = [0, -62], sh = [9, -102], L = 36;
  function limb(a, b, ax, ay, ang, bend, l) { const kx = ax + l * Math.sin(ang), ky = ay + l * Math.cos(ang), fa = ang - bend; setLine(a, ax, ay, kx, ky); setLine(b, kx, ky, kx + l * Math.sin(fa), ky + l * Math.cos(fa)); }

  // carrot: a stick from the runner's hand to a hanging sponsorship coin that never arrives
  const stick = stroke(root, 7), thread = root.append('line').attr('stroke', ink).attr('stroke-width', 4);
  const hang = root.append('g'); coin(hang.append('g').attr('transform', 'translate(0 46)'), 34);
  // tag
  const tagG = pill(root, String(p.label), {size: 38}).g;

  return {seek(t) {
    place(t);
    const b = p.begin;
    wheel.attr('transform', `translate(${cx} ${cy}) scale(${Math.max(0, POP(sp(t, b, 8))).toFixed(3)})`);
    feet.attr('opacity', ease(sp(t, b, 5)).toFixed(3));
    const q = span(t, b + .35, p.spinFor), ang = p.spin * 360 * MAIN(q), bell = Math.sin(Math.PI * q), amp = .15 + .85 * Math.sqrt(Math.max(0, bell));
    spokes.attr('transform', `rotate(${ang.toFixed(2)})`);
    // runner
    const rp = Math.max(0, POP(sp(t, b + .12, 8))), ph = ang / 180 * Math.PI, sw = .78 * amp;
    limb(legs[0], legs[1], hip[0], hip[1], sw * Math.sin(ph), .25 + .85 * amp * Math.max(0, Math.sin(ph + 1.2)), L);
    limb(legs[2], legs[3], hip[0], hip[1], -sw * Math.sin(ph), .25 + .85 * amp * Math.max(0, -Math.sin(ph + 1.2)), L);
    limb(arms[0], arms[1], sh[0], sh[1], -.6 * sw * Math.sin(ph) + .5, 1.1, 24);
    limb(arms[2], arms[3], sh[0], sh[1], .6 * sw * Math.sin(ph) + 1.5, 1.4, 24);
    runner.attr('transform', `translate(${rx} ${(floor - Math.abs(Math.sin(ph * 2)) * 4 * amp).toFixed(1)}) scale(${(rs * rp).toFixed(3)})`);
    // carrot + coin (appears after the runner, hangs a fixed distance ahead, bobs)
    const ca = RISE(sp(t, b + .55, 9)), cp = Math.max(0, POP(sp(t, b + .6, 8)));
    const hx = rx + 28 * rs + 10, hy = floor - 100 * rs, ex = 150, ey = -95, sway = 5 * Math.sin(t * 5.2) * ca;
    setLine(stick, hx, hy, mix(hx, ex, ca), mix(hy, ey, ca)).attr('opacity', ca > .01 ? 1 : 0);
    hang.attr('transform', `translate(${ex} ${ey}) rotate(${sway.toFixed(2)}) scale(${cp.toFixed(3)})`).attr('opacity', cp > .01 ? 1 : 0);
    setLine(thread, ex, ey, ex, ey + 14).attr('opacity', cp > .01 ? 1 : 0);
    // tag
    const tq = RISE(sp(t, b + .75, 10));
    tagG.attr('transform', `translate(${190} ${(70 + (1 - tq) * 30).toFixed(1)})`).attr('opacity', tq.toFixed(3));
  }};
}

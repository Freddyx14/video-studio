import {C, F, stage, text, label, span, clamp, ease, RISE, POP, MAIN, measure} from '../../kit.js';
import {glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// The ask ("hit follow and comment wizard") for th4-merlot-dense. The clip already carries its own burned-in ask in the top slot, so this
// piece stays OFF it and off the speaker's face: two slim merlot pills (the words read horizontally) in the side margins beside the speaker (x < 200 and x > 890, y 760-1140, above the
// app buttons column), one with a FOLLOW plus button that flips to a check, one with a WIZARD speech bubble; each pulses its ring.
// Times: seconds from the overlay start.
export const meta = {duration: 4.3, live: true};
export const defaults = {dur: 4.3, t: {follow: 1.75, wizard: 2.75, flip: 2.2}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, T = {...defaults.t, ...(props.t ?? {})};
  const mk = (cx, cy, glyph, word, rot) => { const g = st.root.append('g'), card = glass(st, g, 150, 360, {r: 75, fill: C.ink, light: C.wine}); const ic = card.g.append('g'); xf(ic, 0, -110);
    ic.append('circle').attr('r', 46).attr('fill', C.accent); const gl = pathD(ic, glyph, {stroke: C.deep, sw: 9}); const w = card.g.append('g'); xf(w, 0, 40, 1, 0); text(w, 0, 10, word, {font: F.grot, weight: 900, size: 28, anchor: 'middle', color: C.cream, track: .02});
    const r = ring(st.root, C.accent, 5), b = burst(st.root, 10, C.glow, 5); return {g, card, ic, gl, r, b, cx, cy}; };
  const L = mk(112, 950, 'M-18 0H18M0 -18V18', 'FOLLOW', -90), R = mk(968, 950, 'M-22 -14H22V10H4L-8 22V10H-22Z', 'WIZARD', 90);
  const tick = pathD(L.ic, 'M-18 2 L-5 16 L20 -14', {stroke: C.deep, sw: 9}); const sp = [0, 1].map(i => twinkle(st.root, i ? C.rose : C.glow));
  return {seek(t) {
    const rout = ease(span(t, p.dur - .3, .3));
    [[L, T.follow, -1], [R, T.wizard, 1]].forEach(([m, at, dir]) => { const k = RISE(span(t, at - .2, .5)), pop = POP(span(t, at, .4), 2); m.g.attr('opacity', (clamp(k * 1.6) * (1 - rout)).toFixed(3));
      xf(m.g, m.cx + dir * ((1 - k) * 140 + rout * 140), m.cy + Math.sin(t * 2 + dir) * 7, .85 + .15 * k + .06 * Math.sin(clamp(span(t, at, .4)) * Math.PI));
      m.r.set(((t - at) % 1.1) / 1.1 * (t > at ? 1 : 0), m.cx, m.cy, 90, 200); m.b.set(span(t, at + .02, .5), m.cx, m.cy - 110, 50, 130); });
    const f = span(t, T.flip, .3); L.gl.attr('opacity', 1 - f).attr('transform', `rotate(${f * 90})`); draw(tick, span(t, T.flip + .15, .3), 60).attr('opacity', f > 0 ? 1 : 0);
    sp.forEach((s, i) => s.set(((t * .8 + i * .5) % 1), 112 + i * 856, 760 + i * 20, 1, i * 30));
  }};
}

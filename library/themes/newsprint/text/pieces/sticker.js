import {C, F, stage, g, text, fit, measure, up, span, ease, easeIn, POP, leave} from '../../kit.js';
import {sc} from './_local.js';

// A die-cut burst sticker slapped on the footage: a scalloped edge (solid: true = all red) with a white cut line, the
// `ring` text turning around it, one heavy word with a red italic feel at the centre; it slams down from big, wobbles
// and keeps pulsing. Props: text, ring, x, y (centre), r, tilt, solid.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'New', ring: 'Fresh this week', x: 836, y: 424, r: 150, tilt: -6, solid: true};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), r = Math.max(110, props.r ?? 150), solid = !!props.solid, bg = solid ? C.crimson : C.card, fg = solid ? C.card : C.ink, k = r / 150;
  const x = Math.min(1010 - r, Math.max(70 + r, props.x ?? 836)), y = Math.max(250 + r, props.y ?? 424), seal = g(st), turn = seal.append('g');
  const burst = (R, depth, n = 22) => 'M' + Array.from({length: n * 2}, (_, i) => { const a = i / (n * 2) * Math.PI * 2, q = i % 2 ? R - depth : R; return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('L') + 'Z';
  turn.append('path').attr('d', burst(r, 17 * k)).attr('fill', bg).attr('stroke', C.card).attr('stroke-width', 11).attr('stroke-linejoin', 'round').attr('filter', st.url('lift'));
  const fs = Math.max(24, 25 * k), R = r - 22 * k - fs * .86, circ = 2 * Math.PI * R, unit = `${up(props.ring ?? '')} • `, o = {font: F.mono, weight: 700};
  const reps = Math.max(1, Math.round(circ / (measure(unit, fs, o) + unit.length * fs * .1))), str = unit.repeat(reps), pid = st.uid('ring');
  st.defs.append('path').attr('id', pid).attr('d', `M0 ${-R}A${R} ${R} 0 1 1 0 ${R}A${R} ${R} 0 1 1 0 ${-R}`);
  if (props.ring) turn.append('text').attr('fill', fg).style('font', `700 ${fs}px ${F.mono}`).attr('textLength', circ - 6).attr('lengthAdjust', 'spacing').attr('xml:space', 'preserve').append('textPath').attr('href', `#${pid}`).attr('textLength', circ - 6).text(str);
  const disc = Math.max(56, R - 16 * k); seal.append('circle').attr('r', disc).attr('fill', solid ? C.card : C.night);
  const word = sc(props.text).replace(/\*/g, ''), io = {font: F.italic}, ws = fit(word || ' ', disc * 1.62, disc * 1.05, io);
  const wn = seal.append('g'); text(wn, 0, ws * .28, word, {...io, size: ws, color: solid ? C.crimson : C.card, anchor: 'middle'});
  const ripple = g(st).append('circle').attr('cx', x).attr('cy', y).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 7);
  const life = props.life ?? meta.duration, tilt = props.tilt ?? -6;
  return {seek(t) {
    const q = span(t, 0, .36), e = ease(q), b = easeIn(leave(t, life, .28)), settled = span(t, .36, .45), jolt = (1 - POP(settled)) * (t > .36 ? 1 : 0), s = 1 + (1 - e) * 1.2 - jolt * .12 + .025 * Math.sin(t * 5) * settled;
    seal.attr('transform', `translate(${(x - b * 1300).toFixed(1)} ${y}) rotate(${(tilt + (1 - e) * 24 + Math.sin(t * 2.4) * 2.5 * settled - b * 30).toFixed(2)}) scale(${s.toFixed(4)})`).attr('opacity', (Math.min(1, q * 4) * (1 - b * b)).toFixed(3));
    turn.attr('transform', `rotate(${(t * 14).toFixed(2)})`);
    wn.attr('transform', `scale(${(.4 + .6 * POP(span(t, .2, .5))).toFixed(3)})`);
    const w = span(t, .34, .45); ripple.attr('r', r + w * 80).attr('opacity', w > 0 && w < 1 ? ((1 - w) * .7).toFixed(3) : 0);
  }};
}

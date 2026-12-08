import {C, F, stage, g, text, fit, measure, up, span, glide, leave} from '../../kit.js';
import {sc, ticks, arc, crt, fade, blink} from './_local.js';

// A radar badge: a dark disc (solid: true = lime) opens from a line, a ring of tick marks, the `ring` text set in mono
// capitals around it and turning, a radar sweep, crosshair stubs that lock inward and one word in mono at the centre
// that blinks once it is caught. Props: text, ring, x, y (centre), r, tilt, solid.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'New', ring: 'fresh this week', x: 830, y: 440, r: 150, tilt: 0, solid: false};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), r = Math.max(110, props.r ?? 150), solid = !!props.solid, bg = solid ? C.crimson : C.night, fg = solid ? C.night : C.ink, acc = solid ? C.night : C.crimson;
  const x = Math.min(975 - r, Math.max(80 + r, props.x ?? 830)), y = Math.max(255 + r, props.y ?? 440), shell = g(st), seal = shell.append('g'), k = r / 150;
  seal.append('circle').attr('r', r).attr('fill', bg).attr('fill-opacity', .96).attr('stroke', C.crimson).attr('stroke-width', 3);
  const tk = ticks(seal, 0, 0, r + 8, r + 20, 48, {width: 4});
  const sweep = seal.append('g'), inner = r - 50 * k;
  for (let i = 0; i < 10; i++) sweep.append('path').attr('d', `M0 0L${arc(0, 0, inner, -(i + 1) * 7, -i * 7).slice(1)}Z`).attr('fill', acc).attr('opacity', .24 * (1 - i / 10));
  sweep.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', -inner).attr('stroke', acc).attr('stroke-width', 3);
  seal.append('circle').attr('r', inner).attr('fill', 'none').attr('stroke', fg).attr('stroke-width', 2).attr('stroke-opacity', .35);
  const o = {font: F.mono, weight: 500}, fs = Math.max(24, 24 * k), R = r - 25 * k - fs * .34, circ = 2 * Math.PI * R, unit = `${up(props.ring ?? '')} // `, uw = measure(unit, fs, o);
  const reps = Math.max(1, Math.floor(circ / (uw + unit.length * 2))), str = unit.repeat(reps), sp = (circ - uw * reps) / str.length, pid = st.uid('ring'), turn = seal.append('g');
  st.defs.append('path').attr('id', pid).attr('d', `M0 ${-R}A${R} ${R} 0 1 1 0 ${R}A${R} ${R} 0 1 1 0 ${-R}`);
  if (props.ring) turn.append('text').attr('fill', fg).style('font', `500 ${fs}px ${F.mono}`).style('letter-spacing', `${sp.toFixed(2)}px`).attr('xml:space', 'preserve').append('textPath').attr('href', `#${pid}`).text(str);
  const cross = seal.append('path').attr('stroke', C.crimson).attr('stroke-width', 5).attr('fill', 'none');
  const word = up(sc(props.text).replace(/\*/g, '')), wo = {font: F.mono, weight: 700}, ws = fit(word, inner * 2 - 34 * k, r * .42, wo), ww = measure(word, ws, wo) + 18;
  seal.append('rect').attr('x', -ww / 2).attr('y', -ws * .56).attr('width', ww).attr('height', ws * 1.12).attr('fill', bg).attr('fill-opacity', .85);
  const wt = text(seal, 0, ws * .36, word, {...wo, size: ws, color: acc, anchor: 'middle'});
  const life = props.life ?? meta.duration, tilt = props.tilt ?? 0;
  return {seek(t) {
    const a = glide(span(t, 0, .4)), q = leave(t, life, .28);
    seal.attr('transform', `translate(${x} ${y}) rotate(${tilt}) scale(${(.2 + .8 * glide(span(t, 0, .22))).toFixed(4)} ${Math.max(.02, a).toFixed(4)})`);
    crt(shell, x, y, q); if (q <= 0) shell.attr('opacity', fade(t, 0));
    tk.set(glide(span(t, .15, .8))); sweep.attr('transform', `rotate(${((t * 170) % 360).toFixed(1)})`); turn.attr('transform', `rotate(${(t * 14).toFixed(2)})`);
    const lock = glide(span(t, .3, .4)), far = r + 34 + (1 - lock) * 50, near = r - 6; cross.attr('d', `M0 ${-far}V${-near}M0 ${near}V${far}M${-far} 0H${-near}M${near} 0H${far}`).attr('opacity', fade(t, .3));
    wt.attr('opacity', fade(t, .55) * (t > 1.2 && t < 1.7 ? .25 + .75 * blink(t, 4) : 1));
  }};
}

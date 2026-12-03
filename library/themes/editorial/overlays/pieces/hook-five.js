import {C, F, span, clamp, glide, ease, POP, FALL} from '../../kit.js';
import {lerp} from './_scene.js';

// The hook, drawn for "Five visual power words": five rounded keycap tiles pop in on the words, each carrying a tiny glyph of the idea it
// stands for (a manga page, a timeline, an exploded stack, a mind map, a cheat sheet). A gold sweep runs under them on "learn absolutely
// anything" and the tiles lift; at the end they shrink together toward the middle, where the next piece starts. Top slot above the speaker's head.
// Times are seconds from the overlay start (props.life = when it leaves).
export const meta = {duration: 3.2, live: true};
export const defaults = {tiles: [.06, .19, .55, .87, 1.1], sweepAt: 1.65, sweepLen: 1.0, liftAt: 2.25, life: 3.2, y: 330};

import {stage} from '../../kit.js';

function glyph(g, k) {
  const s = (sel, a) => Object.entries(a).forEach(([n, v]) => sel.attr(n, v)); const line = {fill: 'none', stroke: C.cream, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'};
  if (k === 0) { s(g.append('rect'), {x: -42, y: -42, width: 84, height: 38, rx: 9, ...line}); s(g.append('rect'), {x: -42, y: 2, width: 38, height: 40, rx: 9, ...line}); s(g.append('rect'), {x: 6, y: 2, width: 36, height: 40, rx: 9, ...line}); g.append('circle').attr('cx', 0).attr('cy', -23).attr('r', 9).attr('fill', C.accent); }
  if (k === 1) { s(g.append('path'), {d: 'M-22 -42 L-22 42', ...line, 'stroke-opacity': .6}); [-30, 0, 30].forEach((y, i) => { g.append('circle').attr('cx', -22).attr('cy', y).attr('r', 9).attr('fill', i === 1 ? C.accent : C.cream); s(g.append('rect'), {x: -2, y: y - 7, width: 42 - i * 8, height: 14, rx: 7, fill: C.cream, 'fill-opacity': .75}); }); }
  if (k === 2) [30, 0, -30].forEach((y, i) => { const d = g.append('rect').attr('x', -34).attr('y', -34).attr('width', 68).attr('height', 68).attr('rx', 14).attr('transform', `translate(0 ${y}) scale(1 .5) rotate(45) scale(.8)`); d.attr('fill', i === 1 ? C.accent : C.cream).attr('fill-opacity', i === 1 ? 1 : .8 - i * .1); });
  if (k === 3) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI * 2, x = Math.cos(a) * 36, y = Math.sin(a) * 36; s(g.append('path'), {d: `M0 0 L${x} ${y}`, ...line, 'stroke-opacity': .6, 'stroke-width': 4}); g.append('circle').attr('cx', x).attr('cy', y).attr('r', 10).attr('fill', C.cream); } g.append('circle').attr('r', 15).attr('fill', C.accent); }
  if (k === 4) { s(g.append('rect'), {x: -33, y: -44, width: 66, height: 88, rx: 12, ...line}); g.append('rect').attr('x', -21).attr('y', -32).attr('width', 42).attr('height', 22).attr('rx', 7).attr('fill', C.accent); [4, 18, 32].forEach((y, i) => g.append('rect').attr('x', -21).attr('y', y - 3).attr('width', 42 - i * 10).attr('height', 8).attr('rx', 4).attr('fill', C.cream).attr('fill-opacity', .75)); }
}

function build(el, T) {
  const st = stage(el, {mode: 'overlay'}), N = 5, S = 150, gap = 22, x0 = 540 - (N * S + (N - 1) * gap) / 2 + S / 2, Y = T.y;
  const tiles = Array.from({length: N}, (_, k) => {
    const g = st.root.append('g'), body = g.append('g');
    body.append('rect').attr('x', -S / 2).attr('y', -S / 2).attr('width', S).attr('height', S).attr('rx', 42).attr('fill', C.ink).attr('filter', st.url('lift'));
    body.append('rect').attr('x', -S / 2 + .75).attr('y', -S / 2 + .75).attr('width', S - 1.5).attr('height', S - 1.5).attr('rx', 41).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .28).attr('stroke-width', 1.5);
    const gl = body.append('g'); glyph(gl, k);
    const lit = body.append('rect').attr('x', -S / 2).attr('y', -S / 2).attr('width', S).attr('height', S).attr('rx', 42).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 5);
    return {g, body, lit, x: x0 + k * (S + gap)};
  });
  const sweep = st.root.append('rect').attr('y', Y + S / 2 + 34).attr('height', 9).attr('rx', 4.5).attr('fill', C.accent).attr('filter', st.url('halo'));
  const sx0 = tiles[0].x - S / 2, sw = tiles[N - 1].x + S / 2 - sx0;
  return {seek(t) {
    const life = T.life, out = ease(span(t, life - .32, .32)), lift = glide(span(t, T.liftAt, .5));
    tiles.forEach((tl, k) => {
      const q = POP(span(t, T.tiles[k], .42)), sweepHere = clamp((t - T.sweepAt) / T.sweepLen * (N + .4) - k), pulse = Math.sin(Math.PI * clamp(sweepHere));
      const sc = Math.max(0, q) * (1 + .09 * pulse) * lerp(1, .2, out), x = lerp(tl.x, 540, out), y = lerp(Y, Y + 30, out) - 10 * lift * (k % 2 ? 0 : 1);
      tl.g.attr('opacity', t < T.tiles[k] ? 0 : 1 - out).attr('transform', `translate(${x} ${y}) scale(${sc.toFixed(3)})`);
      tl.lit.attr('stroke-opacity', pulse);
    });
    const sq = glide(span(t, T.sweepAt, T.sweepLen));
    sweep.attr('x', sx0).attr('width', sw * sq).attr('opacity', (t < T.sweepAt ? 0 : 1) * (1 - out));
  }};
}

export function mount(el, props = defaults) { return build(el, {...defaults, ...props}); }

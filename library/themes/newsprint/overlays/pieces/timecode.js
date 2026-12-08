import {C, stage, pad, span, leave, clamp, POP} from '../../kit.js';
import {pop, wob, mono, monoW, grot, box, blink, strip} from './_np.js';

// A running clock made of flip tiles: a red recording pill with a blinking dot, then mm:ss:ff where the tiles flap
// as their digits turn. Reads the clip's own time. Props: label, fps, x, y (top), align (left|right), field (ink|paper), from.
export const meta = {duration: 5, live: true};
export const defaults = {label: 'rec', fps: 30, x: 72, y: 270, align: 'left', field: 'ink', from: 0};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), dark = props.field !== 'paper', fg = dark ? C.paper : C.ink, bg = dark ? C.night : C.card, fps = props.fps ?? 30;
  const lb = strip(props.label ?? '').toLowerCase(), lw = monoW(lb, 28, 700) + 76, cw = 48, colon = 22, w = lw + 14 + cw * 6 + colon * 2 + 5 * 4, h = 82;
  const x = props.align === 'right' ? (props.x ?? 1008) - w : props.x ?? 72, y = props.y ?? 270, grp = st.root.append('g');
  const rp = grp.append('g'); box(st, rp, x, y + 11, lw, 60, {fill: C.crimson, r: 30}); const dot = rp.append('circle').attr('cx', x + 28).attr('cy', y + 41).attr('r', 9).attr('fill', C.card); mono(rp, x + 50, y + 51, lb, {size: 28, weight: 700, color: C.card});
  let cx = x + lw + 14; const tiles = [];
  for (let i = 0; i < 6; i++) {
    if (i === 2 || i === 4) { mono(grp, cx + colon / 2 - 2, y + 52, ':', {size: 34, weight: 700, color: C.crimson, anchor: 'middle'}); cx += colon; }
    const g = grp.append('g'); box(st, g, cx, y, cw, h, {fill: bg, r: 10});
    const d = grot(g, cx + cw / 2, y + 58, '0', {size: 50, weight: 900, color: fg, anchor: 'middle'});
    g.append('line').attr('x1', cx).attr('x2', cx + cw).attr('y1', y + h / 2).attr('y2', y + h / 2).attr('stroke', bg).attr('stroke-width', 3);
    tiles.push({g, d, cx: cx + cw / 2}); cx += cw + 4;
  }
  const life = props.life ?? meta.duration, digits = f => `${pad(Math.floor(f / fps / 60))}${pad(Math.floor(f / fps) % 60)}${pad(f % fps)}`;
  return {seek(t) {
    const T = Math.max(0, t + (props.at ?? 0) + (props.from ?? 0)), f = Math.floor(T * fps + 1e-6), now = digits(f);
    pop(grp, x + w / 2, y + h / 2, 1, {out: leave(t, life, .25), side: props.align === 'right' ? 1 : -1});
    pop(rp, x + lw / 2, y + 41, span(t, 0, .4), {from: .2, rot: -20, tilt: -3 + wob(t, 0, 1)}); dot.attr('opacity', blink(T, 1));
    tiles.forEach((k, i) => { k.d.text(now[i] ?? '0');
      const u = T % 1, flip = i === 3 && t > .6 && u < .2 ? .25 + .75 * POP(u / .2) : 1, a = POP(span(t, .08 + i * .045, .4));
      k.g.attr('transform', `translate(${k.cx} ${y + h / 2 - (1 - a) * 60}) scale(1 ${Math.max(0, flip * a).toFixed(3)}) translate(${-k.cx} ${-(y + h / 2)})`).attr('opacity', clamp(a * 3)); });
  }};
}

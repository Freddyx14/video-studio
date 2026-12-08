import {C, F, stage, g, text, picture, brackets, fit, measure, up, fieldOf, pad, span, glide, leave} from '../../kit.js';
import {sc, typer, blink, fade} from './_local.js';

// A wireframe monitor around a region of the footage (fill: 0 = see-through, 1 = a wireframe feed): a header bar with a
// blinking record square, the label and a feed number; a ruled window with corner brackets and a scan line sweeping it;
// a footer with the caption and a running timecode. `box` is {x, y, w, h} as shares of the frame and is the OUTSIDE of
// the monitor. Props: box, label, caption, figure, fill, field.
export const meta = {duration: 4, live: true};
export const defaults = {box: {x: .45, y: .14, w: .485, h: .2}, label: 'screen rec', caption: 'live demo', figure: 'cam 1', fill: 0, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), f = fieldOf(props.field ?? 'paper'), bgc = f.name === 'paper' ? C.card : f.bg, acc = f.name === 'wine' ? C.paper : f.accent, b = props.box ?? defaults.box, x = b.x * 1080, y = b.y * 1920, w = b.w * 1080, h = b.h * 1920;
  const mt = props.label || props.figure ? 56 : 14, mb = props.caption ? 58 : 14, ms = 12, wx = x + ms, wy = y + mt, ww = w - 2 * ms, wh = h - mt - mb, body = g(st);
  body.append('path').attr('fill-rule', 'evenodd').attr('d', `M${x} ${y}h${w}v${h}h${-w}zM${wx} ${wy}v${wh}h${ww}v${-wh}z`).attr('fill', bgc).attr('fill-opacity', .96);
  if (props.fill) picture(st, body, {x: wx, y: wy, w: ww, h: wh, border: false}).set({opacity: props.fill});
  body.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('fill', 'none').attr('stroke', C.rule).attr('stroke-width', 2);
  body.append('rect').attr('x', wx).attr('y', wy).attr('width', ww).attr('height', wh).attr('fill', 'none').attr('stroke', acc).attr('stroke-width', 2);
  let d = ''; for (let i = 1; i < 16; i++) d += `M${wx + ww * i / 16} ${wy}v${i % 4 ? 8 : 16}M${wx + ww * i / 16} ${wy + wh}v${i % 4 ? -8 : -16}`;
  for (let i = 1; i < 8; i++) d += `M${wx} ${wy + wh * i / 8}h${i % 4 ? 8 : 16}M${wx + ww} ${wy + wh * i / 8}h${i % 4 ? -8 : -16}`;
  body.append('path').attr('d', d).attr('stroke', acc).attr('stroke-width', 2).attr('fill', 'none');
  const scan = body.append('rect').attr('x', wx).attr('width', ww).attr('height', 3).attr('fill', C.crimson), ret = brackets(body, x, y, w, h, {len: 36, width: 6, gap: 9});
  const led = props.label ? body.append('rect').attr('x', wx + 6).attr('y', y + 19).attr('width', 18).attr('height', 18).attr('fill', acc) : null;
  const o = {font: F.mono, weight: 700, track: .04}, fn = props.figure ? up(props.figure) : '', fw = measure(fn, 26, o);
  const ls = props.label ? Math.max(24, Math.min(28, fit(up(props.label), ww - fw - 66, 28, o))) : 0, lab = props.label ? typer(body, wx + 36, y + 38, up(props.label), {...o, size: ls, color: f.fg}) : null;
  const fig = fn ? text(body, wx + ww - 6, y + 37, fn, {...o, size: 26, color: acc, anchor: 'end'}) : null;
  const co = {font: F.mono, weight: 500, track: 0}, cs = props.caption ? Math.max(24, Math.min(30, fit(`> ${sc(props.caption)}`, ww - 160, 30, co))) : 0;
  const cap = props.caption ? typer(body, wx + 6, y + h - 19, `> ${sc(props.caption)}`, {...co, size: cs, color: f.fg}) : null;
  const tc = props.caption ? text(body, wx + ww - 6, y + h - 19, '', {font: F.mono, size: 26, color: f.sub, anchor: 'end'}) : null, life = props.life ?? meta.duration;
  return {seek(t) {
    const q = leave(t, life, .28), a = glide(span(t, 0, .4));
    const sx = .1 + .9 * glide(span(t, 0, .22)), sy = Math.max(.012, a) * Math.max(.01, 1 - q * q * q);
    body.attr('transform', a < 1 || q > 0 ? `translate(${x + w / 2} ${y + h / 2}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-(x + w / 2)} ${-(y + h / 2)})` : null).attr('opacity', t <= 0 || q >= 1 ? 0 : t > .25 && t < .31 ? .4 : 1);
    scan.attr('y', wy + ((t * .55) % 1) * (wh - 3)).attr('opacity', .75 * span(t, .35, .2));
    const s = (1 - glide(span(t, .25, .35))) * 26; ret.set(x - s, y - s, w + 2 * s, h + 2 * s);
    led?.attr('opacity', .2 + .8 * blink(t, 1.3)); lab?.seek(t, .35, null, 34); fig?.attr('opacity', fade(t, .5)); cap?.seek(t, .7, null, 30);
    tc?.text(`${pad(t / 60)}:${pad(t % 60)}:${pad((t % 1) * 30)}`).attr('opacity', fade(t, .6));
  }};
}

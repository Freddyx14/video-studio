import {C, F, stage, g, text, fit, rule, tape, pad, span, ease, POP, leave} from '../../kit.js';
import {sc, surf, box, spring, pill} from './_local.js';

// A taped instant print around a region of the footage: a thick photo border with a window (fill: 0 = see-through,
// 1 = a stone card) slaps on, two tape strips hold it, red marker corners draw around the window, the label is a red
// tag on the top edge, the caption is handwritten italic under it with a blinking record dot and timecode.
// `box` is {x, y, w, h} as shares of the frame and is the OUTSIDE of the print. Props: box, label, caption, figure, fill, field.
export const meta = {duration: 4, live: true};
export const defaults = {box: {x: .5, y: .14, w: .435, h: .19}, label: 'Proof', caption: 'Screen recording', figure: '#1', fill: 0, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), f = surf(props.field ?? 'paper'), b = props.box ?? defaults.box, x = b.x * 1080, y = b.y * 1920, w = b.w * 1080, h = b.h * 1920;
  const mt = props.label || props.figure ? 54 : 18, mb = props.caption ? 82 : 18, ms = 18, wx = x + ms, wy = y + mt, ww = w - 2 * ms, wh = h - mt - mb, body = g(st);
  // the border: a card with its soft shadow, clipped so that neither covers the window
  const cid = st.uid('mat'); st.defs.append('clipPath').attr('id', cid).append('path').attr('clip-rule', 'evenodd').attr('d', `M${x - 120} ${y - 120}h${w + 240}v${h + 240}h${-w - 240}zM${wx} ${wy}v${wh}h${ww}v${-wh}z`);
  box(body.append('g').attr('clip-path', `url(#${cid})`), x, y, w, h, {fill: f.bg, r: 14, shadow: st.url('lift')});
  if (props.fill) body.append('rect').attr('x', wx).attr('y', wy).attr('width', ww).attr('height', wh).attr('fill', C.stone).attr('fill-opacity', props.fill);
  const c = Math.min(64, ww * .2, wh * .3), i = 14, corners = [[wx + i, wy + i, 1, 1], [wx + ww - i, wy + i, -1, 1], [wx + i, wy + wh - i, 1, -1], [wx + ww - i, wy + wh - i, -1, -1]].map(([cx, cy, sx, sy]) => body.append('path').attr('d', `M${cx} ${cy + sy * c}V${cy}H${cx + sx * c}`).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 9).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round'));
  tape(body, x + 24, y + h - 6, {w: 120, h: 36, rot: 38, color: C.blush, opacity: .9}); tape(body, x + w - 24, y + h - 6, {w: 120, h: 36, rot: -38, color: C.blush, opacity: .9});
  const cs = props.caption ? Math.max(28, fit(sc(props.caption), ww - 170, 44, {font: F.italic})) : 0; if (props.caption) text(body, wx + 4, y + h - 30, sc(props.caption), {font: F.italic, size: cs, color: f.fg});
  const tc = props.caption ? text(body, wx + ww, y + h - 31, '', {font: F.mono, weight: 700, size: 24, color: f.fg, anchor: 'end'}) : null;
  const dot = props.caption ? body.append('circle').attr('cx', wx + ww - 100).attr('cy', y + h - 39).attr('r', 9).attr('fill', C.crimson) : null;
  const tags = g(st); const lab = props.label ? g(tags) : null, fig = props.figure ? g(tags) : null;
  if (lab) pill(lab, x + 28, y + 14, props.label, {size: 28, h: 62, anchor: 'start', maxW: w * .66, shadow: st.url('lift')});
  if (fig) pill(fig, x + w - 20, y + 14, props.figure, {size: 26, h: 56, anchor: 'end', fill: C.night, maxW: w * .4});
  const bodyIn = spring(body, {cx: x + w / 2, cy: y + h / 2, at: 0, dy: 90, from: 1.25, rot: 9, tilt: 0, bob: 2});
  const labIn = lab ? spring(lab, {cx: x + 120, cy: y + 14, at: .3, dx: -90, dy: -40, from: .4, rot: -22, tilt: -3, bob: 3}) : null;
  const figIn = fig ? spring(fig, {cx: x + w - 60, cy: y + 14, at: .45, dx: 80, dy: -40, from: .4, rot: 22, tilt: 4, bob: 3, phase: 2}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const out = leave(t, life, .28) > 0 ? life - .28 : null;
    bodyIn(t, out); labIn?.(t, out); figIn?.(t, out);
    const k = POP(span(t, .35, .5)), breathe = t > 1 ? 7 * Math.max(0, Math.sin((t - 1) * 3.2)) : 0, d = (1 - k) * 34 - breathe;
    corners.forEach((n, j) => n.attr('transform', `translate(${((j % 2 ? 1 : -1) * d).toFixed(1)} ${((j > 1 ? 1 : -1) * d).toFixed(1)})`).attr('opacity', t > .35 ? 1 : 0));
    tc?.text(`00:${pad(t)}`); dot?.attr('opacity', Math.floor(t * 3) % 2 ? 1 : .2);
  }};
}

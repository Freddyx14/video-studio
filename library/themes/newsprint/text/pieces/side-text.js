import {C, F, stage, g, text, measure, fit, span, POP, leave} from '../../kit.js';
import {sc, labelW, surf, box, spring} from './_local.js';

// An index tab sticking in from the side of the frame: a tall rounded tab with a red cap and a blinking dot, the title
// reading along it in heavy grotesque, and the sub line on a second red tab (dropped when the title needs the whole
// tab). Props: text, sub, side (left|right), top, bottom, edge (distance from the frame edge, at least 70), field.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'Behind the scenes', sub: 'Part 02 / uncut', side: 'left', top: 300, bottom: 1240, edge: 70, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), right = props.side === 'right', sw = 112, pad = 34;
  const edge = Math.max(70, props.edge ?? 70), top = Math.max(250, props.top ?? 300);
  let bottom = Math.max(top + 300, props.bottom ?? 1240); if (right && 1080 - edge > 945) bottom = Math.min(bottom, 1160);
  const x = right ? 1080 - edge - sw : edge, str = sc(props.text).replace(/\*/g, ''), o = {font: F.grot, weight: 800, track: -.01}, f = surf(props.field ?? 'paper'), cap = 116, gap = 22;
  const subW = props.sub ? labelW(props.sub, 28, {weight: 700}) + 70 : 0, hasSub = !!props.sub && fit(str || ' ', Math.max(120, bottom - top - cap - subW - gap - 2 * pad), 62, o) >= 44;
  const mainH = bottom - top - (hasSub ? subW + gap : 0), size = Math.min(62, fit(str || ' ', mainH - cap - 2 * pad, 62, o)), h = Math.min(mainH, measure(str, size, o) + cap + 2 * pad + 20);
  const main = g(st); box(main, x, top, sw, h, {fill: f.bg, r: 36, shadow: st.url('lift')});
  box(main, x + 12, top + 12, sw - 24, cap - 24, {fill: C.crimson, r: 28});
  const dot = main.append('circle').attr('cx', x + sw / 2).attr('cy', top + cap / 2).attr('r', 15).attr('fill', C.card);
  const along = (parent, cx, cy) => parent.append('g').attr('transform', `translate(${cx} ${cy}) rotate(${right ? 90 : -90})`);
  text(along(main, x + sw / 2, top + cap + (h - cap) / 2), 0, size * .35, str, {...o, size, color: f.fg, anchor: 'middle'});
  const mainIn = spring(main, {cx: x + sw / 2, cy: top + h / 2, at: 0, dx: right ? 240 : -240, dy: 0, from: .85, rot: right ? 14 : -14, bob: 3});
  let sub = null, subIn = null;
  if (hasSub) {
    sub = g(st); const y = top + h + gap; box(sub, x + 10, y, sw - 20, subW, {fill: C.night, r: 30, shadow: st.url('lift')});
    text(along(sub, x + sw / 2, y + subW / 2), 0, 10, String(props.sub).toUpperCase(), {font: F.mono, weight: 700, track: .06, size: 28, color: C.card, anchor: 'middle'});
    subIn = spring(sub, {cx: x + sw / 2, cy: y + subW / 2, at: .3, dx: right ? 220 : -220, dy: 40, from: .7, rot: right ? -20 : 20, bob: 4, phase: 2});
  }
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const out = leave(t, life, .3) > 0 ? life - .3 : null;
    mainIn(t, out); subIn?.(t, out);
    dot.attr('r', 15 * POP(span(t, .35, .4)) * (Math.floor(t * 2.5) % 2 ? 1 : .72));
  }};
}

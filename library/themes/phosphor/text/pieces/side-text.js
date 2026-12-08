import {C, F, stage, line, card, fit, measure, up, span, glide, leave, hash} from '../../kit.js';
import {sc, segments, blink, typer} from './_local.js';

// A channel strip down the edge of the frame: a narrow terminal column opens from a line, a status square blinks at its
// head, the title is typed up its length (dropping the sub line when the title needs the room) and a segmented level
// meter jumps at its foot. Props: text, sub, side (left|right), top, bottom, edge (from the frame edge, at least 70), field.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'Behind the scenes', sub: 'part 02 / raw', side: 'left', top: 300, bottom: 1330, edge: 70, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), right = props.side === 'right', edge = Math.max(70, props.edge ?? 70), top = Math.max(250, props.top ?? 300), bottom = Math.max(top + 420, props.bottom ?? 1330), sw = 104;
  const x = right ? Math.min(1080 - edge - sw, bottom > 1160 ? 945 - sw : 1010 - sw) : edge, mh = Math.min(220, (bottom - top) * .22), head = 74, len = bottom - top - head - mh - 56, str = sc(props.text), so = {font: F.mono, weight: 500, track: .06};
  const sub = props.sub ? up(props.sub) : '', subW = measure(sub, 26, so), hasSub = !!sub && fit(str, Math.max(120, len - subW - 46), 62) >= 44, size = fit(str, hasSub ? len - subW - 46 : len, 62), tw = measure(str, size);
  const cd = card(st, st.root, {x, y: top, w: sw, h: bottom - top, field: props.field ?? 'paper', chrome: false}), f = cd.f;
  const led = cd.body.append('rect').attr('x', x + sw / 2 - 13).attr('y', top + 28).attr('width', 26).attr('height', 26).attr('fill', f.accent);
  // local axes: x runs along the strip (upward on the left edge, downward on the right), y across it
  const sp = cd.body.append('g').attr('transform', right ? `translate(${x + sw / 2} ${top + head + 10}) rotate(90)` : `translate(${x + sw / 2} ${bottom - mh - 44}) rotate(-90)`);
  const tx = line(st, sp, str, 0, size * .34, size, {color: f.fg, accent: f.accent});
  const sb = hasSub ? typer(sp, tw + 46, 9, sub, {size: 26, color: f.sub, track: .06}) : null;
  cd.body.append('line').attr('x1', x + 16).attr('x2', x + sw - 16).attr('y1', bottom - mh - 24).attr('y2', bottom - mh - 24).attr('stroke', C.rule).attr('stroke-width', 2);
  const meters = [0, 1].map(i => segments(cd.body, x + 22 + i * 34, bottom - mh - 6, 26, mh - 16, 12, {vertical: true, color: f.accent, off: f.name === 'ink' ? C.umber : C.rule, gap: 5}));
  const life = props.life ?? meta.duration;
  return {seek(t) {
    cd.set({a: span(t, 0, .45), b: leave(t, life, .3)}); led.attr('opacity', t < .4 ? 1 : .25 + .75 * blink(t, 1.4));
    tx.set(span(t, .25, .7), 0); sb?.seek(t, .95, null, 34);
    meters.forEach((m, i) => { const u = t * 9, k = Math.floor(u), v = hash(k, i + 2) + (hash(k + 1, i + 2) - hash(k, i + 2)) * (u - k); m.set((.2 + .75 * v) * glide(span(t, .35, .4))); });
  }};
}

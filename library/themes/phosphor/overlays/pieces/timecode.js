import {stage, pad, span} from '../../kit.js';
import {panel, mono, box, flick, blink, clean} from './_hud.js';

// A recorder readout: a REC lamp, a mm:ss:ff counter running with the clip, and under it a frame ruler that scrolls
// past a fixed lime needle. Props: label, fps, x, y (top), align (left|right), field (ink|paper), from (seconds added).
export const meta = {duration: 5, live: true};
export const defaults = {label: 'rec', fps: 30, x: 72, y: 270, align: 'left', field: 'ink', from: 0};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), w = 420, h = 132, x = props.align === 'right' ? (props.x ?? 1008) - w : props.x ?? 72, y = props.y ?? 270, fps = props.fps ?? 30;
  const p = panel(st, {x, y, w, h, field: props.field}), f = p.f;
  const dot = box(p.body, x + 22, y + 32, 22, 22, {fill: f.accent});
  mono(p.body, x + 58, y + 54, clean(props.label).toUpperCase().slice(0, 7), {size: 28, color: f.sub, weight: 700});
  const tc = mono(p.body, x + w - 22, y + 57, '', {size: 38, color: f.fg, anchor: 'end', weight: 700});
  const cid = st.uid('ruler'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x + 22).attr('y', y + 76).attr('width', w - 44).attr('height', 40);
  const strip = p.body.append('g').attr('clip-path', `url(#${cid})`).append('g');
  for (let i = 0; i < 64; i++) box(strip, x + 22 + i * 14, y + 84, 4, i % 5 ? 14 : 28, {fill: i % 5 ? f.line : f.sub});
  box(p.body, x + w / 2 - 3, y + 74, 6, 46, {fill: f.accent});
  const life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life, .25);
    const T = Math.max(0, t + (props.at ?? 0) + (props.from ?? 0)), n = Math.floor(T * fps + 1e-6);
    tc.text(`${pad(Math.floor(n / fps / 60))}:${pad(Math.floor(n / fps) % 60)}:${pad(n % fps)}`).attr('opacity', flick(t, .15));
    strip.attr('transform', `translate(${(-((T * 140) % 350)).toFixed(1)} 0)`); dot.attr('opacity', blink(T, 1));
  }};
}

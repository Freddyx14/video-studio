import {C, M, stage, line, fit, veil, span, ease, glide, leave} from '../../kit.js';
import {mono, typeOn, flick, shape, box, wave, clean, fitMono} from './_hud.js';

// A channel caption: a live oscilloscope trace sweeps across the frame, the caption types above it behind a block
// cursor, a lime channel tag carries the index and a signal source line types beneath. Lower frame by default.
// Props: caption, sub, index, y (the trace), x0, x1, color, size, ground.
export const meta = {duration: 3.5, live: true};
export const defaults = {caption: 'The *raw* take', sub: 'one recording', index: '03', y: 1330, x0: M, x1: 940, color: 'paper', size: 80, ground: true};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), y = props.y ?? 1330, x0 = props.x0 ?? M, x1 = Math.min(props.x1 ?? 940, y > 1090 ? 945 : 1008), size = fit(props.caption, x1 - x0 - 30, props.size ?? 80);
  const vg = props.ground === false ? null : veil(st, st.root, {top: 0, bottom: (1920 - y + 320) / 1920, color: 'paper', strength: .94});
  const cap = line(st, st.root, props.caption, x0, y - 54, size, {shadow: 'halo'});
  const base = box(st.root, x0, y - 1, 0, 2, {fill: C.rule});
  const sig = shape(st.root, '', {stroke: C.crimson, sw: 3}), head = box(st.root, 0, 0, 12, 12, {fill: C.crimson});
  const tag = st.root.append('g'), label = `CH ${clean(props.index)}`, tw = props.index ? label.length * 17 + 30 : 0;
  if (props.index) { box(tag, x0, y + 42, tw, 46, {fill: C.crimson}); mono(tag, x0 + tw / 2, y + 74, label, {size: 28, color: C.night, anchor: 'middle', weight: 700}); }
  const sx = x0 + (tw ? tw + 22 : 0), src = `sig: ${clean(props.sub)}`;
  const sub = props.sub ? mono(st.root, sx, y + 75, '', {size: Math.max(24, fitMono(src, x1 - sx, 28)), color: C.ink}) : null;
  const life = props.life ?? meta.duration, out = life - .3;
  return {seek(t) {
    const q = leave(t, life, .3), a = glide(span(t, 0, .6));
    vg?.attr('opacity', ease(span(t, 0, .25)) * (1 - ease(q)));
    base.attr('width', (x1 - x0) * a).attr('opacity', 1 - q);
    const from = x0 + (x1 - x0) * ease(q), to = x0 + (x1 - x0) * a;
    sig.attr('d', wave(from, Math.max(from + 1, to), y, 24, t, {seed: 4, n: 110})).attr('opacity', t <= 0 || q >= 1 ? 0 : 1);
    head.attr('x', to - 6).attr('y', y - 6).attr('opacity', t > 0 && a < 1 ? 1 : 0);
    cap.set(span(t, .12, .5), span(t, out, .24)); tag.attr('opacity', flick(t, .35) * (1 - q)); if (sub) typeOn(sub, src, span(t, .45, .45)).attr('opacity', 1 - q);
  }};
}

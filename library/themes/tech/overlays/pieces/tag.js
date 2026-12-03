import {C, F, STEP, stage, glass, label, measure, fx, up, pad, span, snap, glide, spring} from '../../kit.js';

// A small index tag: a frosted glass pill with a glowing dot, an index number in Space Mono and a word in heavy
// capitals; it springs in from a short rise and sinks out. Props: index, text, x, y, align left|right, dark (deeper glass).
export const meta = {duration: 3, live: true};
export const defaults = {index: '03', text: 'LOOK', x: 72, y: 300, align: 'left', dark: false};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), dark = !!props.dark;
  const idx = /^\d+$/.test(String(props.index ?? '')) ? pad(+props.index) : up(props.index ?? ''), txt = up(props.text), h = 76;
  const iw = idx ? measure(idx, 24, {font: F.mono, weight: 700, track: 0}) : 0, tw = measure(txt, 30, {weight: 800, track: .12}), w = 34 + 18 + (idx ? iw + 26 : 0) + tw + 36;
  const x = props.align === 'right' ? (props.x === defaults.x ? 1008 : props.x) - w : props.x ?? 72, y = props.y ?? 300;
  const g = st.root.append('g'), pill = glass(st, g, {x, y, w, h, r: h / 2, alpha: dark ? 1.3 : 1});
  g.append('circle').attr('cx', x + 36).attr('cy', y + h / 2).attr('r', 7).attr('fill', C.accent).attr('filter', fx('glow'));
  let cx = x + 62;
  if (idx) { label(g, cx, y + h / 2 + 9, idx, {size: 24, font: F.mono, weight: 700, track: 0, color: C.dim}); cx += iw + 26; }
  label(g, cx, y + h / 2 + 11, txt, {size: 30, weight: 800, font: F.head, track: .12});
  const life = props.life ?? meta.duration, out = Math.max(.6, life - .4);
  return {seek(t) {
    const a = span(t, 0, .6), b = span(t, out, .35), q = spring(a) * (1 - glide(b));
    const sc = Math.max(0, .86 + .14 * spring(a)) * (1 - .1 * glide(b));
    g.attr('opacity', glide(a * 2.5) * (1 - glide(b))).attr('transform', `translate(${x + w / 2} ${y + h / 2}) scale(${sc.toFixed(3)}) translate(${-(x + w / 2)} ${-(y + h / 2 - (1 - snap(a)) * 18)})`);
  }};
}

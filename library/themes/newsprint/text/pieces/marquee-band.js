import {C, F, stage, g, text, measure, capH, span, easeIn, POP, leave} from '../../kit.js';
import {sc, labelW, surf, box, zig} from './_local.js';

// A torn ticker tape across the footage: a strip with torn edges whips in from the right and bounces, the phrase runs
// through it alternating heavy grotesque and red italic between red dots, and the sub line sits on a red stub with a
// blinking dot. Props: text, sub, y (centre), height, speed, tilt, field (paper|ink|wine|stone|blush).
export const meta = {duration: 4, live: true};
export const defaults = {text: 'New episode', sub: 'Out now', y: 1330, height: 112, speed: 1, tilt: -2, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), W = 1080, f = surf(props.field ?? 'paper'), h = Math.max(80, props.height ?? 112), mid = props.y ?? 1330, y = mid - h / 2, str = sc(props.text).replace(/\*/g, '');
  const band = g(st), strip = band.append('path').attr('d', `M-90 ${y}${zig(-90, W + 90, y, 9, 26)}L${W + 90} ${y + h}${zig(W + 90, -90, y + h, -9, 26)}Z`).attr('fill', f.bg).attr('filter', st.url('lift'));
  const size = Math.max(40, h * .52), a = {font: F.grot, weight: 800, track: -.01}, b = {font: F.italic}, by = mid + capH(size, a) / 2, run = band.append('g'), gap = size * 1.1;
  const wa = measure(str, size, a), wb = measure(str, size * 1.14, b), P = wa + wb + 2 * gap, reps = Math.ceil((W + 200) / P) + 2;
  for (let i = -1; i < reps; i++) { const x = i * P; text(run, x, by, str, {...a, size, color: f.fg}); text(run, x + wa + gap, by, str, {...b, size: size * 1.14, color: f.accent});
    for (const dx of [wa + gap / 2, wa + wb + gap * 1.5]) run.append('circle').attr('cx', x + dx).attr('cy', mid).attr('r', size * .14).attr('fill', C.crimson); }
  let stub = null, dot = null, sw = 0;
  if (props.sub) {
    sw = labelW(props.sub, 28, {weight: 700}) + 110; stub = band.append('g');
    box(stub, 60, y - 18, sw, h + 36, {fill: C.crimson, r: 30, shadow: st.url('lift')});
    dot = stub.append('circle').attr('cx', 96).attr('cy', mid).attr('r', 11).attr('fill', C.card);
    text(stub, 126, mid + 10, String(props.sub).toUpperCase(), {font: F.mono, weight: 700, track: .06, size: 28, color: C.card});
  }
  const life = props.life ?? meta.duration, tilt = props.tilt ?? -2;
  return {seek(t) {
    const q = span(t, 0, .45), e = POP(q), out = easeIn(leave(t, life, .3));
    band.attr('transform', `translate(${((1 - e) * 1200 - out * 1500).toFixed(1)} ${(Math.sin(t * 2.4) * 3).toFixed(1)}) rotate(${(tilt + (1 - e) * 5 - out * 5).toFixed(2)} ${W / 2} ${mid})`).attr('opacity', q > 0 ? 1 - out * out : 0);
    run.attr('transform', `translate(${(-((t * 110 * (props.speed ?? 1)) % P)).toFixed(1)} 0)`);
    if (stub) { const k = span(t, .28, .45), p = POP(k); stub.attr('transform', `translate(${60 + sw / 2} ${mid}) rotate(${((1 - p) * -22 + Math.sin(t * 3) * 1.4).toFixed(2)}) scale(${Math.max(0, .5 + .5 * p).toFixed(3)}) translate(${-(60 + sw / 2)} ${-mid})`).attr('opacity', Math.min(1, k * 5)); dot.attr('opacity', Math.floor(t * 3) % 2 ? 1 : .2); }
  }};
}

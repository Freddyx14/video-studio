import {C, stage, line, measure, fit, picture, span, leave} from '../../kit.js';
import {pop, wob, mono, monoW, box, blink} from './_np.js';

// Who is talking, as an incoming-call banner: a pill springs in from the left with a halftone avatar in a pulsing red
// ring, the role in mono with a live dot, the name heavy (*marked* word in red italic serif) and a voice meter that
// keeps jumping. Props: role, name, y (top), field (paper|ink|wine), size.
export const meta = {duration: 3.5, live: true};
export const defaults = {role: 'speaking now', name: 'A *machine*', y: 1250, field: 'paper', size: 76};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), f = {paper: [C.card, C.ink, C.crimson, C.mute], ink: [C.night, C.paper, C.blush, C.fog], wine: [C.wine, C.paper, C.blush, C.stone]}[props.field] ?? [C.card, C.ink, C.crimson, C.mute];
  const x = 60, y = props.y ?? 1250, size = fit(props.name, 520, props.size ?? 76), tw = Math.max(measure(props.name, size), monoW(props.role, 26, 700) + 34), w = 180 + tw + 150, h = 180, cy = y + h / 2;
  const all = st.root.append('g'); box(st, all, x, y, w, h, {fill: f[0], r: 90});
  const ring = all.append('circle').attr('cx', x + 90).attr('cy', cy).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 5);
  all.append('circle').attr('cx', x + 90).attr('cy', cy).attr('r', 66).attr('fill', C.crimson);
  const cid = st.uid('who'); st.defs.append('clipPath').attr('id', cid).append('circle').attr('cx', x + 90).attr('cy', cy).attr('r', 60);
  picture(st, all.append('g').attr('clip-path', `url(#${cid})`), {x: x + 30, y: cy - 60, w: 120, h: 120, tint: 'skin', border: false, taped: false});
  const dot = all.append('circle').attr('cx', x + 190).attr('cy', y + 47).attr('r', 8).attr('fill', C.crimson);
  mono(all, x + 210, y + 56, String(props.role).toLowerCase(), {size: 26, weight: 700, color: f[3]});
  const nm = line(st, all, props.name, x + 180, y + 138, size, {color: f[1], accent: f[2]});
  const bars = Array.from({length: 6}, (_, i) => all.append('rect').attr('x', x + w - 128 + i * 15).attr('width', 9).attr('rx', 4.5).attr('fill', i % 2 ? f[1] : C.crimson));
  const life = props.life ?? meta.duration;
  return {seek(t) {
    pop(all, x + w / 2, cy, span(t, 0, .45), {out: leave(t, life, .3), dx: -700, dy: 0, from: .8, rot: -6, tilt: -1.2 + wob(t, 0, .35)});
    nm.set(span(t, .2, .45));
    const p = (t * 1.3) % 1; ring.attr('r', 66 + p * 24).attr('opacity', 1 - p); dot.attr('opacity', blink(t));
    bars.forEach((b, i) => { const bh = 14 + Math.abs(Math.sin(t * (7 + i) + i * 2.1)) * 58 * span(t, .3, .3); b.attr('y', cy - bh / 2).attr('height', bh); });
  }};
}

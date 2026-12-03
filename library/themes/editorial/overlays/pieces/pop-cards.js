import {C, F, stage, span, mix, clamp, FR, POP, ease, leave, text, fit, hash} from '../../kit.js';
import {sp, playGlyph, fitLabel} from './_panels.js';

// Staggered overshoot pops of N generic placeholder cards (gradient tints, never real thumbnails): each scales up from small
// with a back-out ease in 5 frames, 2-6 frames apart, with a slight tilt, then the whole set drifts slowly upward.
// Props: count, labels [], tilts [], tints [[from, to], ...], x (centre), y (centre of the row), w (card width), h, span (row width),
//   at, step (frames between pops), pop (frames to settle), drift (px/s), zig (vertical stagger px).
export const meta = {duration: 3.4, live: true};
export const defaults = {count: 5, labels: ['IDEA', 'TIP', 'HOW TO', 'WATCH', 'RESULT'], tilts: [-4, 3, -2, 4, -3], tints: null, x: 540, y: 470, w: 190, h: 340, span: 740, begin: .25, step: 5, pop: 5, drift: 18, zig: 56};

const TINTS = [[C.ink, C.accent], [C.deep, C.rose], [C.wine, C.surface], [C.umber, C.glow], [C.ink, C.rose], [C.deep, C.accent], [C.wine, C.glow]];

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, n = Math.max(1, Math.min(9, Math.round(p.count)));
  const zig = [0, 1, -.35, 1.1, .25, .9, -.2, 1, 0];
  const cards = Array.from({length: n}, (_, i) => {
    const [c0, c1] = (p.tints?.[i] ?? TINTS[i % TINTS.length]), g = st.root.append('g').attr('opacity', 0), inner = g.append('g');
    const gid = st.uid('card'), gr = st.defs.append('linearGradient').attr('id', gid).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    gr.append('stop').attr('offset', 0).attr('stop-color', c0); gr.append('stop').attr('offset', 1).attr('stop-color', c1);
    const w = p.w, h = p.h;
    inner.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', 18).attr('fill', `url(#${gid})`);
    inner.append('rect').attr('x', -w / 2 + 1).attr('y', -h / 2 + 1).attr('width', w - 2).attr('height', h - 2).attr('rx', 17).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .5).attr('stroke-width', 2.5);
    inner.append('circle').attr('cy', -h * .04).attr('r', w * .19).attr('fill', C.cream).attr('fill-opacity', .88);
    playGlyph(inner.append('g').attr('transform', `translate(${w * .02} ${-h * .04})`), w * .17, c0);
    inner.append('rect').attr('x', -w / 2).attr('y', h / 2 - 78).attr('width', w).attr('height', 78).attr('rx', 0).attr('fill', C.black).attr('fill-opacity', .26);
    inner.append('path').attr('d', `M${-w / 2},${h / 2 - 78} H${w / 2} V${h / 2 - 18} Q${w / 2},${h / 2} ${w / 2 - 18},${h / 2} H${-w / 2 + 18} Q${-w / 2},${h / 2} ${-w / 2},${h / 2 - 18} Z`).attr('fill', C.black).attr('fill-opacity', .0);
    const label = String(p.labels[i] ?? p.labels[i % Math.max(1, p.labels.length)] ?? '').toUpperCase(), fl = fitLabel(label, w - 28, 30, {font: F.grot, weight: 900}, 2, 20);
    fl.lines.forEach((ln, k) => text(inner, 0, h / 2 - 39 + fl.size * .36 + (k - (fl.lines.length - 1) / 2) * fl.size * 1.15, ln, {font: F.grot, weight: 900, size: fl.size, anchor: 'middle', color: C.cream}));
    const x = n === 1 ? p.x : p.x - p.span / 2 + p.span * i / (n - 1), y = p.y + (zig[i % zig.length] - .5) * p.zig;
    return {g, inner, x, y, tilt: p.tilts[i % p.tilts.length] ?? 0, s: p.begin + i * FR(p.step)};
  });
  return {seek(t) {
    const out = leave(t, life, .22);
    cards.forEach(c => {
      const pp = POP(span(t, c.s, FR(p.pop))), a = span(t, c.s, FR(2)) * (1 - ease(out)), dy = Math.max(0, t - c.s) * p.drift + ease(out) * 40;
      const sc = Math.max(0, pp) * (1 - .1 * ease(out));
      c.g.attr('opacity', a.toFixed(3)).attr('transform', `translate(${c.x} ${(c.y + (1 - Math.min(1, pp)) * 36 - dy).toFixed(1)}) rotate(${c.tilt * Math.min(1.3, .4 + pp * .6)}) scale(${sc.toFixed(3)})`);
    });
  }};
}

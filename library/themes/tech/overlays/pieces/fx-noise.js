import {C, stage, unit, label, span, pad, fx} from '../../kit.js';

// Reel cards pile up around the speaker, one landing every quarter second: frosted portrait cards drop in from above with a spring,
// each a little rotated, a glowing play mark and a tracked reel number. The pile keeps clear of the face. Props: label (word before the number), every (s between cards).
export const meta = {duration: 4, live: true};
export const defaults = {label: 'REEL', every: .25};

// [centre x, centre y, rotation, width, height], in landing order
const SLOTS = [[165, 410, -9, 170, 262], [915, 430, 8, 170, 262], [165, 720, -6, 170, 262], [915, 740, 7, 170, 262], [335, 365, -6, 150, 228], [755, 365, 6, 150, 228],
  [165, 1010, -8, 170, 262], [915, 1020, 6, 170, 262], [200, 1290, -7, 160, 240], [850, 1270, 7, 160, 240]];

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'});
  const cards = SLOTS.map(([cx, cy, rot, w, h], i) => {
    const wr = st.root.append('g').attr('transform', `rotate(${rot} ${cx} ${cy})`), x = cx - w / 2, y = cy - h / 2;
    const u = unit(st, wr, {x, y, w, h, r: 30, from: [0, -90]});
    u.g.append('circle').attr('cx', cx).attr('cy', cy - 6).attr('r', 62).attr('fill', C.accent).attr('opacity', .16).attr('filter', fx('blur'));
    label(u.g, cx, y + 42, `${String(p.label).toUpperCase()} ${pad(i + 1)}`, {size: 17, anchor: 'middle', track: .3, color: 'dim'});
    u.g.append('circle').attr('cx', cx).attr('cy', cy - 6).attr('r', 32).attr('fill', C.accent).attr('filter', fx('glow'));
    u.g.append('path').attr('d', `M${cx - 9} ${cy - 22} L${cx + 17} ${cy - 6} L${cx - 9} ${cy + 10} Z`).attr('fill', C.white).attr('stroke', C.white).attr('stroke-width', 6).attr('stroke-linejoin', 'round');
    u.g.append('rect').attr('x', x + 24).attr('y', y + h - 40).attr('width', w - 48).attr('height', 9).attr('rx', 4.5).attr('fill', C.white).attr('fill-opacity', .16);
    u.g.append('rect').attr('x', x + 24).attr('y', y + h - 40).attr('width', (w - 48) * (.35 + .13 * (i % 4))).attr('height', 9).attr('rx', 4.5).attr('fill', C.accent);
    return u;
  });
  const life = props.life ?? meta.duration, out = Math.max(1.6, life - .6);
  return {seek(t) {
    cards.forEach((u, i) => u.set(span(t, .15 + i * p.every, .65), span(t, out + i * .03, .45)));
  }};
}

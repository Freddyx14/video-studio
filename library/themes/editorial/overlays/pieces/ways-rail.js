import {C, F, stage, span, mix, clamp, FR, POP, ease, leave, text} from '../../kit.js';

// A slim progress rail for a spoken list: `count` rounded merlot chips in a row on a thin cream track.
// Chip i pops gold (overshoot, merlot number) at marks[i] seconds after the piece starts and stays lit; the track fills
// up to it, so the viewer always sees "3 of 5". The current chip sits a little larger than the done ones.
// Props: count (5), marks (seconds from start, one per chip), labels (optional short text under each chip), y (rail centre, 262),
//   x, w (rail width, 900), h (chip height, 58), begin (s delay), life. seek(t) depends only on t.
export const meta = {duration: 7.0, live: true};
export const defaults = {count: 5, marks: [0, 1, 2, 3, 4], labels: null, x: 540, y: 262, w: 900, h: 58, begin: .05};
const PANEL = C.ink;

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null;
  const n = Math.max(1, Math.round(+p.count || 5)), marks = Array.from({length: n}, (_, i) => +((p.marks ?? [])[i] ?? i));
  const gap = 18, cw = (p.w - gap * (n - 1)) / n, x0 = -p.w / 2 + cw / 2;
  const root = st.root.append('g').attr('opacity', 0);
  root.append('rect').attr('x', x0).attr('y', -3).attr('width', p.w - cw).attr('height', 6).attr('rx', 3).attr('fill', C.cream).attr('opacity', .35);
  const fill = root.append('rect').attr('x', x0).attr('y', -3).attr('width', 0).attr('height', 6).attr('rx', 3).attr('fill', C.gold);
  const chips = marks.map((m, i) => {
    const g = root.append('g');
    const box = g.append('rect').attr('x', -cw / 2).attr('y', -p.h / 2).attr('width', cw).attr('height', p.h).attr('rx', p.h / 2)
      .attr('fill', PANEL).attr('stroke', C.cream).attr('stroke-opacity', .35).attr('stroke-width', 2.5);
    const num = text(g, 0, p.h * .19, String(i + 1), {font: F.grot, weight: 900, size: p.h * .56, anchor: 'middle', color: C.cream});
    const lab = p.labels && p.labels[i] ? text(g, 0, p.h / 2 + 34, String(p.labels[i]).toUpperCase(), {font: F.grot, weight: 800, size: 22, track: .06, anchor: 'middle', color: C.cream, opacity: 0}) : null;
    return {g, box, num, lab, x: x0 + i * (cw + gap), m};
  });
  return {seek(t) {
    const u = t - p.begin, inn = clamp(POP(span(u, 0, FR(7)), 1.2), 0, 1.2), a = ease(span(u, 0, FR(3))), out = ease(leave(t, life, .22));
    root.attr('opacity', (a * (1 - out)).toFixed(3)).attr('transform', `translate(${p.x} ${(p.y - (1 - Math.min(1, inn)) * 30 - out * 20).toFixed(1)})`);
    let lit = -1;
    chips.forEach((c, i) => { if (u >= c.m) lit = i; });
    chips.forEach((c, i) => {
      const on = u >= c.m, q = on ? POP(span(u, c.m, FR(6)), 2) : 0, cur = i === lit;
      const s = on ? mix(.8, cur ? 1.12 : 1, q) : mix(.6, .92, Math.min(1, inn));
      c.box.attr('fill', on ? C.gold : PANEL).attr('stroke-opacity', on ? 0 : .35);
      c.num.attr('fill', on ? PANEL : C.cream);
      if (c.lab) c.lab.attr('opacity', (cur ? ease(span(u, c.m, FR(5))) : on ? .55 : 0).toFixed(3));
      c.g.attr('transform', `translate(${c.x.toFixed(1)} 0) scale(${Math.max(0, s).toFixed(3)})`);
    });
    const prev = lit > 0 ? chips[lit - 1].x - x0 : 0, to = lit >= 0 ? chips[lit].x - x0 : 0;
    fill.attr('width', Math.max(0, lit <= 0 ? 0 : mix(prev, to, ease(span(u, chips[lit].m - .05, FR(6))))).toFixed(1));
  }};
}

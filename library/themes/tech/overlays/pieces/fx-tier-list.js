import {C, F, stage, unit, chip, label, up, span, glide, spring, clamp} from '../../kit.js';

// A glass tier list under the speaker's chin (rows S A B C, letter cells, empty slots) and one chip, the hero item, flies in from the right and
// lands in the top tier with a spring while the S cell lights. Props: hero, tiers ({A:[..],B:[..],C:[..]} filler chips), title.
export const meta = {duration: 4, live: true};
export const defaults = {hero: 'CLAUDE', title: 'BEST WAY TO EDIT', tiers: {A: ['TEMPLATES'], B: ['TIMELINES'], C: ['BY HAND']}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, rows = ['S', 'A', 'B', 'C'], rh = 74, x = 70, w = 940, h = 80 + rows.length * (rh + 10) + 20, y = 1430 - h;
  const u = unit(st, st.root, {x, y, w, h, from: [0, 60]});
  label(u.g, x + 40, y + 54, up(p.title), {size: 26, weight: 800, font: F.head, track: .14, color: C.white});
  const hot = [];
  rows.forEach((r, i) => {
    const ry = y + 80 + i * (rh + 10);
    u.g.append('rect').attr('x', x + 30).attr('y', ry).attr('width', w - 60).attr('height', rh).attr('rx', 22).attr('fill', '#fff').attr('fill-opacity', .05);
    const cell = u.g.append('rect').attr('x', x + 30).attr('y', ry).attr('width', rh).attr('height', rh).attr('rx', 22).attr('fill', i ? '#fff' : C.accent).attr('fill-opacity', i ? .12 : .35);
    if (!i) hot.push(cell);
    label(u.g, x + 30 + rh / 2, ry + rh / 2 + 15, r, {size: 44, anchor: 'middle', weight: 900, font: F.head, track: 0, color: C.white});
    let cx = x + 30 + rh + 18;
    for (const it of p.tiers?.[r] ?? []) { const c = chip(st, u.g, it, {x: cx, y: ry + (rh - 52) / 2, size: 20}); cx += c.w + 12; c.set(1); }
  });
  const sy = y + 80 + (rh - 50) / 2, hx = x + 30 + rh + 18, hg = u.g.append('g');
  chip(st, hg, p.hero, {x: hx, y: sy, size: 22, dot: 'accent'}).set(1);
  const life = p.life ?? meta.duration, out = Math.max(2.6, life - .5);
  return {seek(t) {
    u.set(span(t, .05, .8), span(t, out, .45));
    const q = span(t, 1.0, .75), e = spring(q), dx = (1 - e) * 420, dy = Math.sin(clamp(q) * Math.PI) * -28;
    hg.attr('opacity', glide(span(t, .95, .2))).attr('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
    const pulse = Math.sin(span(t, 1.7, .5) * Math.PI);
    hot.forEach(c => c.attr('fill-opacity', .35 + .5 * pulse + (t > 1.7 ? .15 : 0)));
  }};
}

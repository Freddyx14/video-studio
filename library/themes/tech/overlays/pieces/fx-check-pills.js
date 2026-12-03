import {C, stage, chip, fx, span, glide, snap, mix, up} from '../../kit.js';

// A faint grid-paper room with four glass pills pinned round the speaker; a cursor glides to each one in turn, clicks, and the pill's
// dot turns into a glowing tick. Props: items (four labels), start (s of the first click), gap (s between clicks).
export const meta = {duration: 4, live: true};
export const defaults = {items: ['HOOK', 'CUTS', 'B-ROLL', 'CAPTIONS'], start: 1, gap: .65};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st;
  let d = ''; for (let x = 0; x <= W; x += 90) d += `M${x} 0V${H}`; for (let y = 0; y <= H; y += 90) d += `M0 ${y}H${W}`;
  const grid = st.back.append('path').attr('d', d).attr('stroke', C.white).attr('stroke-width', 2).attr('fill', 'none');
  const spots = [{x: 70, y: 330, a: 'start'}, {x: 1010, y: 420, a: 'end'}, {x: 70, y: 1130, a: 'start'}, {x: 945, y: 1250, a: 'end'}];
  const size = 30, pills = p.items.slice(0, 4).map((s, i) => {
    const sp = spots[i], c = chip(st, st.root, up(s), {x: sp.x, y: sp.y, size, dot: 'dim', align: sp.a, glow: false});
    const dx = c.x + 26 + size * .3, dy = c.y + c.h / 2, on = st.root.append('g').attr('opacity', 0);
    on.append('circle').attr('cx', dx).attr('cy', dy).attr('r', 13).attr('fill', C.accent).attr('filter', fx('glow'));
    on.append('path').attr('d', `M${dx - 6} ${dy} L${dx - 1} ${dy + 5} L${dx + 7} ${dy - 5}`).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 3.5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    return {c, on, dx, dy, at: p.start + i * p.gap, ring: st.root.append('circle').attr('cx', dx).attr('cy', dy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4)};
  });
  const cur = st.root.append('path').attr('d', 'M0 0 L0 38 L10 29 L17 44 L25 40 L18 26 L31 26 Z').attr('fill', C.white).attr('stroke', C.ink).attr('stroke-width', 2.5).attr('stroke-linejoin', 'round').attr('filter', fx('lift'));
  const path = [[W + 40, H * .62], ...pills.map(q => [q.dx + 4, q.dy + 4])];
  const life = props.life ?? meta.duration, out = life - .5;
  return {seek(t) {
    const o = 1 - glide(span(t, out, .4));
    grid.attr('opacity', .09 * glide(span(t, 0, .6)) * o);
    pills.forEach((q, i) => {
      q.c.set(span(t, .15 + i * .12, .5) * o); const k = snap(span(t, q.at, .3));
      q.on.attr('opacity', k * o).attr('transform', `translate(${q.dx} ${q.dy}) scale(${(.4 + .6 * k).toFixed(3)}) translate(${-q.dx} ${-q.dy})`);
      const r = span(t, q.at, .5); q.ring.attr('r', 14 + 34 * r).attr('opacity', r > 0 && r < 1 ? .7 * (1 - r) * o : 0);
    });
    let i = Math.min(pills.length - 1, Math.max(0, Math.floor((t - p.start + p.gap * .62) / p.gap))), a = path[i], b = path[i + 1];
    if (t < p.start - p.gap * .62) { i = 0; a = path[0]; b = path[1]; }
    const q = glide(span(t, pills[i].at - p.gap * .62, p.gap * .55)), press = Math.sin(Math.PI * span(t, pills[i].at - .06, .2));
    cur.attr('transform', `translate(${mix(a[0], b[0], q)} ${mix(a[1], b[1], q)}) scale(${(1 - .15 * press).toFixed(3)})`).attr('opacity', glide(span(t, .4, .3)) * o);
  }};
}

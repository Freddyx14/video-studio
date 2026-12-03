import {C, stage, unit, label, span, spring, glide, pad, fx} from '../../kit.js';

// Reel cards circle the head on a wide ellipse: big and bright as they pass in front along the bottom, small and dim as they swing over the
// top (depth by scale, fade and stacking order). They bloom out from the head on the way in. Props: count (3-8), label, speed (turns per second).
export const meta = {duration: 4, live: true};
export const defaults = {count: 6, label: 'REEL', speed: .16};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), n = Math.max(3, Math.min(8, p.count)), CX = 540, CY = 770, RX = 400, RY = 340, w = 172, h = 244;
  const cards = Array.from({length: n}, (_, i) => {
    const wr = st.root.append('g'), u = unit(st, wr, {x: -w / 2, y: -h / 2, w, h, r: 28, from: [0, 0]});
    u.g.append('circle').attr('cx', 0).attr('cy', -4).attr('r', 54).attr('fill', C.accent).attr('opacity', .16).attr('filter', fx('blur'));
    label(u.g, 0, -h / 2 + 36, `${String(p.label).toUpperCase()} ${pad(i + 1)}`, {size: 15, anchor: 'middle', track: .3, color: 'dim'});
    u.g.append('circle').attr('cx', 0).attr('cy', -2).attr('r', 28).attr('fill', C.accent).attr('filter', fx('glow'));
    u.g.append('path').attr('d', 'M-8 -17 L15 -2 L-8 13 Z').attr('fill', C.white).attr('stroke', C.white).attr('stroke-width', 6).attr('stroke-linejoin', 'round');
    u.g.append('rect').attr('x', -w / 2 + 22).attr('y', h / 2 - 34).attr('width', w - 44).attr('height', 8).attr('rx', 4).attr('fill', C.white).attr('fill-opacity', .16);
    return {wr, u};
  });
  const life = props.life ?? meta.duration, out = Math.max(1.8, life - .6);
  return {seek(t) {
    const pos = cards.map((c, i) => {
      const e = spring(span(t, .1 + i * .09, .8)), b = glide(span(t, out + i * .03, .45)), th = Math.PI * 2 * p.speed * t + i * Math.PI * 2 / n + Math.PI / 2, z = Math.sin(th), d = (z + 1) / 2, r = Math.max(.001, e) * (1 - b * .5);
      c.wr.attr('transform', `translate(${(CX + RX * Math.cos(th) * r).toFixed(1)} ${(CY + RY * z * r).toFixed(1)}) scale(${((.66 + .34 * d) * (.5 + .5 * Math.min(1, e))).toFixed(3)})`);
      c.u.set(span(t, .1 + i * .09, .6), b);
      c.wr.attr('opacity', .5 + .5 * d);
      return {c, z};
    });
    pos.sort((a, b) => a.z - b.z).forEach(o => o.c.wr.raise());
  }};
}

import {C, F, stage, unit, label, span, spring, pad} from '../../kit.js';

// Numbered tiles fan out in an arc above the head: they leave a common pivot below, swing out to their angle with a spring and settle,
// left to right. Each tile is one unit (glass, number, mark). Props: count (3-9), label, from (first number).
export const meta = {duration: 4, live: true};
export const defaults = {count: 7, label: 'REEL', from: 1};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), n = Math.max(2, Math.min(9, p.count)), PX = 540, PY = 690, R = 350, w = 124, h = 156, step = n > 1 ? Math.min(16, 100 / (n - 1)) : 0;
  const tiles = Array.from({length: n}, (_, i) => {
    const wr = st.root.append('g'), u = unit(st, wr, {x: -w / 2, y: -h / 2, w, h, r: 28, from: [0, 0]});
    label(u.g, 0, -h / 2 + 34, String(p.label).toUpperCase(), {size: 15, anchor: 'middle', track: .3, color: 'dim'});
    label(u.g, 0, 20, pad(p.from + i), {size: 54, anchor: 'middle', weight: 900, font: F.head, track: 0});
    u.g.append('rect').attr('x', -22).attr('y', h / 2 - 34).attr('width', 44).attr('height', 7).attr('rx', 3.5).attr('fill', C.accent);
    return {wr, u, a: (i - (n - 1) / 2) * step};
  });
  const life = props.life ?? meta.duration, out = Math.max(1.8, life - .6);
  return {seek(t) {
    tiles.forEach((k, i) => {
      const s = spring(span(t, .2 + i * .09, .75)), b = span(t, out + i * .04, .45);
      k.wr.attr('transform', `translate(${PX} ${PY}) rotate(${(k.a * s).toFixed(2)}) translate(0 ${(-R * (.35 + .65 * s) + b * 40).toFixed(1)})`);
      k.u.set(span(t, .2 + i * .09, .75), b);
    });
  }};
}

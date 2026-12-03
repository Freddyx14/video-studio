import {card, heavy, figure, colorFor, C, STEP, label, rule, fx, grad, up, span, snap, io, glide, spring} from './_card.js';

// A trend as one thick glowing line with round joins, drawn left to right over faint gridlines, a soft gradient area
// fading down under it as the line passes. Each point lands as a glowing dot with a spring; the last value counts up
// big (tabular figure) at the top left.
export const meta = {duration: 6};
export const defaults = {title: 'Subscribers', unit: 'Thousands, by month', clear: false, tone: 'accent',
  items: [{label: 'Jan', value: 8}, {label: 'Feb', value: 11}, {label: 'Mar', value: 10}, {label: 'Apr', value: 16}, {label: 'May', value: 21}, {label: 'Jun', value: 29}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, d3 = window.d3, items = props.items ?? [], n = Math.max(2, items.length);
  const col = colorFor({tone: props.tone}, 0), x0 = 120, x1 = 880, base = 800, top = 400, max = Math.max(1e-9, ...items.map(d => d.value)) * 1.08;
  const pts = items.map((d, i) => [x0 + (x1 - x0) * i / (n - 1), base - (base - top) * d.value / max]);
  const grid = [0, 1, 2, 3].map(k => rule(root, 80, base - (base - top) * k / 3, 920, base - (base - top) * k / 3, {width: 2, color: C.rule, glow: false}));
  const curve = d3.curveMonotoneX, cid = st.uid('area'), area = d3.area().curve(curve).x(p => p[0]).y0(base).y1(p => p[1]);
  const fg = col;
  const clipR = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', 0).attr('height', 1000).attr('width', 0);
  root.append('path').attr('d', area(pts)).attr('fill', fg).attr('fill-opacity', .14).attr('clip-path', `url(#${cid})`);
  const path = root.append('path').attr('d', d3.line().curve(curve)(pts)).attr('fill', 'none').attr('stroke', col).attr('stroke-width', 9).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('pathLength', 1).attr('stroke-dasharray', '1 1').attr('filter', fx('glow'));
  const marks = pts.map(p => { const g = root.append('g').attr('filter', fx('glow')); g.append('circle').attr('r', 15).attr('fill', C.white); g.append('circle').attr('r', 7).attr('fill', col); return g; });
  const vals = items.map((d, i) => label(root, pts[i][0], pts[i][1] - 34, figure(d.value), {size: 20, anchor: 'middle', font: '"Space Mono"', weight: 700, track: .04, color: C.dim}));
  const labs = items.map((d, i) => label(root, pts[i][0], base + 46, up(d.label), {size: 18, anchor: 'middle', track: .22, color: C.dim}));
  const last = items.at(-1), big = heavy(root, 80, 340, '', 110);
  const DRAW = 1.7;
  return {seek(t) {
    c.seek(t);
    grid.forEach((g, k) => { g.draw(snap(span(t, T - .1 + k * .06, STEP * 4))); g.node.attr('opacity', .6); });
    const q = io(span(t, T + .2, DRAW)), xq = x0 + (x1 - x0) * q;
    path.attr('stroke-dashoffset', 1 - q).attr('opacity', q > 0 ? 1 : 0);
    clipR.attr('width', xq + 30);
    pts.forEach((p, i) => {
      const k = (p[0] - x0) / (x1 - x0), a = q > 0 ? spring(span(q, k - 1e-6, .08)) : 0, s = Math.max(0, a);
      marks[i].attr('opacity', Math.min(1, s * 3)).attr('transform', `translate(${p[0]} ${p[1]}) scale(${s.toFixed(3)})`);
      vals[i].attr('opacity', i < pts.length - 1 ? glide(s) : 0); labs[i].attr('opacity', .9 * glide(span(t, T + .1 + i * .05, .4)));
    });
    const b = snap(span(t, T + .2 + DRAW * .85, STEP * 4));
    big.attr('opacity', glide(b * 3)).selectAll('tspan').text(last ? figure(last.value, b) : '');
  }};
}

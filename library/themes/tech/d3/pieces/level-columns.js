import {card, heavy, figure, fillFor, C, STEP, label, rule, up, span, snap, settle, glide, fit, wrap} from './_card.js';

// Comparison columns as tall rounded pillars: each pillar glides up with a soft settle (alternate heights, staggered),
// a gradient fills it to its level, the glowing level line marks it, the value counts up above the line, the label sits
// under the pillar. A picture (d.image) can replace the gradient.
export const meta = {duration: 6};
export const defaults = {title: 'Retention by length', unit: 'Percent who watch to the end', clear: false,
  items: [{label: 'Under 30 s', value: 82}, {label: '1 minute', value: 61}, {label: '3 minutes', value: 38}, {label: '10 minutes', value: 19}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, items = (props.items ?? []).slice(0, 5), n = Math.max(1, items.length);
  const max = props.max ?? Math.max(100, ...items.map(d => d.value)), x0 = 80, x1 = 920, gap = 18, cw = (x1 - x0 - gap * (n - 1)) / n, y0 = 290, y1 = 860, R = Math.min(34, cw / 2);
  const vs = Math.min(56, fit(figure(max) + '%', cw * .8, 56));
  const cols = items.map((d, i) => {
    const x = x0 + i * (cw + gap), top = y0 + (i % 2 ? 0 : 26), h = y1 - top, lvl = y1 - h * d.value / max;
    const g = root.append('g'), cid = st.uid('pill');
    st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x).attr('y', top).attr('width', cw).attr('height', h).attr('rx', R);
    g.append('rect').attr('x', x).attr('y', top).attr('width', cw).attr('height', h).attr('rx', R).attr('fill', '#fff').attr('fill-opacity', .06);
    const inner = g.append('g').attr('clip-path', `url(#${cid})`);
    const fill = d.image ? inner.append('image').attr('href', d.image).attr('preserveAspectRatio', 'xMidYMid slice').attr('x', x).attr('width', cw) : inner.append('rect').attr('x', x).attr('width', cw).attr('fill', fillFor(st, d, i, props.tones));
    const ln = rule(g, x + 14, lvl, x + cw - 14, lvl, {width: 4});
    const val = heavy(g, x + cw / 2, lvl - 22, '', vs, {anchor: 'middle'});
    const lines = wrap(up(d.label), 17, cw - 16, {font: '"Inter Tight"', weight: 600, track: .2}).slice(0, 2);
    const lab = label(g, x + cw / 2, y1 + 40, lines.join('\n'), {size: 17, anchor: 'middle', track: .2, color: C.dim});
    return {d, top, h, lvl, g, fill, ln, val, lab, y1, at: T - .1 + i * STEP * .55, dir: i % 2 ? -1 : 1};
  });
  return {seek(t) {
    c.seek(t);
    for (const o of cols) {
      const a = span(t, o.at, STEP * 4), e = settle(a), lift = (1 - e) * 140 * o.dir;
      const q = snap(span(t, T + .4 + (o.at - T) * .6, STEP * 6)), level = o.y1 - (o.y1 - o.lvl) * q;
      o.g.attr('opacity', glide(a * 2.5)).attr('transform', `translate(0 ${lift.toFixed(1)})`);
      o.fill.attr('y', level).attr('height', Math.max(0, o.y1 - level));
      o.ln.range(0, q > 0 ? 1 : 0); o.ln.node.attr('y1', level).attr('y2', level);
      o.val.attr('y', level - 22).attr('opacity', glide(q * 4)).selectAll('tspan').text(figure(o.d.value, q) + '%');
      o.lab.attr('opacity', .9 * glide(span(t, o.at + STEP, .4)));
    }
  }};
}

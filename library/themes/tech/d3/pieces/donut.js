import {card, heavy, figure, fillFor, colorFor, C, STEP, label, mono, fx, up, span, snap, glide} from './_card.js';

// Shares as one rounded ring: thick segments with round ends and soft gradient fills sweep clockwise from twelve o'clock
// with a glow. The biggest share builds huge in the centre (tabular figure + small dim unit); a legend of glowing dots,
// labels and percentages sits underneath.
export const meta = {duration: 6};
export const defaults = {title: 'Where views come from', unit: 'Share of views', clear: false,
  items: [{label: 'Search', value: 46}, {label: 'Home', value: 28}, {label: 'Shared', value: 16}, {label: 'Other', value: 10}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, d3 = window.d3, items = (props.items ?? []).slice(0, 6);
  const tot = Math.max(1e-9, d3.sum(items, d => d.value)), cx = 500, cy = 530, r1 = 255, r0 = 180;
  const pie = d3.pie().value(d => d.value).sort(null).padAngle(.03)(items), arc = d3.arc().innerRadius(r0).outerRadius(r1).cornerRadius(26);
  const ring = root.append('g').attr('transform', `translate(${cx} ${cy})`);
  ring.append('circle').attr('r', (r0 + r1) / 2).attr('fill', 'none').attr('stroke', '#fff').attr('stroke-opacity', .06).attr('stroke-width', r1 - r0);
  const segG = ring.append('g').attr('filter', fx('glow'));
  const segs = pie.map((p, i) => ({p, path: segG.append('path').attr('fill', fillFor(st, items[i], i, props.tones))}));
  const best = items.reduce((b, d, i) => d.value > items[b].value ? i : b, 0);
  const pct = heavy(root, cx - 26, cy + 40, '', 120, {anchor: 'middle'}), unit = label(root, cx + 78, cy + 40, '%', {size: 44, weight: 600, color: C.dim, track: 0});
  const sub = label(root, cx, cy + 96, up(items[best]?.label ?? ''), {size: 22, anchor: 'middle', track: .3, color: C.dim});
  const n = Math.max(1, items.length), cw = 840 / n;
  const legend = items.map((d, i) => {
    const g = root.append('g'), x = 80 + cw * i;
    g.append('circle').attr('cx', x + 12).attr('cy', 858).attr('r', 9).attr('fill', colorFor(d, i, props.tones)).attr('filter', fx('glow'));
    label(g, x + 34, 866, up(d.label), {size: Math.min(19, cw / Math.max(6, d.label.length) * 1.1), track: .2});
    mono(g, x + 34, 900, Math.round(100 * d.value / tot) + '%', {size: 18, color: C.dim});
    return g;
  });
  const SWEEP = STEP * 8;
  return {seek(t) {
    c.seek(t);
    const q = snap(span(t, T, SWEEP)), end = q * Math.PI * 2;
    segs.forEach(({p, path}) => { const s = p.startAngle + p.padAngle / 2, e = Math.min(p.endAngle - p.padAngle / 2, end); path.attr('d', e > s + .05 ? arc({startAngle: s, endAngle: e}) : null); });
    const b = snap(span(t, T + SWEEP * .5, STEP * 5)), shown = glide(span(t, T + SWEEP * .4, .4));
    pct.attr('opacity', shown).selectAll('tspan').text(figure(Math.round(100 * (items[best]?.value ?? 0) / tot), b));
    unit.attr('opacity', shown); sub.attr('opacity', shown);
    legend.forEach((g, i) => { const a = glide(span(t, T + SWEEP * .7 + i * STEP * .5, .5)); g.attr('opacity', a).attr('transform', `translate(0 ${((1 - a) * 14).toFixed(1)})`); });
  }};
}

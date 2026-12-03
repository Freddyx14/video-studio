import {chart, torn, tagText, handCircle, hash, F, C, fmt, clamp, spring, tape, text} from './_cc.js';

// A LINE CHART in marker: a ruled sheet is taped on the big page (it lands crooked), and the trend is drawn on it in thick
// marker, one stepped stretch per frame, with a paper dot where each reading was taken. The last reading gets a tag with its
// value counting up and a hand-drawn ring.
// Props: title, values [...] (3-12), labels [first, last], caption (top left of the sheet), prefix, suffix, decimals, accent, note, life.
export const meta = {duration: 4.4, live: true};
export const defaults = {title: 'Followers *per month*', values: [12, 18, 15, 26, 31, 29, 44, 58], labels: ['Jan', 'Aug'], caption: 'Followers gained', prefix: '', suffix: 'K', decimals: 0, note: 'Illustrative data'};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, v = (props.values?.length > 1 ? props.values : defaults.values).slice(0, 12), n = v.length, labels = props.labels ?? defaults.labels;
  const pre = props.prefix ?? '', suf = props.suffix ?? '', dec = props.decimals ?? 0, W2 = 800, H2 = 780, px0 = -330, px1 = 330, py0 = 280, py1 = -230;
  const lo = Math.min(...v), hi = Math.max(...v), span = (hi - lo) || 1, pts = v.map((val, i) => [px0 + (px1 - px0) * i / (n - 1), py0 + (py1 - py0) * (val - lo) / span]);
  const d3 = window.d3, wob = pts.map((p, i) => [p[0], p[1] + (i && i < n - 1 ? (hash(i, c.seed) - .5) * 6 : 0)]);
  const gg = c.g(); torn(st, gg, W2, H2, C.card2, c.seed + 11, {sides: 'tblr', lift: 2});
  for (let i = 0; i < 6; i++) { const y = -H2 / 2 + 130 + i * (H2 - 220) / 5; gg.append('path').attr('d', `M${-W2 / 2 + 24} ${y} L${W2 / 2 - 24} ${y + (hash(i, 4) - .5) * 4}`).attr('stroke', C.rule).attr('stroke-width', 2.5).attr('fill', 'none').attr('opacity', .8); }
  tape(gg, 130, 40, {fill: C.sun, op: .8}).attr('transform', `translate(${-W2 / 2 + 70} ${-H2 / 2 + 6}) rotate(-30)`);
  tape(gg, 130, 40, {fill: C.sun, op: .8}).attr('transform', `translate(${W2 / 2 - 70} ${-H2 / 2 + 6}) rotate(28)`);
  const path = gg.append('path').attr('d', d3.line().curve(d3.curveMonotoneX)(wob)).attr('fill', 'none').attr('stroke', c.acc).attr('stroke-width', 13).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const L = path.node().getTotalLength();
  const dots = pts.map((p, i) => { const g = gg.append('g'); g.append('circle').attr('r', 17).attr('fill', C.card).attr('stroke', C.ink).attr('stroke-width', 5); return {g, p, i}; });
  [[labels[0], px0, 'start'], [labels[1], px1, 'end']].forEach(([s, x, anc]) => s && text(gg, x + (anc === 'start' ? -14 : 14), py0 + 72, s, {font: F.mono, size: 28, weight: 700, anchor: anc, color: C.umber}));
  text(gg, px0 - 14, -H2 / 2 + 84, props.caption ?? defaults.caption, {font: F.grot, size: 30, weight: 800, anchor: 'start', color: C.ink});
  const last = pts[n - 1], tag = tagText(st, gg, 190, 80, 46, C.ink, C.card, c.seed + 6), ring = handCircle(st, gg, {cx: last[0], cy: last[1], w: 30, h: 30}, {seed: c.seed + 2, color: C.ink, pad: 22});
  const cyy = (c.y0 + c.y1) / 2 + 10, tx = Math.min(last[0] - 80, 250), ty = last[1] - 92;
  return {seek(t) {
    const fr = c.begin(t);
    c.pop(gg, 5, c.cx, cyy, 1.4, {drop: 120, len: 7});
    const q = clamp((fr - 11) / 22), k = Math.floor(q * 30) / 30;
    path.attr('stroke-dasharray', `${(L * k).toFixed(1)} ${L.toFixed(1)}`).attr('opacity', fr >= 11 ? 1 : 0);
    dots.forEach(d => { const f0 = 11 + Math.round(22 * d.i / (n - 1)), a = spring(fr, f0, 5); if (!a) { d.g.attr('display', 'none'); return; } d.g.attr('display', null).attr('transform', `translate(${d.p[0].toFixed(1)} ${d.p[1].toFixed(1)}) scale(${((a.u < 1 ? .4 + .6 * a.u : 1) + a.e * .4).toFixed(3)})`); });
    const ft = 34, a = spring(fr, ft, 6);
    if (a) { tag.g.attr('display', null).attr('transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${(-4 + a.e * 6).toFixed(2)}) scale(${((a.u < 1 ? .5 + .5 * a.u : 1) + a.e * .3).toFixed(3)})`); tag.set(pre + fmt(v[n - 1] * clamp((fr - ft) / 8), dec) + suf); } else tag.g.attr('display', 'none');
    ring.seek(fr, 38, 7, null);
  }};
}

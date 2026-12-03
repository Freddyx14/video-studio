import {chart, torn, tagText, strip, handCircle, hiOf, NEUTRAL, hash, measure, F, C, fmt, clamp} from './_cc.js';

// A BAR CHART made of stacked paper strips: every bar is a pile of torn strips (one strip is a tenth of the biggest bar) that
// drop onto the sheet one by one and wobble into place; the winning bar is cut from the accent paper, the rest from kraft and
// sand, its value goes on a white tag that is ringed in marker. Labels are torn strips under each pile.
// Props: title, items [{label, value}] (2-5), unit (after the figures), highlight (index, the largest by default), accent, note, life.
export const meta = {duration: 4.2, live: true};
export const defaults = {title: 'Views by *format*', unit: 'K', note: 'Illustrative data', items: [{label: 'Reels', value: 48}, {label: 'Carousels', value: 31}, {label: 'Stories', value: 22}, {label: 'Lives', value: 12}]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, items = (props.items ?? defaults.items).slice(0, 5), n = items.length, unit = props.unit ?? defaults.unit;
  const max = Math.max(...items.map(i => i.value), 1), hi = hiOf(items, props.highlight), SH = 70, GAP = 8, bw = Math.min(150, (c.x1 - c.x0) / n - 36), base = c.y1 - 100, step = Math.min(bw + 40, (c.x1 - c.x0) / n);
  const bars = items.map((it, i) => {
    const x = c.cx + (i - (n - 1) / 2) * step, k = Math.max(1, Math.round(it.value / max * 9)), hot = i === hi, fillAt = s => (hot ? c.acc : NEUTRAL[(i + s) % 3]);
    const strips = Array.from({length: k}, (_, s) => ({g: torn(st, c.g(), bw, SH, fillAt(s), c.seed + i * 13 + s), s, rot: (hash(s, i + 3) - .5) * 5, dx: (hash(s, i + 9) - .5) * 12}));
    const vs = `${fmt(it.value)}${unit ? (unit.length > 2 ? ' ' : '') + unit : ''}`, tw = Math.max(130, measure(vs, 40, {font: F.grot, weight: 900}) + 44);
    const tag = tagText(st, c.g(), tw, 72, 40, hot ? C.ink : C.card, hot ? C.card : C.ink, c.seed + i * 5);
    const fs = Math.max(26, Math.min(32, (bw + 56 - 72) / Math.max(1, measure(it.label, 100, {font: F.grot, weight: 800}) / 100)));
    const lab = strip(st, c.g(), it.label, {size: fs, fill: hot ? C.sun : C.paper, seed: c.seed + i, lift: 1});
    return {x, k, hot, strips, tag, vs, lab, f0: 7 + i * 2, tx: x, ty: base - k * (SH + GAP) - 34};
  });
  const hb = bars[hi], ring = handCircle(st, st.root, {cx: hb.tx, cy: hb.ty, w: hb.tag.w, h: 70}, {seed: c.seed + 4, color: c.acc, pad: 18});
  return {seek(t) {
    const fr = c.begin(t);
    bars.forEach((b, i) => {
      b.strips.forEach(s => c.pop(s.g, b.f0 + s.s * 2, b.x + s.dx, base - SH / 2 - s.s * (SH + GAP), s.rot, {drop: 190, len: 5}));
      const ft = b.f0 + b.k * 2 + 1, a = c.pop(b.tag.g, ft, b.tx, b.ty, b.hot ? -4 : (i % 2 ? 3 : -2));
      if (a) { const q = clamp((fr - ft) / 7), m = b.vs.match(/^[\d,.]+/)?.[0] ?? ''; b.tag.set(fmt(items[i].value * q) + b.vs.slice(m.length)); }
      c.pop(b.lab.g, b.f0 - 1, b.x, base + 56, (i % 2 ? 2 : -2));
    });
    ring.seek(fr, hb.f0 + hb.k * 2 + 5, 7, c.outF);
  }};
}

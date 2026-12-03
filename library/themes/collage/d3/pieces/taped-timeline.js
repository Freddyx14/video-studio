import {chart, torn, tape, wrap, text, hash, F, C, clamp, spring, num} from './_cc.js';

// A TIMELINE on a hand-drawn marker spine: the line is drawn down the sheet in stepped dashes, a paper dot lands at each
// event, and the events are taped tags that slap on alternately left and right (the date big, the line under it). The last
// event is the accent: a crimson dot and tag.
// Props: title, items [{when, label}] (2-5), accent, note, life.
export const meta = {duration: 4.8, live: true};
export const defaults = {title: 'How it *grew*', note: 'Illustrative data', items: [{when: 'Jan', label: 'First video posted'}, {when: 'Mar', label: 'One reel takes off'}, {when: 'Jun', label: 'Ten thousand follow'}, {when: 'Oct', label: 'Brand deals start'}]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, items = (props.items ?? defaults.items).slice(0, 5), n = items.length, x = c.cx, y0 = c.y0 + 30, step = Math.min(220, (c.y1 - c.y0 - 60) / Math.max(1, n - 1));
  const sy = i => y0 + i * step, spine = c.g(), sp = spine.append('path').attr('d', `M${x} ${y0 - 30} ` + Array.from({length: n * 6}, (_, k) => { const yy = y0 - 30 + (sy(n - 1) - y0 + 70) * (k + 1) / (n * 6); return `L${(x + (hash(k, c.seed) - .5) * 5).toFixed(1)} ${yy.toFixed(1)}`; }).join(' ')).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 8).attr('stroke-linecap', 'round');
  const L = sp.node().getTotalLength(); sp.attr('stroke-dasharray', `0 ${L}`);
  const rows = items.map((it, i) => {
    const left = i % 2 === 0, hot = i === n - 1, TW = 360, lines = wrap(it.label, 30, TW - 50, {font: F.grot, weight: 700}).slice(0, 2), TH = 112 + lines.length * 36 - 36;
    const dot = torn(st, c.g(), 0, 0, hot ? c.acc : C.card, c.seed + i, {d: `M-22 0 L-12 -19 L13 -20 L22 -3 L14 18 L-11 19 Z`, lift: 1}); dot.select('path:nth-child(1)').attr('stroke', C.ink);
    const g = c.g(); torn(st, g, TW, TH, hot ? C.sun : C.card2, c.seed + 20 + i, {lift: 1});
    text(g, -TW / 2 + 26, -TH / 2 + 52, it.when, {font: F.head, weight: 900, size: 48, color: hot ? C.ink : c.acc});
    lines.forEach((ln, k) => text(g, -TW / 2 + 26, -TH / 2 + 52 + 40 + k * 36, ln, {font: F.grot, weight: 700, size: 30, color: C.ink}));
    tape(g, 90, 32, {fill: C.blush}).attr('transform', `translate(${left ? TW / 2 - 40 : -TW / 2 + 40} ${-TH / 2 + 2}) rotate(${left ? 24 : -24})`);
    const link = c.g(); link.append('path').attr('d', `M0 0 L${left ? -70 : 70} 0`).attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linecap', 'round');
    return {dot, g, link, left, TW, y: sy(i), f0: 9 + i * 6};
  });
  return {seek(t) {
    const fr = c.begin(t), q = clamp((fr - 7) / (6 * n + 2));
    sp.attr('stroke-dasharray', `${(L * Math.floor(q * 36) / 36).toFixed(1)} ${L.toFixed(1)}`).attr('opacity', c.ex ? 0 : 1);
    rows.forEach((r, i) => {
      c.pop(r.dot, r.f0, x, r.y, 0, {len: 5}); c.pop(r.link, r.f0 + 1, x + (r.left ? -22 : 22), r.y, 0, {len: 4});
      c.pop(r.g, r.f0 + 2, x + (r.left ? -(r.TW / 2 + 92) : r.TW / 2 + 92), r.y, r.left ? -2.5 : 2.5, {len: 6, drop: 40});
    });
  }};
}

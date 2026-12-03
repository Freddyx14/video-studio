import {chart, torn, rough, arcPts, strip, hiOf, NEUTRAL, hash, C, clamp} from './_cc.js';

// SHARES OF A WHOLE as a pie of torn paper wedges: each wedge is its own scrap with a ragged cut, they swing in one after
// another round the clock, and the wedge that matters is the accent paper and gets yanked out of the pie. Every wedge has
// a torn tag outside it (name and percentage).
// Props: title, items [{label, value}] (2-6), highlight (index, the largest by default), accent, note, life.
export const meta = {duration: 4.2, live: true};
export const defaults = {title: 'Where the *week* goes', note: 'Illustrative data', items: [{label: 'Editing', value: 46}, {label: 'Filming', value: 24}, {label: 'Writing', value: 18}, {label: 'Posting', value: 12}]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, items = (props.items ?? defaults.items).slice(0, 6), total = items.reduce((s, i) => s + i.value, 0) || 1, hi = hiOf(items, props.highlight);
  const cx = c.cx, cy = (c.y0 + c.y1) / 2 + 10, R = 285; let acc0 = 0;
  const wedges = items.map((it, i) => {
    const a0 = acc0 / total * Math.PI * 2, a1 = (acc0 += it.value) / total * Math.PI * 2, mid = (a0 + a1) / 2, hot = i === hi, gap = .012;
    const pts = [[0, 0], ...arcPts(0, 0, R, a0 + gap, a1 - gap, 9)], g = torn(st, c.g(), 0, 0, hot ? c.acc : NEUTRAL[i % NEUTRAL.length], c.seed + i * 7, {d: rough(pts, {seed: c.seed + i, amp: 3, step: 10})});
    const ox = Math.sin(mid) * (hot ? 38 : 8), oy = -Math.cos(mid) * (hot ? 38 : 8), pct = Math.round(100 * it.value / total) + '%', s = `${it.label} ${pct}`;
    const tg = strip(st, c.g(), s, {size: 32, fill: hot ? C.sun : C.card2, seed: c.seed + i, lift: 1}), hw = tg.w / 2;
    const tx = clamp(cx + Math.sin(mid) * (R + 64 + (hot ? 30 : 0)), c.x0 - 40 + hw, c.x1 + 40 - hw), ty = cy - Math.cos(mid) * (R + 46 + (hot ? 30 : 0));
    return {g, ox, oy, tg, tx, ty, rot: (hash(i, c.seed) - .5) * 3};
  });
  return {seek(t) {
    c.begin(t);
    wedges.forEach((w, i) => { const f0 = 7 + i * 3; c.pop(w.g, f0, cx + w.ox, cy + w.oy, w.rot, {len: 6}); c.pop(w.tg.g, f0 + 3, w.tx, w.ty, i % 2 ? 2.5 : -2.5); });
  }};
}

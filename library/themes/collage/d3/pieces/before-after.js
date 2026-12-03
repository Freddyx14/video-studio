import {chart, torn, tape, strip, handCircle, tagText, num, text, F, C, fmt, clamp, spring} from './_cc.js';

// BEFORE / AFTER on two sheets: a sand sheet tilted one way holds the old figure, a white sheet tilted the other holds the new
// one in the accent, both taped on and counting up. A torn tag between them says how much changed (x-times from 2x, a percent below),
// and the new figure is ringed in marker. Props: title, before {label, value, unit}, after {label, value, unit}, delta (text, else worked out), accent, note, life.
export const meta = {duration: 4.4, live: true};
export const defaults = {title: 'Before and *after*', note: 'Illustrative data', before: {label: 'Before', value: 1200, unit: 'views'}, after: {label: 'After', value: 48000, unit: 'views'}};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, B = props.before ?? defaults.before, A = props.after ?? defaults.after, CW = 410, CH = 620, cy = (c.y0 + c.y1) / 2 - 10;
  const ratio = A.value / Math.max(1, B.value), delta = props.delta ?? (ratio >= 2 ? `x${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}` : `${A.value >= B.value ? '+' : '-'}${Math.abs(Math.round((ratio - 1) * 100))}%`);
  const card = (it, fill, hot, seed) => {
    const g = c.g(); torn(st, g, CW, CH, fill, seed, {lift: 2});
    tape(g, 120, 38, {fill: C.blush}).attr('transform', `translate(0 ${-CH / 2 + 6}) rotate(${hot ? 4 : -5})`);
    const head = strip(st, g, it.label, {size: 36, fill: hot ? C.sun : C.card2, seed: seed + 3, lift: 1}); head.g.attr('transform', `translate(0 ${-CH / 2 + 90})`);
    const val = num(g, 0, 40, '', Math.min(112, 350 / (Math.max(3, fmt(it.value).length) * .66)), {color: hot ? c.acc : C.umber});
    text(g, 0, 118, it.unit ?? '', {font: F.grot, size: 34, weight: 800, anchor: 'middle', color: hot ? C.ink : C.umber});
    return {g, val, it, hot};
  };
  const cb = card(B, C.stone, false, c.seed + 2), ca = card(A, C.card2, true, c.seed + 6), xL = c.cx - 225, xR = c.cx + 225;
  const dt = tagText(st, c.g(), Math.max(190, delta.length * 40 + 70), 100, 62, C.ink, C.card, c.seed + 8, {font: F.head}), ring = handCircle(st, st.root, {cx: xR, cy: cy - 4, w: 300, h: 100}, {seed: c.seed + 5, color: C.ink, pad: 16});
  return {seek(t) {
    const fr = c.begin(t);
    [[cb, xL, -3, 7], [ca, xR, 2.5, 11]].forEach(([k, x, rot, f0]) => { const a = c.pop(k.g, f0, x, cy, rot, {len: 6, drop: 140}); if (a) k.val.text(fmt(k.it.value * clamp((fr - f0 - 3) / 10))); });
    const fd = 24; const a = c.pop(dt.g, fd, c.cx, cy + CH / 2 - 40, -6, {len: 6}); if (a) dt.set(delta);
    ring.seek(fr, 20, 7, c.outF);
  }};
}

import {chart, torn, rough, arcPts, hiOf, NEUTRAL, num, F, C, clamp, text} from './_cc.js';

// SHARES AS A RING of torn arc scraps laid round a hole: the segments spin in clockwise one after another, the key share in
// the accent paper, and a round card scrap in the middle shows that share's percentage counting up. The key sits below as
// swatch scraps with name and figure (no labels crowding the ring).
// Props: title, items [{label, value}] (2-5), highlight (index, the largest by default), accent, note, life.
export const meta = {duration: 4.4, live: true};
export const defaults = {title: 'Who *watches*', note: 'Illustrative data', items: [{label: 'Ages 18-24', value: 41}, {label: 'Ages 25-34', value: 33}, {label: 'Ages 35-44', value: 17}, {label: '45 and up', value: 9}]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, items = (props.items ?? defaults.items).slice(0, 5), total = items.reduce((s, i) => s + i.value, 0) || 1, hi = hiOf(items, props.highlight);
  const cx = c.cx, cy = c.y0 + 275, R = 290, r = 160; let acc0 = 0;
  const segs = items.map((it, i) => {
    const a0 = acc0 / total * Math.PI * 2, a1 = (acc0 += it.value) / total * Math.PI * 2, hot = i === hi, gap = .02;
    const pts = [...arcPts(0, 0, R, a0 + gap, a1 - gap, 8), ...arcPts(0, 0, r, a1 - gap * 1.6, a0 + gap * 1.6, 8)];
    return torn(st, c.g(), 0, 0, hot ? c.acc : NEUTRAL[i % NEUTRAL.length], c.seed + i * 5, {d: rough(pts, {seed: c.seed + i * 3, amp: 2.6, step: 9})});
  });
  const disc = torn(st, c.g(), 0, 0, C.card2, c.seed + 9, {d: rough(arcPts(0, 0, r - 26, 0, Math.PI * 2, 12).slice(0, -1), {seed: c.seed + 2, amp: 3, step: 8}), lift: 2});
  const share = Math.round(100 * items[hi].value / total), big = num(disc, 0, 26, '', 108, {color: c.acc, anchor: 'end'}), pc = num(disc, 0, 26, '%', 52, {color: c.acc, anchor: 'start'});
  text(disc, 0, 76, items[hi].label, {font: F.grot, size: 26, weight: 800, anchor: 'middle', color: C.ink});
  const ky = cy + R + 90, rowH = 66, cols = items.length > 3 ? 2 : 1, key = items.map((it, i) => {
    const g = c.g(), col = cols === 2 ? i % 2 : 0, row = cols === 2 ? Math.floor(i / 2) : i, x = cols === 2 ? c.cx + (col ? 20 : -440) : c.cx - 230, y = ky + row * rowH, hot = i === hi;
    torn(st, g, 46, 46, hot ? c.acc : NEUTRAL[i % NEUTRAL.length], c.seed + 30 + i, {lift: 1}).attr('transform', 'translate(24 0)');
    text(g, 64, 11, `${it.label}  ${Math.round(100 * it.value / total)}%`, {font: F.grot, size: 32, weight: hot ? 900 : 700, color: C.ink});
    return {g, x, y};
  });
  return {seek(t) {
    const fr = c.begin(t);
    segs.forEach((s, i) => c.pop(s, 7 + i * 3, cx, cy, -14, {len: 7}));
    c.pop(disc, 6, cx, cy, -2, {len: 6});
    const txt = String(Math.round(share * clamp((fr - 8) / 9))), w = txt.length * 62 + 44; big.text(txt).attr('x', -w / 2 + txt.length * 62 + 2); pc.attr('x', -w / 2 + txt.length * 62 + 8);
    key.forEach((k, i) => c.pop(k.g, 12 + i * 2, k.x, k.y, 0, {len: 5}));
  }};
}

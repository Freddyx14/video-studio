import {chart, torn, rough, arcPts, strip, num, text, F, C, fmt, clamp, spring} from './_cc.js';

// A PROGRESS GAUGE of paper: a half ring of eight torn arc scraps, a paper needle on a kraft hub that swings from zero with an
// elastic overshoot, scraps turning accent as the needle passes them, and the figure counting under the hub in big type.
// Props: title, value (0..max), max (100), unit (after the figure), label (torn strip under it), accent, note, life.
export const meta = {duration: 4.4, live: true};
export const defaults = {title: 'Goal *progress*', value: 72, max: 100, unit: '%', label: 'Of the monthly goal', note: 'Illustrative data'};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, max = props.max ?? defaults.max, val = clamp((props.value ?? defaults.value) / max), unit = props.unit ?? defaults.unit, N = 8;
  const cx = c.cx, cy = c.y0 + 330, R = 340, r = 225, gap = .035, A = Math.PI * .5;
  const segs = Array.from({length: N}, (_, i) => {
    const a0 = -A + (A * 2) * i / N + gap, a1 = -A + (A * 2) * (i + 1) / N - gap, pts = [...arcPts(0, 0, R, a0, a1, 8), ...arcPts(0, 0, r, a1, a0, 8)], d = rough(pts, {seed: c.seed + i * 3, amp: 2.4, step: 9});
    const dim = torn(st, c.g(), 0, 0, C.fog, c.seed + i + 40, {d}), lit = torn(st, c.g(), 0, 0, c.acc, c.seed + i, {d});
    return {lit, dim, mid: (a0 + a1) / 2};
  });
  const needleG = c.g(), nd = `M-16 0 L0 -${R - 50} L16 0 Z`;
  needleG.append('path').attr('d', nd).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8).attr('stroke-linejoin', 'round').attr('filter', c.pp.lift2);
  needleG.append('path').attr('d', nd).attr('fill', C.ink);
  const hub = torn(st, c.g(), 0, 0, C.clay, c.seed + 8, {d: rough(Array.from({length: 12}, (_, i) => [Math.cos(i / 12 * 6.283) * 50, Math.sin(i / 12 * 6.283) * 50]), {seed: c.seed, amp: 2, step: 10}), lift: 2});
  hub.append('circle').attr('r', 15).attr('fill', c.acc);
  const bigG = c.g(), big = num(bigG, 0, 0, '', 190, {color: c.acc}), ends = [['0', -(R + r) / 2], [fmt(max), (R + r) / 2]].map(([s, dx]) => strip(st, c.g(), s, {size: 30, fill: C.card2, seed: 3 + dx, lift: 1}));
  const lab = strip(st, c.g(), props.label ?? defaults.label, {size: 34, fill: C.sun, seed: c.seed + 12, lift: 1});
  return {seek(t) {
    const fr = c.begin(t), a = spring(fr, 14, 12), p = a ? 1 - a.e : 0, ang = -A + 2 * A * val * p;
    segs.forEach((s, i) => { const f0 = 7 + i, lit = s.mid < ang - .0001 && !!a; c.pop(s.dim, f0, cx, cy, 0, {len: 5}); c.pop(s.lit, f0, cx, cy, 0, {len: 5}); s.lit.attr('display', lit && s.dim.attr('display') !== 'none' ? null : 'none'); });
    c.pop(needleG, 10, cx, cy, ang * 180 / Math.PI, {len: 4, boil: .3}); c.pop(hub, 10, cx, cy, 0, {len: 5});
    const ft = 16, q = clamp((fr - ft) / 14), txt = fmt(val * max * q) + (unit && unit.length <= 2 ? unit : '');
    big.text(txt); c.pop(bigG, ft, cx, cy + 215, 0, {len: 6});
    ends.forEach((e, i) => c.pop(e.g, 12, cx + (i ? 1 : -1) * (R + r) / 2, cy + 52, i ? 3 : -3, {len: 5}));
    c.pop(lab.g, 19, cx, cy + 335, -1.5, {len: 5});
  }};
}

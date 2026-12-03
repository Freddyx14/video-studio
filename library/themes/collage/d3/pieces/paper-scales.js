import {chart, torn, rough, strip, hash, measure, F, C, fmt, clamp, num, spring} from './_cc.js';

// COMPARISON SCALES: a kraft beam on a paper post with a pan of stacked paper hanging from each end. The two piles drop on
// first, then the beam lets go and rocks to the heavier side with a few elastic swings. The heavier pan is the accent paper;
// each pan has its name and a figure counting up under it.
// Props: title, left {label, value}, right {label, value}, unit (after the figures), accent, note, life.
export const meta = {duration: 4.6, live: true};
export const defaults = {title: 'Drafts vs *posted*', unit: '', note: 'Illustrative data', left: {label: 'Rough drafts', value: 3}, right: {label: 'Finished videos', value: 12}};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, A = props.left ?? defaults.left, B = props.right ?? defaults.right, unit = props.unit ?? '', max = Math.max(A.value, B.value, 1);
  const px = c.cx, py = c.y0 + 70, BL = 300, HANG = 260, sign = B.value === A.value ? 0 : B.value > A.value ? 1 : -1, ratio = Math.min(A.value, B.value) / max, target = sign * (6 + 12 * (1 - ratio));
  const post = torn(st, c.g(), 0, 0, C.clay, c.seed + 1, {d: rough([[-22, 0], [22, 0], [30, 560], [-30, 560]], {seed: c.seed + 3, amp: 2.5, step: 12})});
  const foot = torn(st, c.g(), 0, 0, C.mute, c.seed + 2, {d: rough([[-130, 560], [130, 560], [170, 610], [-170, 610]], {seed: c.seed + 4, amp: 2.5, step: 12}), lift: 2});
  const beam = torn(st, c.g(), 2 * BL + 40, 34, C.clay, c.seed + 5, {amp: 2.2, lift: 2});
  const pivot = torn(st, c.g(), 0, 0, C.ink, c.seed + 6, {d: rough(Array.from({length: 10}, (_, i) => [Math.cos(i / 10 * 6.283) * 30, Math.sin(i / 10 * 6.283) * 30]), {seed: 1, amp: 1.5, step: 12})});
  const side = (it, k) => {
    const hot = sign === k, pan = c.g();
    pan.append('path').attr('d', `M-110 0 L110 0 Q96 54 0 58 Q-96 54 -110 0 Z`).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
    pan.append('path').attr('d', `M-110 0 L110 0 Q96 54 0 58 Q-96 54 -110 0 Z`).attr('fill', C.mute);
    const cnt = Math.max(1, Math.round(it.value / max * 6)), sheets = Array.from({length: cnt}, (_, s) => ({g: torn(st, pan, 150, 26, hot ? c.acc : C.card2, c.seed + k * 9 + s), s}));
    const strings = pan.append('path').attr('stroke', C.umber).attr('stroke-width', 4).attr('fill', 'none').attr('d', 'M-96 0 L0 -HANG L96 0'.replace('HANG', HANG));
    const tg = strip(st, c.g(), it.label, {size: Math.max(26, Math.min(34, 300 / Math.max(1, measure(it.label, 100, {font: F.grot, weight: 800}) / 100))), fill: hot ? C.sun : C.card2, seed: c.seed + k, lift: 1}), vg = c.g(), val = num(vg, 0, 0, '', 84, {color: hot ? c.acc : C.ink});
    return {pan, sheets, tg, vg, val, it, k, cnt};
  };
  const sides = [side(A, -1), side(B, 1)];
  return {seek(t) {
    const fr = c.begin(t);
    c.pop(post, 6, px, py + 20, 0, {sy: 1, len: 6}); c.pop(foot, 7, px, py + 20, 0, {len: 6});
    const f0 = 20, a = spring(fr, f0, 12), ang = a ? target * (1 - a.e) : 0, rad = ang * Math.PI / 180;
    c.pop(beam, 9, px, py, ang, {len: 6, boil: .4}); c.pop(pivot, 10, px, py, 0, {len: 5});
    sides.forEach(s => {
      const ex = px + s.k * BL * Math.cos(rad), ey = py + s.k * BL * Math.sin(rad), pyy = ey + HANG;
      c.pop(s.pan, 11 + (s.k > 0 ? 1 : 0), ex, pyy, 0, {drop: 90, len: 6, boil: .5});
      s.sheets.forEach((sh, i) => { const b = spring(fr, 12 + i * 2 + (s.k > 0 ? 1 : 0), 5); if (!b) { sh.g.attr('display', 'none'); return; } sh.g.attr('display', null).attr('transform', `translate(${((hash(i, s.k + 7) - .5) * 16).toFixed(1)} ${(-13 - i * 24 - (b.u < 1 ? (1 - b.u) * 70 : 0)).toFixed(1)}) rotate(${((hash(i, s.k + 3) - .5) * 6 + b.e * 4).toFixed(2)})`); });
      c.pop(s.tg.g, 16, ex, pyy + 105, s.k * 2, {len: 5, exit: true});
      const q = clamp((fr - 22) / 10); s.val.text(fmt(s.it.value * q) + (unit ? (unit.length > 2 ? ' ' : '') + unit : '')); c.pop(s.vg, 17, ex, pyy + 225, 0, {len: 5});
    });
  }};
}

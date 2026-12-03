import {chart, torn, rough, tagText, strip, handCircle, hash, measure, F, C, fmt, clamp, num} from './_cc.js';

// A FUNNEL cut from paper: each stage is a torn trapezoid that narrows into the next, stacked from the widest down, sliding in
// from alternate sides and landing with a wobble. The last stage (where people end up) is the accent paper with its figure
// ringed in marker. Names are torn tags down the left; the figures count up on the scraps. Widths are not to scale.
// Props: title, items [{label, value}] (3-5, widest first), accent, note, life.
export const meta = {duration: 4.4, live: true};
export const defaults = {title: 'From view to *buyer*', note: 'Illustrative data', items: [{label: 'Saw it', value: 12400}, {label: 'Clicked', value: 3100}, {label: 'Signed up', value: 740}, {label: 'Paid', value: 210}]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, items = (props.items ?? defaults.items).slice(0, 5), n = items.length, max = Math.max(...items.map(i => i.value), 1);
  const MAXW = 540, MINW = 170, wOf = v => MINW + (MAXW - MINW) * Math.pow(v / max, .6), H1 = Math.min(150, 760 / n), GAP = 10, fx = c.cx + 150, y0 = c.y0 + 40, fills = [C.stone, C.tile, C.fog, C.clay];
  const rows = items.map((it, i) => {
    const wt = wOf(it.value), wb = i < n - 1 ? wOf(items[i + 1].value) : wt * .8, hot = i === n - 1, y = y0 + i * (H1 + GAP) + H1 / 2;
    const pts = [[-wt / 2, -H1 / 2], [wt / 2, -H1 / 2], [wb / 2, H1 / 2], [-wb / 2, H1 / 2]], g = torn(st, c.g(), 0, 0, hot ? c.acc : fills[i % 4], c.seed + i * 7, {d: rough(pts, {seed: c.seed + i, amp: 3, step: 11})});
    const val = num(g, 0, 18, '', 58, {color: hot ? c.onAcc : C.ink});
    const size = Math.max(26, Math.min(34, 190 / Math.max(1, measure(it.label, 100, {font: F.grot, weight: 800}) / 100))), tg = strip(st, c.g(), it.label, {size, fill: hot ? C.sun : C.card2, seed: c.seed + i, lift: 1});
    return {g, val, y, tg, hot, v: it.value, wt, side: i % 2 ? 1 : -1};
  });
  const last = rows[n - 1], ring = handCircle(st, st.root, {cx: fx, cy: last.y + 6, w: 150, h: 52}, {seed: c.seed + 5, color: C.ink, pad: 20});
  return {seek(t) {
    const fr = c.begin(t);
    rows.forEach((r, i) => {
      const f0 = 7 + i * 4, a = c.pop(r.g, f0, fx, r.y, r.side * 2.5, {drop: 150, len: 6});
      if (a) r.val.text(fmt(r.v * clamp((fr - f0) / 8)));
      c.pop(r.tg.g, f0 + 1, c.x0 + 100, r.y, r.side * -2.5, {len: 5});
    });
    ring.seek(fr, 7 + n * 4 + 2, 7, c.outF);
  }};
}

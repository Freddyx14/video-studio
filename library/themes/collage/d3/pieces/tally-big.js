import {chart, torn, strip, planWord, makeWord, hash, F, C, clamp, text, spring} from './_cc.js';

// A BIG-NUMBER TALLY: the figure is slammed down digit by digit in ransom-note scraps, then the count is scratched under it in
// marker, four strokes and a slash through them in the accent, one stroke per beat of the 12 fps clock. A torn strip names what
// is being counted; a mono line says what one stroke is. Props: value (shown big), tally (strokes, up to 40), label, per, accent, note, life.
export const meta = {duration: 4.6, live: true};
export const defaults = {title: 'The *streak*', value: '30', tally: 30, label: 'Days posted in a row', per: 'One stroke = one day', note: 'Illustrative data'};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, count = Math.max(1, Math.min(40, Math.round(props.tally ?? defaults.tally)));
  const plan = planWord(String(props.value ?? defaults.value), {seed: c.seed + 4, rotMax: 6}), size = Math.min(250, 760 / plan.w100 * 100), big = makeWord(st, st.root, plan, size, {x: c.cx, y: c.y0 + 105, rot: -2, len: 6});
  const GW = 190, GAP = 56, perRow = 3, rows = Math.ceil(count / 5 / perRow), RH = 140, ty0 = c.y0 + 330, marks = [];
  for (let i = 0; i < count; i++) {
    const grp = Math.floor(i / 5), k = i % 5, col = grp % perRow, row = Math.floor(grp / perRow), nInRow = Math.min(perRow, Math.ceil(count / 5) - row * perRow);
    const gx = c.cx - (nInRow * GW + (nInRow - 1) * GAP) / 2 + GW / 2 + col * (GW + GAP), gy = ty0 + row * RH + RH / 2, g = c.g();
    if (k < 4) g.append('path').attr('d', `M0 -52 L${((hash(i, 3) - .5) * 8).toFixed(1)} 52`).attr('stroke', C.ink).attr('stroke-width', 11).attr('stroke-linecap', 'round');
    else g.append('path').attr('d', `M${-GW / 2 - 4} 40 L${GW / 2 + 4} -42`).attr('stroke', c.acc).attr('stroke-width', 11).attr('stroke-linecap', 'round');
    marks.push({g, x: k < 4 ? gx - GW / 2 + 22 + k * 48 : gx, y: gy, k, f0: 15 + i + Math.floor(i / 5)});
  }
  const lab = strip(st, c.g(), props.label ?? defaults.label, {size: 38, fill: C.sun, seed: c.seed + 9, lift: 1}), py = ty0 + rows * RH + 30;
  const per = props.per === false ? null : text(c.g(), c.cx, py + 100, props.per ?? defaults.per, {font: F.mono, size: 28, weight: 500, anchor: 'middle', color: C.umber});
  return {seek(t) {
    const fr = c.begin(t);
    big.seek(fr, 7, {step: 2, outF: c.outF});
    marks.forEach(m => c.pop(m.g, m.f0, m.x, m.y, m.k < 4 ? (hash(m.f0, 2) - .5) * 4 : 0, {len: 3, sy: 1, boil: .5}));
    const lf = 15 + count + Math.ceil(count / 5) + 2; c.pop(lab.g, lf, c.cx, py + 38, -2, {len: 6});
    if (per) { const a = spring(fr, lf + 2, 4); per.attr('display', a && !c.ex ? null : 'none'); }
  }};
}

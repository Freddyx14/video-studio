import {chart, torn, strip, handCircle, text, F, C, hash, clamp, num} from './_cc.js';

// A HEATMAP of paper squares: a grid of torn little squares, darker kraft for more, the single strongest cell in the accent
// paper and ringed in marker. The squares slap down in a diagonal wave; row and column names are torn strips, and a tag at the
// foot names the best cell. Props: title, rows [names], cols [names], values [[...]] (rows x cols), unit (tag text before the cell), accent, note, life.
export const meta = {duration: 4.6, live: true};
export const defaults = {title: 'When they *watch*', note: 'Illustrative data', unit: 'Best slot', rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], cols: ['6a', '9a', '12p', '6p', '9p'],
  values: [[2, 3, 5, 6, 4], [1, 3, 4, 7, 5], [2, 4, 5, 6, 6], [2, 3, 6, 9, 8], [3, 4, 6, 8, 7]]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, rows = props.rows ?? defaults.rows, cols = props.cols ?? defaults.cols, V = props.values ?? defaults.values, R = rows.length, K = cols.length;
  const CELL = Math.min(124, 700 / K - 10), PITCH = CELL + 10, gx0 = c.cx - (K - 1) * PITCH / 2 + 50, gy0 = c.y0 + 80, max = Math.max(...V.flat(), 1);
  let best = [0, 0]; V.forEach((r, i) => r.forEach((v, j) => { if (v > V[best[0]][best[1]]) best = [i, j]; }));
  const lv = [C.stone, C.fog, C.clay];
  const cells = []; V.slice(0, R).forEach((r, i) => r.slice(0, K).forEach((v, j) => {
    const hot = i === best[0] && j === best[1], q = v / max, fill = hot ? c.acc : lv[q < .4 ? 0 : q < .7 ? 1 : 2], g = c.g();
    torn(st, g, CELL, CELL, fill, c.seed + i * 11 + j, {amp: 2.6, lift: 1}); text(g, 0, 10, String(v), {font: F.mono, size: 30, weight: 700, anchor: 'middle', color: hot ? c.onAcc : C.ink});
    cells.push({g, x: gx0 + j * PITCH, y: gy0 + i * PITCH, f0: 7 + Math.round((i + j) * 1.5), rot: (hash(i * 7 + j, c.seed) - .5) * 5, hot});
  }));
  const rl = rows.map((s, i) => ({t: strip(st, c.g(), s, {size: 30, fill: C.card2, seed: c.seed + i, lift: 1}), x: gx0 - (K - 1) / 2 * PITCH - CELL / 2 - 66 + 8, y: gy0 + i * PITCH, i}));
  const cl = cols.map((s, j) => ({t: strip(st, c.g(), s, {size: 30, fill: C.card2, seed: c.seed + 20 + j, lift: 1}), x: gx0 + j * PITCH, y: gy0 - PITCH + 20, j}));
  const hc = cells.find(x => x.hot), ring = handCircle(st, st.root, {cx: hc.x, cy: hc.y, w: CELL - 10, h: CELL - 30}, {seed: c.seed + 3, color: C.ink, pad: 14});
  const bt = strip(st, c.g(), `${props.unit ?? defaults.unit}: ${rows[best[0]]} ${cols[best[1]]}`, {size: 36, fill: C.sun, seed: c.seed + 50, lift: 1});
  return {seek(t) {
    const fr = c.begin(t);
    cells.forEach(k => c.pop(k.g, k.f0, k.x, k.y, k.rot, {len: 5, drop: 60}));
    rl.forEach(r => c.pop(r.t.g, 6 + r.i, gx0 - CELL / 2 - 14 - r.t.w / 2, r.y, -2, {len: 5})); cl.forEach(r => c.pop(r.t.g, 6 + r.j, r.x, gy0 - CELL / 2 - 36, 2, {len: 5}));
    ring.seek(fr, 7 + Math.round((R + K) * 1.5) + 3, 7, c.outF);
    c.pop(bt.g, 7 + Math.round((R + K) * 1.5) + 5, c.cx, gy0 + R * PITCH + 20, -2, {len: 6});
  }};
}

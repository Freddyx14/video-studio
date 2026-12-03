import {chart, torn, tagText, handCircle, planWord, makeWord, hash, F, C, fmt, clamp, num, text, hiOf} from './_cc.js';

// A LEADERBOARD of ransom tiles: ranked rows pop in one after another, each with a square rank scrap (first place in the accent
// paper), the name spelled in mismatched ransom-note letters and a white tag with the figure counting up. First place's figure
// is ringed in marker. Rows are sorted by value. Props: title, items [{label, value}] (3-5), unit, accent, note, life.
export const meta = {duration: 4.6, live: true};
export const defaults = {title: 'Top *creators*', unit: 'K', note: 'Illustrative data', items: [{label: 'Maya', value: 184}, {label: 'Omar', value: 141}, {label: 'Lena', value: 97}, {label: 'Jo', value: 63}]};

export function mount(el, props = defaults) {
  const c = chart(el, props, {title: defaults.title}), st = c.st, items = [...(props.items ?? defaults.items)].sort((a, b) => b.value - a.value).slice(0, 5), n = items.length, unit = props.unit ?? '';
  const RH = Math.min(165, 800 / n), y0 = c.y0 + 40 + RH / 2 - 20, rx = c.x0 + 60, nx = c.cx - 70, vx = c.x1 - 125;
  const rows = items.map((it, i) => {
    const hot = i === 0, y = y0 + i * RH, rank = torn(st, c.g(), 104, 104, hot ? c.acc : C.clay, c.seed + i * 5, {lift: 1});
    num(rank, 0, 28, String(i + 1), 80, {color: hot ? c.onAcc : C.ink});
    const plan = planWord(it.label, {seed: c.seed + i * 7, avoid: hot ? [] : ['teal']}), size = Math.min(70, 360 / plan.w100 * 100), word = makeWord(st, st.root, plan, size, {x: nx, y, rot: (i % 2 ? 1.5 : -1.5), len: 5});
    const tg = tagText(st, c.g(), 210, 84, 44, hot ? C.ink : C.card, hot ? C.card : C.ink, c.seed + 30 + i);
    return {rank, word, tg, y, f0: 8 + i * 4, v: it.value, hot};
  });
  const ring = handCircle(st, st.root, {cx: vx, cy: rows[0].y, w: 210, h: 70}, {seed: c.seed + 6, color: c.acc, pad: 18});
  return {seek(t) {
    const fr = c.begin(t);
    rows.forEach((r, i) => {
      c.pop(r.rank, r.f0, rx, r.y, i % 2 ? 3 : -3, {len: 6, drop: 0});
      r.word.seek(fr, r.f0 + 2, {step: 1, outF: c.outF});
      const a = c.pop(r.tg.g, r.f0 + 4, vx, r.y, r.hot ? -3 : 2, {len: 5});
      if (a) r.tg.set(fmt(r.v * clamp((fr - r.f0 - 4) / 8)) + (unit ? (unit.length > 2 ? ' ' : '') + unit : ''));
    });
    ring.seek(fr, rows[0].f0 + 9, 7, c.outF);
  }};
}

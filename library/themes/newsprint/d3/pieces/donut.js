import {card, grow, sway, put, enter, num, say, rect, dot, slab, scribble, span, ease, measure, C, F} from './_card.js';

// A stamp grid: a loyalty card with one hundred slots, stamped one after another, each share its own run of stamps
// (the one that matters in signal red, the rest ink, umber and fog), so a percent is literally a stamp. At the side
// each share's percentage counts up over its name; the one that matters is ringed with the red marker.
// Props: title, unit, items [{label, value}], highlight (index; the largest by default), note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'Where the *hours* go', unit: 'Illustrative · share of a week', note: 'Illustrative data', index: '04', field: 'paper', clear: false, highlight: null,
  items: [{label: 'Editing', value: 46}, {label: 'Filming', value: 24}, {label: 'Writing', value: 18}, {label: 'Posting', value: 12}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3, items = props.items, total = d3.sum(items, d => d.value) || 1, hi = props.highlight ?? d3.maxIndex(items, d => d.value);
  const raw = items.map(d => 100 * d.value / total), share = raw.map(Math.floor);
  raw.map((v, i) => [v - share[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - d3.sum(share)).forEach(([, i]) => share[i]++);
  let k = 0; const rest = [C.ink, C.mute, C.rule, C.umber, C.blush], colors = items.map((_, i) => i === hi ? ink.hot : rest[k++ % rest.length]);
  const order = [hi, ...items.map((_, i) => i).filter(i => i !== hi)], owner = order.flatMap(i => Array(share[i]).fill(i));
  const side = Math.min(536, pg.y1 - pg.y0), Y = pg.y0 + (pg.y1 - pg.y0 - side) / 2, X = pg.x0, sheet = g.append('g');
  slab(st, sheet, X, Y, side, side, {r: 34});
  const cell = (side - 48) / 10, stamps = owner.map((who, j) => {
    const cx = X + 24 + (j % 10 + .5) * cell, cy = Y + 24 + (Math.floor(j / 10) + .5) * cell;
    dot(sheet, cx, cy, cell * .38, 'none').attr('stroke', C.fog).attr('stroke-width', 3);
    const m = sheet.append('g'); dot(m, cx, cy, cell * .42, colors[who]); dot(m, cx, cy, cell * .26, 'none').attr('stroke', C.card).attr('stroke-width', 2.5).attr('opacity', .7);
    return {m, cx, cy, who};
  });
  const lx = X + side + 40, lw = pg.x1 - lx, rows = Math.min(items.length, 5), lp = Math.min(150, side / rows);
  const legend = order.slice(0, rows).map((i, r) => {
    const hot = i === hi, y = Y + (side - lp * rows) / 2 + r * lp, row = g.append('g'), size = Math.min(hot ? 78 : 58, lp * .56);
    rect(row, lx, y + lp * .5 - 36, 22, 72, colors[i], 11);
    const pct = num(row, lx + 46, y + lp * .5 + 6, '', {size, color: hot ? ink.accent : ink.fg});
    say(row, lx + 46, y + lp * .5 + 44, items[i].label, lw - 46, {size: 30, color: ink.fg, weight: 700});
    const w = measure(`${share[i]}%`, size, {font: F.grot, weight: 900});
    const ring = hot ? scribble(row, lx + 46 + w / 2, y + lp * .5 + 6 - size * .36, w / 2 + 22, size * .58, {color: ink.hot, width: 5}) : null;
    return {i, row, pct, ring, y};
  });
  return {seek(t) {
    pg.seek(t); enter(sheet, t, pg.T - .08, X + side / 2, Y + side / 2, {tilt: 6, from: .75, rest: sway(t, 2, 1.3) * .7});
    stamps.forEach((s, j) => { const q = span(t, pg.T + .12 + j * .0085, .22), e = ease(q), beat = s.who === hi && t > 1.6 ? 1 + .12 * Math.max(0, Math.sin(t * 5 - j * .35)) ** 3 : 1; put(s.m, s.cx, s.cy, {s: (1 + (1 - e) * 1.3) * beat, r: (1 - e) * 60, o: q * 4}); });
    legend.forEach((l, r) => { const at = pg.T + .18 + r * .17; enter(l.row, t, at, lx + lw / 2, l.y + lp / 2, {tilt: 6, dx: 120, dy: 0, seed: r}); l.pct.text(`${Math.round(share[l.i] * grow(t, at, .7))}%`); l.ring?.draw(grow(t, at + .8, .4)); });
  }};
}

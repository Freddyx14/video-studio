import {card, fade, grow, pop, sway, put, enter, fig, say, rect, slab, path, tape, rule, hash, span, ease, C} from './_card.js';

// A year of half-tries on a wall calendar: 52 week squares, a quarter to a row. Each try stamps its few weeks red,
// then a heavy ink cross slams over them and its sticky note below gets struck through and droops. The empty squares
// are the point: a year of switching leaves nothing running.
// Props: title, unit, tries [{label, start (week 0-51), weeks}], rowAt (s, first try), step (s between tries),
// growFor (s a try takes to stamp), quitAt (s after a try starts that the cross lands), note, index, field, clear.
export const meta = {duration: 4.5};
export const defaults = {title: 'Six tries, *one* year', unit: 'Illustrative · one year', note: 'Illustrative', index: '06', field: 'paper', clear: false,
  rowAt: .3, step: .35, growFor: .3, quitAt: .45,
  tries: [0, 9, 18, 27, 36, 45].map((s, i) => ({label: `Try ${i + 1}`, start: s, weeks: 2}))};

const QUARTERS = ['Jan', 'Apr', 'Jul', 'Oct'];

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, pg = card(el, p), {ink, body: g, st} = pg, tries = p.tries, n = tries.length;
  const Y = pg.y0 + 8, LW = 84, cell = (pg.w - LW - 36) / 13, cal = g.append('g'), CH = 4 * cell + 72;
  slab(st, cal, pg.x0, Y, pg.w, CH, {r: 28});
  path(cal, `M${pg.x0} ${Y + 40}V${Y + 28}Q${pg.x0} ${Y} ${pg.x0 + 28} ${Y}H${pg.x1 - 28}Q${pg.x1} ${Y} ${pg.x1} ${Y + 28}V${Y + 40}Z`, {fill: C.ink});
  for (let i = 0; i < 9; i++) rect(cal, pg.x0 + 65 + i * 90, Y - 12, 14, 38, ink.hot, 7);
  const gx = pg.x0 + LW + 10, gy = Y + 54;
  const pos = w => ({x: gx + (w % 13) * cell, y: gy + Math.floor(w / 13) * cell});
  QUARTERS.forEach((q, i) => fig(cal, pg.x0 + 24, gy + i * cell + cell / 2 + 8, q, {size: 24, weight: 700, color: C.umber}));
  for (let w = 0; w < 52; w++) rect(cal, pos(w).x + 3, pos(w).y + 3, cell - 6, cell - 6, C.stone, 9);
  const marks = tries.map(d => {
    const weeks = Array.from({length: Math.max(1, Math.round(d.weeks ?? 2))}, (_, k) => Math.min(51, d.start + k)).map(w => { const q = pos(w), m = cal.append('g'); rect(m, q.x + 2, q.y + 2, cell - 4, cell - 4, ink.hot, 10); return {m, cx: q.x + cell / 2, cy: q.y + cell / 2}; });
    const a = weeks[0], same = weeks.filter(w => w.cy === a.cy), cx = (a.cx + same[same.length - 1].cx) / 2, x = cal.append('g');
    path(x, `M${cx - 28} ${a.cy - 28}L${cx + 28} ${a.cy + 28}M${cx + 28} ${a.cy - 28}L${cx - 28} ${a.cy + 28}`, {stroke: C.ink, width: 12});
    return {weeks, x, cx, cy: a.cy};
  });
  const cols = Math.min(3, n), rowsN = Math.ceil(n / cols), ny = Y + CH + 30, nw = (pg.w - (cols - 1) * 20) / cols, nh = Math.min(116, (pg.y1 - ny - (rowsN - 1) * 18) / rowsN);
  const notes = tries.map((d, i) => {
    const x = pg.x0 + (i % cols) * (nw + 20), y = ny + Math.floor(i / cols) * (nh + 18), t = g.append('g');
    slab(st, t, x, y, nw, nh, {fill: i % 2 ? C.card : C.blush, r: 10}); tape(t, x + nw / 2, y + 1, {w: 80, h: 22, rot: i % 2 ? 6 : -5, color: C.fog});
    say(t, x + nw / 2, y + nh / 2 + 15, d.label, nw - 40, {size: Math.min(42, nh * .42), anchor: 'middle'});
    const strike = rule(t, x + 34, y + nh / 2 + 12, x + nw - 34, y + nh / 2 - 8, {width: 8, color: ink.hot});
    return {t, strike, cx: x + nw / 2, cy: y + nh / 2, rest: (hash(i, 4) - .5) * 4};
  });
  return {seek(t) {
    pg.seek(t); enter(cal, t, pg.T - .1, 500, Y + CH / 2, {tilt: 4, dy: -90, from: .85});
    marks.forEach((m, i) => {
      const at = p.rowAt + i * p.step, quit = at + p.quitAt;
      m.weeks.forEach((w, k) => { const s = at + k * p.growFor / m.weeks.length; put(w.m, w.cx, w.cy, {s: pop(t, s, .35), r: (1 - pop(t, s, .35)) * 30, o: fade(t, s, .06)}); });
      const q = span(t, quit, .22), e = ease(q); put(m.x, m.cx, m.cy, {s: 1 + (1 - e) * 1.8, r: (1 - e) * 40, o: q * 4});
      const note = notes[i], droop = pop(t, quit + .05, .5);
      enter(note.t, t, at - .08, note.cx, note.cy, {tilt: 14, dy: 70, rest: note.rest + droop * (i % 2 ? 3.5 : -3.5) + sway(t, i, 1.8) * .6, seed: i});
      note.strike.draw(grow(t, quit, .22));
    });
  }};
}

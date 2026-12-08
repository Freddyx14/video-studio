import {card, fade, grow, pop, sway, put, enter, fig, say, wrap, dot, slab, path, tape, mix, C, F} from './_card.js';

// Moments as sticky notes slapped on the wall in a zigzag, each with its time in mono and a pin; a red marker string
// runs from pin to pin as the day goes on. The moment that matters (the last by default) is the red note and keeps
// fluttering.
// Props: title, unit, items [{when, label}] (3-5), highlight (index), note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'From idea to *posted*', unit: 'Illustrative · one working day', note: 'Illustrative data', index: '05', field: 'paper', clear: false, highlight: null,
  items: [{when: '09:00', label: 'Record one take'}, {when: '09:20', label: 'Cut the pauses'}, {when: '10:05', label: 'Add the graphics'}, {when: '11:30', label: 'Post the reel'}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, items = props.items, n = items.length, hi = props.highlight ?? n - 1;
  const pitch = (pg.y1 - pg.y0 + 6) / n, h = Math.min(150, pitch - 14), w = 580;
  const pos = items.map((_, i) => { const left = i % 2 === 0; return {x: left ? pg.x0 : pg.x1 - w, y: pg.y0 + i * pitch + 4, px: left ? pg.x0 + w - 34 : pg.x1 - w + 34}; });
  const strings = pos.slice(1).map((b, i) => {
    const a = pos[i], ay = a.y + h / 2, by = b.y + h / 2, far = i % 2 === 0 ? pg.x1 - 70 : pg.x0 + 70;
    const p = path(g, `M${a.px} ${ay}C${far} ${ay} ${far} ${mix(ay, by, .35)} ${b.px} ${by}`, {stroke: ink.hot, width: 8}); const len = p.node().getTotalLength(); p.attr('stroke-dasharray', `${len} ${len}`); return {p, len};
  });
  const notes = items.map((d, i) => {
    const {x, y, px} = pos[i], hot = i === hi, left = i % 2 === 0, note = g.append('g'), fg = hot ? C.card : C.ink;
    slab(st, note, x, y, w, h, {fill: hot ? ink.hot : i % 2 ? C.card : C.blush, r: 12});
    tape(note, x + w / 2, y + 2, {w: 130, h: 30, rot: left ? -4 : 5, color: hot ? C.paper : C.fog, opacity: .8});
    const tx = left ? x + 28 : x + 76, room = w - 112, tall = h >= 128;
    fig(note, tx, y + (tall ? 50 : 40), d.when, {size: tall ? 30 : 26, weight: 700, color: hot ? C.card : ink.hot});
    let z = Math.min(46, h * .34), rows = wrap(d.label, z, room, {font: F.grot, weight: 800});
    if (rows.length > 1) { z = Math.min(34, (h - 56) / 2.1); rows = wrap(d.label, z, room, {font: F.grot, weight: 800}).slice(0, 2); }
    rows.forEach((r, k) => say(note, tx, rows.length > 1 ? y + (tall ? 58 : 46) + (k + 1) * z * 1.04 : y + h - 32, r, room, {size: z, color: fg}));
    const pin = g.append('g'); dot(pin, px, y + h / 2, 21, C.ink); dot(pin, px - 6, y + h / 2 - 6, 6, C.paper);
    return {note, pin, hot, cx: x + w / 2, cy: y + h / 2, px, py: y + h / 2, rest: left ? -1.8 : 1.6};
  });
  return {seek(t) {
    pg.seek(t);
    notes.forEach((s, i) => {
      const at = pg.T + i * .26;
      enter(s.note, t, at, s.cx, s.cy, {tilt: 13, dy: -70, from: .6, rest: s.rest + sway(t, i, s.hot ? 4 : 1.6) * (s.hot ? 1 : .45), seed: i});
      put(s.pin, s.px, s.py, {s: pop(t, at + .12), o: fade(t, at + .12, .08)});
      if (i) { const {p, len} = strings[i - 1]; p.attr('stroke-dashoffset', len * (1 - grow(t, at - .16, .3))).attr('opacity', t > at - .16 ? 1 : 0); }
    });
  }};
}

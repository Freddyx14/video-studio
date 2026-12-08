import {card, flick, mono, cut, monoW, monoFit, box, frame, stroke, typeIn, blink, span, C} from './_card.js';

// A boot log: a signal bus runs down the screen and a pulse travels it; at each node a "[09:00]" log line types
// itself and reports [ ok ]. The moment that matters (the last by default) arrives as a lime inverted line with a
// blinking block cursor. Props: title, unit, items [{when, label}] (3-5), highlight (index), note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'From idea to *posted*', unit: 'tail -f workday.log', note: 'Illustrative data · one working day', index: '05', field: 'paper', clear: false, highlight: null,
  items: [{when: '09:00', label: 'Record one take'}, {when: '09:20', label: 'Cut the pauses'}, {when: '10:05', label: 'Add the graphics'}, {when: '11:30', label: 'Post the reel'}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g} = pg, items = props.items, n = items.length, hi = props.highlight ?? n - 1;
  const top = pg.y0 + 10, pitch = Math.min(150, (pg.y1 - top) / n), h = pitch - 16, bus = pg.x0 + 20, x = pg.x0 + 70;
  const y0 = top + h / 2, y1 = top + (n - 1) * pitch + h / 2;
  stroke(g, `M${bus} ${y0}V${y1}`, ink.faint, 4);
  const live = stroke(g, '', ink.accent, 4), pulse = box(g, bus - 5, y0, 10, 26, ink.fg, 0);
  const rows = items.map((d, i) => {
    const hot = i === hi, y = top + i * pitch, cy = y + h / 2, grp = g.append('g'), w = pg.x1 - x;
    box(grp, x, y, w, h, hot ? ink.accent : ink.faint, hot ? 1 : .4); if (!hot) frame(grp, x, y, w, h, ink.line, 2);
    stroke(grp, `M${bus} ${cy}H${x}`, ink.accent, 3);
    const node = frame(g, bus - 13, cy - 13, 26, 26, ink.accent, 4).attr('fill', ink.bg);
    mono(grp, x + 22, y + 38, `[${d.when}]`, {size: 28, weight: 700, color: hot ? C.night : ink.accent});
    const ok = mono(grp, pg.x1 - 20, y + 38, '', {size: 26, weight: 700, anchor: 'end', color: hot ? C.night : ink.sub});
    const s = d.label.toLowerCase(), ls = monoFit(s, w - 80, Math.min(40, h * .34), 28), label = cut(s, w - 80, ls, hot ? 700 : 500);
    const msg = mono(grp, x + 22, y + h - 22, '', {size: ls, weight: hot ? 700 : 500, color: hot ? C.night : ink.fg});
    const cur = hot ? box(grp, x + 32 + monoW(label, ls, 700), y + h - 22 - ls * .8, ls * .5, ls * .95, C.night, 0) : null;
    return {grp, node, ok, msg, label, cur, at: pg.T + i * .24};
  });
  return {seek(t) {
    pg.seek(t);
    const q = span(t, pg.T, (n - 1) * .24 + .1), yy = y0 + (y1 - y0) * q;
    live.attr('d', q > 0 ? `M${bus} ${y0}V${yy}` : '');
    pulse.attr('y', (q < 1 ? yy : y0 + ((t * .7) % 1) * (y1 - y0)) - 13).attr('opacity', t > pg.T ? .9 : 0);
    rows.forEach(r => {
      r.grp.attr('opacity', flick(t, r.at)); r.node.attr('opacity', t >= r.at ? 1 : .35).attr('fill', t >= r.at + .1 ? ink.accent : ink.bg);
      const p = typeIn(r.msg, r.label, t, r.at + .08, .32);
      r.ok.text(t < r.at + .42 ? ['[ |  ]', '[ /  ]', '[ -  ]', '[ \\  ]'][Math.floor(t * 16) % 4] : '[ ok ]');
      r.cur?.attr('opacity', p >= 1 ? blink(t, 1.6) : 0);
    });
  }};
}

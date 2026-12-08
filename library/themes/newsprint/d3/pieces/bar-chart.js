import {card, fade, grow, pop, sway, put, enter, fmt, decimalsOf, num, say, path, ticketPath, rule, scribble, hash, span, C} from './_card.js';

// Ticket stacks: every item is a pile of tear-off tickets that drop in one at a time, the pile as tall as the figure.
// The pile that matters is signal red, its figure bigger and ringed with a red marker; the others are ink. Figures
// ride on top of the piles and count up as the tickets land; names sit under the counter line.
// Props: title, unit, items [{label, value}], highlight (index; the largest by default), decimals, prefix, suffix,
// note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'Reach by *format*', unit: 'Illustrative · thousand views', note: 'Illustrative data', index: '01', field: 'paper', clear: false, highlight: null, prefix: '', suffix: '',
  items: [{label: 'Photo', value: 18}, {label: 'Carousel', value: 34}, {label: 'Story', value: 26}, {label: 'Reel', value: 72}, {label: 'Live', value: 41}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g} = pg, d3 = window.d3, items = props.items, n = items.length, p = {...props, decimals: decimalsOf(items.map(d => d.value), props)};
  const hi = props.highlight ?? d3.maxIndex(items, d => d.value), base = pg.y1 - 62, top = pg.y0 + 130, col = pg.w / n, w = Math.min(158, col - 18), max = d3.max(items, d => d.value) || 1;
  const th = Math.max(24, Math.min(36, (base - top) / 12)), most = Math.floor((base - top) / th);
  const piles = items.map((d, i) => {
    const hot = i === hi, cx = pg.x0 + (i + .5) * col, count = Math.max(d.value > 0 ? 1 : 0, Math.round(most * d.value / max));
    const tickets = Array.from({length: count}, (_, k) => {
      const y = base - (k + 1) * th, tg = g.append('g'), x = cx - w / 2 + (hash(k, i) - .5) * 12;
      path(tg, ticketPath(x, y + 2, w, th - 3, {r: 7, n: 7}), {fill: hot ? ink.hot : C.ink}).style('filter', `drop-shadow(0 3px 3px color-mix(in srgb, ${C.ink} 28%, transparent))`);
      path(tg, `M${x + w * .24} ${y + 6}V${y + th - 5}M${x + w * .76} ${y + 6}V${y + th - 5}`, {stroke: C.paper, width: 2.5, dash: '3 5', opacity: .65});
      path(tg, `M${x + w * .37} ${y + th / 2 + .5}h${w * .26}`, {stroke: C.paper, width: 4, opacity: .35});
      return {tg, cx: x + w / 2, cy: y + th / 2, tilt: (hash(k, i + 9) - .5) * 4};
    });
    const peak = base - count * th, val = g.append('g'), size = hot ? Math.min(80, col * .5) : Math.min(46, col * .34);
    const v = num(val, cx, peak - (hot ? 32 : 18), '', {size, anchor: 'middle', color: hot ? ink.accent : ink.fg});
    const ring = hot ? scribble(val, cx, peak - 32 - size * .36, Math.min(col * .55, size * 1.1), size * .64, {color: ink.hot, width: 6}) : null;
    const name = say(g, cx, base + 50, d.label, col - 12, {size: 32, anchor: 'middle', color: hot ? ink.accent : ink.fg});
    return {d, i, hot, cx, tickets, val, v, ring, name, peak, at: pg.T + .04 + i * .07};
  });
  const floor = rule(g, pg.x0, base + 6, pg.x1, base + 6, {width: 6, color: ink.fg});
  return {seek(t) {
    pg.seek(t); floor.draw(grow(t, pg.T - .1, .35));
    piles.forEach(b => {
      const step = .55 / Math.max(1, most);
      b.tickets.forEach((k, j) => { const q = span(t, b.at + j * step, .38), e = pop(t, b.at + j * step, .38), last = j === b.tickets.length - 1; put(k.tg, k.cx, k.cy, {r: k.tilt + (1 - e) * (j % 2 ? 16 : -16) + (last ? sway(t, b.i, 3) * 1.6 : 0), dy: -(1 - e) * 150, o: q * 5}); });
      const end = b.at + b.tickets.length * step, q = grow(t, b.at, end - b.at + .15);
      b.v.text(fmt(b.d.value * q, p));
      enter(b.val, t, b.at + .08, b.cx, b.peak - 40, {tilt: 9, dy: 40, seed: b.i, rest: sway(t, b.i, 2.4) * (b.hot ? 2 : 1)});
      b.ring?.draw(grow(t, end + .12, .4));
      b.name.attr('opacity', fade(t, b.at + .05));
    });
  }};
}

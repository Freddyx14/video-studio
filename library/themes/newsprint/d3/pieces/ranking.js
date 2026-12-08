import {card, grow, fade, pop, sway, put, fmt, decimalsOf, num, say, rect, dot, slab, pill, span, measure, C, F} from './_card.js';

// A lock-screen stack: each ranked item is a notification that drops onto the screen, its rank on a square app icon,
// the name in the heavy grotesque, the figure at the right and a progress pill to scale underneath. The leader's
// card carries the red icon, a red unread badge and keeps buzzing.
// Props: title, unit, items [{label, value}] (sorted as given, 3-5), highlight (index, 0 by default), decimals,
// prefix, suffix, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'The *top* five hooks', unit: 'Illustrative · average watch time, seconds', note: 'Illustrative data', index: '06', field: 'paper', clear: false, highlight: 0, prefix: '', suffix: ' s',
  items: [{label: 'A question', value: 21.4}, {label: 'A bold claim', value: 17.9}, {label: 'A number', value: 15.2}, {label: 'A story', value: 11.6}, {label: 'A greeting', value: 6.3}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3, items = props.items, n = items.length, p = {...props, decimals: decimalsOf(items.map(d => d.value), props)};
  const pitch = Math.min(150, (pg.y1 - pg.y0 + 14) / n), h = pitch - 14, max = d3.max(items, d => d.value) || 1;
  const figW = Math.max(...items.map(d => measure(fmt(d.value, p), 46, {font: F.grot, weight: 900}))) + 10;
  const rows = items.map((d, i) => {
    const hot = i === (props.highlight ?? 0), y = pg.y0 + i * pitch, row = g.append('g'), x = pg.x0 + (hot ? 0 : 16), w = pg.w - (hot ? 0 : 32), s = h - 32;
    slab(st, row, x, y, w, h, {r: 30});
    rect(row, x + 18, y + 16, s, s, hot ? ink.hot : C.ink, 20); num(row, x + 18 + s / 2, y + 16 + s / 2 + s * .22, String(i + 1), {size: s * .6, anchor: 'middle', color: C.card});
    const nx = x + s + 40, room = w - s - 40 - figW - 52;
    say(row, nx, y + h * .47, d.label, room, {size: Math.min(42, h * .37)});
    const bar = pill(row, nx, y + h - 38, room, 18, {color: hot ? ink.hot : C.ink});
    const value = num(row, x + w - 28, y + h / 2 + 17, '', {size: 46, anchor: 'end', color: hot ? ink.hot : C.ink});
    const badge = hot ? row.append('g') : null;
    if (badge) { dot(badge, x + 20 + s, y + 18, 19, ink.hot).attr('stroke', C.card).attr('stroke-width', 5); num(badge, x + 20 + s, y + 27, '1', {size: 25, anchor: 'middle', color: C.card}); }
    return {d, row, bar, value, badge, hot, i, cx: x + w / 2, cy: y + h / 2, bx: x + 20 + s, by: y + 18};
  });
  return {seek(t) {
    pg.seek(t);
    rows.forEach(r => {
      const at = pg.T + (n - 1 - r.i) * .09, q = span(t, at, .45), e = pop(t, at, .45), buzz = r.hot && t > 1.4 && (t - 1.4) % 1.3 < .35 ? Math.sin(t * 55) * 1.1 : 0;
      put(r.row, r.cx, r.cy, {s: .8 + .2 * e, r: (1 - e) * (r.i % 2 ? 5 : -5) + buzz, dy: -(1 - e) * 220, dx: sway(t, r.i, 1.6) * 3, o: q * 5});
      const f = grow(t, at + .18, .55); r.bar.set(r.d.value / max * f); r.value.text(fmt(r.d.value * f, p));
      if (r.badge) put(r.badge, r.bx, r.by, {s: pop(t, at + .6) * (1 + .08 * Math.max(0, sway(t, 0, 7))), o: fade(t, at + .6, .1)});
    });
  }};
}

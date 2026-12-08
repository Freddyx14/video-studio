import {card, grow, flick, mono, cut, monoW, ticks, ring, stroke, box, brackets} from './_card.js';

// A ring gauge of tick marks: ninety ticks light one after another round the dial, each share in its own band; the
// share that matters has longer lime ticks and an arc, its percentage in the middle. A channel table under the dial
// reads each band by its swatch, and an outer scale keeps turning.
// Props: title, unit, items [{label, value}], highlight (index; the largest by default), note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'Where the *hours* go', unit: 'du --week --share', note: 'Illustrative data · share of a week', index: '04', field: 'paper', clear: false, highlight: null,
  items: [{label: 'Editing', value: 46}, {label: 'Filming', value: 24}, {label: 'Writing', value: 18}, {label: 'Posting', value: 12}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, items = props.items, total = items.reduce((s, d) => s + d.value, 0) || 1, hi = props.highlight ?? items.findIndex(d => d.value === Math.max(...items.map(e => e.value)));
  const rows = Math.ceil(items.length / 2), pitch = 62, listTop = pg.y1 - rows * pitch, cx = 500, cy = (pg.y0 + listTop) / 2, R = Math.min(214, (listTop - pg.y0) / 2 - 28), N = 90;
  const rest = [ink.fg, ink.sub, ink.mute, ink.line]; let k = 0; const cols = items.map((_, i) => i === hi ? ink.accent : rest[k++ % rest.length]);
  let acc = 0; const bounds = items.map(d => { const a = acc; acc += d.value / total; return [a, acc]; });
  const owner = share => Math.max(0, bounds.findIndex(([a, b]) => share >= a && share < b));
  const outer = ticks(g, cx, cy, R + 18, R + 25, 60, {width: 2, color: ink.line});
  const dial = ticks(g, cx, cy, R - 46, R - 12, N, {width: 7});
  ring(g, cx, cy, R - 60, ink.faint, 2); const arcs = stroke(g, '', ink.accent, 4).attr('filter', st.url('glow'));
  const [h0, h1] = bounds[hi] ?? [0, 0], arc = (a, b, r) => { const p = s => [cx + Math.sin(s * Math.PI * 2) * r, cy - Math.cos(s * Math.PI * 2) * r]; const A = p(a), B = p(Math.min(b, a + .999)); return `M${A[0]} ${A[1]}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${B[0]} ${B[1]}`; };
  const share = Math.round(100 * items[hi].value / total), bs = Math.min(96, (R - 64) * .78), big = mono(g, cx, cy + bs * .22, '', {size: bs, weight: 700, anchor: 'middle', color: ink.accent});
  const bigName = mono(g, cx, cy + bs * .22 + 38, cut(items[hi].label.toLowerCase(), (R - 70) * 1.5, 26), {size: 26, anchor: 'middle', color: ink.fg});
  const colW = pg.w / 2;
  const list = items.map((d, i) => {
    const x = pg.x0 + (i % 2) * (colW + 6), y = listTop + Math.floor(i / 2) * pitch, row = g.append('g'), w = colW - 6;
    box(row, x, y + 8, w, pitch - 10, ink.faint, .45); box(row, x, y + 8, 12, pitch - 10, cols[i]); if (i === hi) brackets(row, x, y + 8, w, pitch - 10, {len: 14, width: 3, gap: 3});
    const pct = mono(row, x + w - 14, y + 48, '', {size: 32, weight: 700, anchor: 'end', color: i === hi ? ink.accent : ink.fg});
    mono(row, x + 28, y + 47, cut(d.label.toLowerCase(), w - 28 - monoW('100%', 32, 700) - 36, 28), {size: 28, color: i === hi ? ink.accent : ink.fg});
    return {row, pct, v: Math.round(100 * d.value / total)};
  });
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1));
    const q = grow(t, pg.T, .8), run = Math.floor(t * 22) % N;
    dial.set((i, s) => { const o = owner(s), on = s <= q; return {color: !on ? ink.faint : s > q - 1 / N && q < .99 ? ink.fg : cols[o], out: on && o === hi ? 14 * grow(t, pg.T + .55, .3) : 0, opacity: q >= .99 && i === run ? .35 : 1}; });
    outer.g.attr('transform', `rotate(${(t * 9).toFixed(2)} ${cx} ${cy})`);
    const a = grow(t, pg.T + .6, .35); arcs.attr('d', a > 0 ? arc(h0, h0 + (h1 - h0) * a, R + 10) : '');
    big.text(`${Math.round(share * q)}%`).attr('opacity', flick(t, pg.T)); bigName.attr('opacity', flick(t, pg.T + .5));
    list.forEach((l, i) => { const at = pg.T + .15 + .6 * bounds[i][0]; l.row.attr('opacity', flick(t, at)); l.pct.text(`${Math.round(l.v * grow(t, at, .35))}%`); });
  }};
}

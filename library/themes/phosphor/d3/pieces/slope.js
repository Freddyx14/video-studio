import {card, grow, flick, fmt, decimalsOf, mono, cut, monoW, box, frame, stroke, chip, mix, span} from './_card.js';

// Calibration rails: one ruled rail per item. A hollow marker drops on the old reading, a solid marker steps along the
// rail leaving lit chevrons, locks on the new reading and a [ delta ] chip flickers on. The item that matters is lime.
// Props: title, unit, from, to (column headings), items [{label, a, b}], highlight (index; the biggest rise by
// default), decimals, prefix, suffix, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'What *changed* after the edit', unit: 'diff --retention raw edited', note: 'Illustrative data · percent watched to the end', index: '07', field: 'paper', clear: false, highlight: null, from: 'Raw', to: 'Edited', prefix: '', suffix: '%',
  items: [{label: 'Reels', a: 22, b: 61}, {label: 'Stories', a: 35, b: 44}, {label: 'Lives', a: 48, b: 39}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, items = props.items, p = {...props, decimals: decimalsOf(items.flatMap(d => [d.a, d.b]), props)};
  const n = items.length, rises = items.map(d => d.b - d.a), hi = props.highlight ?? rises.indexOf(Math.max(...rises)), all = items.flatMap(d => [d.a, d.b]);
  const lo = Math.min(0, ...all), max = Math.max(...all) * 1.08 || 1, xa = pg.x0 + 40, xb = pg.x1 - 40, x = v => xa + (xb - xa) * (v - lo) / (max - lo);
  const head = mono(g, pg.x0, pg.y0 + 34, `□ ${props.from.toLowerCase()}`, {size: 30, color: ink.sub}), head2 = mono(g, pg.x0 + monoW(props.from, 30) + 100, pg.y0 + 34, `■ ${props.to.toLowerCase()}`, {size: 30, color: ink.fg});
  const top = pg.y0 + 62, pitch = Math.min(200, (pg.y1 - top) / n);
  const rows = items.map((d, i) => {
    const hot = i === hi, col = hot ? ink.accent : ink.fg, y = top + i * pitch, ry = y + pitch * .72, row = g.append('g');
    const delta = `${d.b >= d.a ? '+' : '-'}${fmt(Math.abs(d.b - d.a), {decimals: p.decimals})}`;
    mono(row, pg.x0, y + pitch * .28, cut(d.label.toLowerCase(), 360, 38, 700), {size: 38, weight: 700, color: col});
    const chipW = monoW(`[ ${delta} ]`, 30, 700) + 34, cp = chip(st, row, pg.x1 - chipW / 2, y + pitch * .21, delta, {size: 30, color: hot ? ink.accent : ink.sub, filled: hot});
    const read = mono(row, pg.x1 - chipW - 24, y + pitch * .28, '', {size: 40, weight: 700, anchor: 'end', color: col});
    stroke(row, `M${pg.x0} ${ry}H${pg.x1}`, ink.line, 2);
    let d0 = ''; for (let k = 0; k <= 54; k++) d0 += `M${pg.x0 + pg.w * k / 54} ${ry + 14}v${k % 6 ? 7 : 14}`; stroke(row, d0, ink.line, 1.5);
    const dir = d.b >= d.a ? 1 : -1, dist = Math.abs(x(d.b) - x(d.a)), m = Math.max(0, Math.floor((dist - 36) / 22));
    const chev = Array.from({length: m}, (_, k) => { const cx = x(d.a) + dir * (24 + k * 22); return stroke(row, `M${cx - dir * 5} ${ry - 11}L${cx + dir * 6} ${ry}L${cx - dir * 5} ${ry + 11}`, col, 4); });
    const A = frame(row, x(d.a) - 11, ry - 20, 22, 40, ink.sub, 3).attr('fill', ink.bg), B = box(row, 0, ry - 22, 18, 44, col);
    const av = mono(row, x(d.a), ry - 28, fmt(d.a, p), {size: 26, anchor: 'middle', color: ink.sub});
    return {d, row, cp, read, chev, A, B, av, at: pg.T + i * .16};
  });
  return {seek(t) {
    pg.seek(t); head.attr('opacity', flick(t, pg.T)); head2.attr('opacity', flick(t, pg.T + .15));
    rows.forEach(r => {
      const q = grow(t, r.at + .18, .55), v = mix(r.d.a, r.d.b, q);
      r.row.attr('opacity', flick(t, r.at)); r.A.attr('opacity', flick(t, r.at + .08)); r.av.attr('opacity', flick(t, r.at + .12));
      r.B.attr('x', x(v) - 9).attr('opacity', t >= r.at + .18 ? 1 : 0);
      const run = Math.floor(t * 9) % (r.chev.length + 4);
      r.chev.forEach((c, k) => c.attr('opacity', (k + 1) / (r.chev.length + .5) <= q ? (q >= .99 && k === run ? 1 : .5) : 0));
      r.read.text(fmt(v, p)).attr('opacity', flick(t, r.at + .16)); r.cp.set(span(t, r.at + .65, .3));
    });
  }};
}

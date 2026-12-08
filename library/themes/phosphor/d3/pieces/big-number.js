import {card, grow, flick, count, mono, cut, monoFit, meter, stroke, frame, brackets, lines, wrap, fit, decode, typeIn, span} from './_card.js';

// A command's answer: the query is typed, one huge mono figure decodes and counts up inside a bracketed readout, a
// segmented progress meter fills to [ 100% ], then the line that says what it is types itself (one *key* word) over a
// "//" comment. Props: unit (the command), value (number or string with digits, e.g. "2,400" or "4.5"), prefix,
// suffix, line, caption, note, index, field, clear. (No `title`: the figure is the headline.)
export const meta = {duration: 4};
export const defaults = {unit: 'count hours --saved --monthly', value: '2,400', prefix: '', suffix: '', line: 'hours saved, *every* month', caption: 'Across the whole team', note: 'Illustrative data', index: '03', field: 'paper', clear: false};

export function mount(el, props = defaults) {
  const pg = card(el, {...props, title: ''}), {ink, body: g, st} = pg, full = `${props.prefix ?? ''}${props.value}${props.suffix ?? ''}`;
  const size = monoFit(full, pg.w - 90, 300, 90, 700), bx = pg.x0, by = 166, bh = 330, base = by + bh / 2 + size * .35;
  frame(g, bx, by, pg.w, bh, ink.faint, 2); const br = brackets(g, bx, by, pg.w, bh, {len: 40, gap: 6});
  let sc = ''; for (let i = 0; i <= 54; i++) sc += `M${bx + 16 * i} ${by + bh - (i % 6 ? 10 : 20)}V${by + bh}`; stroke(g, sc, ink.line, 1.5);
  const big = mono(g, 500, base, '', {size, weight: 700, anchor: 'middle', color: ink.accent}).attr('filter', st.url('glow'));
  const bar = meter(g, bx, by + bh + 36, pg.w - 160, 34, 32), pct = mono(g, pg.x1, by + bh + 64, '', {size: 32, weight: 700, anchor: 'end', color: ink.accent});
  const one = fit(props.line ?? '', pg.w - 40, 84), ls = one < 60 ? 68 : one, arr = wrap(props.line ?? '', ls, pg.w - 40).slice(0, 2);
  const say = lines(st, g, arr, pg.x0, by + bh + 114, ls, {color: ink.fg, accent: ink.accent});
  const capY = Math.min(pg.y1 - 8, say.bottom + 52), capText = props.caption ? `// ${props.caption.toLowerCase()}` : '', cs = monoFit(capText, pg.w, 30), cap = mono(g, pg.x0, capY, '', {size: cs, color: ink.sub});
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, .12));
    const q = grow(t, .18, .75), lock = span(t, .18, .75), now = `${props.prefix ?? ''}${count(props.value, q)}${props.suffix ?? ''}`;
    big.text(lock < .45 ? decode(full, lock * .8, t, 3) : lock < 1 ? now : full).attr('opacity', flick(t, .16) * (t > 2.4 && t < 2.45 ? .4 : 1));
    br.set(bx - (1 - grow(t, .12, .4)) * 40, by, pg.w + (1 - grow(t, .12, .4)) * 80, bh);
    bar.set(q, {moving: q < .98}); pct.text(`[${String(Math.round(q * 100)).padStart(3, ' ')}%]`).attr('opacity', flick(t, .2));
    if (q >= .98) bar.cells[Math.floor(t * 18) % bar.n].attr('fill', ink.fg);
    say.seek(t, .6, null, .2, .4); typeIn(cap, cut(capText, pg.w, cs), t, 1.1, .4);
  }};
}

import {card, grow, flick, count, mono, cut, monoFit, ticks, ring, stroke, chip, span} from './_card.js';

// Two ring gauges side by side: each dial's ticks light in steps to its share of the larger value while the figure in
// the middle counts up; the winner burns lime, target marks turn round it and a [ badge ] chip locks on. Built to
// read as a punchline in under a second (0 against 12).
// Props: title, unit, a {label, value, suffix, prefix}, b {...}, winner ('a' | 'b' | null), badge (word on the
// winner, '' for none), bars (false lights both dials fully instead of to scale; so do two different suffixes), note,
// index, field, clear.
export const meta = {duration: 3.5};
export const defaults = {title: 'Edits made *by hand*', unit: 'compare --edits this_reel', note: 'Illustrative data', index: '10', field: 'paper', clear: false, winner: null, badge: 'Winner',
  a: {label: 'By hand', value: 0, suffix: ''}, b: {label: 'With the tool', value: 12, suffix: ''}};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, sides = [props.a, props.b], val = d => parseFloat(String(d.value).replace(/,/g, '')) || 0, max = Math.max(val(props.a), val(props.b)) || 1;
  const win = props.winner === 'a' ? 0 : props.winner === 'b' ? 1 : val(props.b) >= val(props.a) ? 1 : 0, scale = props.bars !== false && (props.a.suffix ?? '') === (props.b.suffix ?? '');
  const R = 178, cy = (pg.y0 + pg.y1) / 2 - 24, full = d => `${d.prefix ?? ''}${d.value}${d.suffix ?? ''}`, size = Math.min(...sides.map(d => monoFit(full(d), 230, 146, 36, 700)));
  stroke(g, `M500 ${cy - R + 20}V${cy + R + 90}`, ink.line, 2).attr('stroke-dasharray', '4 10'); const vs = chip(st, g, 500, cy - R - 14, 'vs', {size: 26, color: ink.sub});
  const cols = sides.map((d, i) => {
    const cx = i ? 718 : 282, hot = i === win, col = hot ? ink.accent : ink.fg, grp = g.append('g');
    ring(grp, cx, cy, R - 52, ink.faint, 2); const outer = ticks(grp, cx, cy, R + 12, R + 18, 48, {width: 2, color: hot ? ink.accent : ink.line});
    const dial = ticks(grp, cx, cy, R - 38, R, 40, {width: 10});
    const aim = hot ? stroke(grp, `M${cx} ${cy - R - 32}v18M${cx} ${cy + R + 14}v18M${cx - R - 32} ${cy}h18M${cx + R + 14} ${cy}h18`, ink.accent, 5) : null;
    const big = mono(grp, cx, cy + size * .34, '', {size, weight: 700, anchor: 'middle', color: col}); if (hot) big.attr('filter', st.url('glow'));
    mono(grp, cx, cy + R + 76, cut(d.label.toLowerCase(), 400, 32, 700), {size: 32, weight: 700, anchor: 'middle', color: col});
    const badge = hot && props.badge ? chip(st, grp, cx, cy + R + 134, props.badge, {size: 32, filled: true}) : null;
    return {d, hot, grp, outer, dial, aim, big, badge, cx, share: scale ? val(d) / max : 1};
  });
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1)); vs.set(span(t, pg.T + .1, .3));
    cols.forEach((c, i) => {
      const at = pg.T + i * .14, q = grow(t, at, .6);
      c.grp.attr('opacity', flick(t, at));
      c.dial.set((j, s) => { const on = s <= c.share * q + 1e-6; return {color: on ? (c.hot ? ink.accent : ink.fg) : ink.faint, opacity: c.hot && q >= .99 && Math.floor(t * 20) % 40 === j ? .3 : 1}; });
      c.big.text(`${c.d.prefix ?? ''}${count(c.d.value, q)}${c.d.suffix ?? ''}`);
      c.outer.g.attr('transform', `rotate(${((i ? 1 : -1) * t * 8).toFixed(2)} ${c.cx} ${cy})`);
      c.aim?.attr('opacity', flick(t, at + .6)).attr('transform', `rotate(${(45 * (1 - grow(t, at + .6, .4)) + (t > at + 1 ? Math.floor((t - at - 1) * 1.5) * 90 : 0)).toFixed(1)} ${c.cx} ${cy})`);
      c.badge?.set(span(t, at + .75, .3));
    });
  }};
}

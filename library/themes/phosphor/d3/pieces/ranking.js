import {card, grow, flick, fmt, decimalsOf, mono, cut, monoW, ring, ticks, stroke, dot, box, reticle, span, clamp, C} from './_card.js';

// A radar sweep: a lime beam circles a ringed scope; each time it passes a bearing, a numbered blip lights at a
// radius to scale with its value. The target list under the scope fills as each is detected; the leader is lime and
// a reticle locks on its blip. Props: title, unit, items [{label, value}] (sorted as given, 3-5), highlight (index,
// 0 by default), decimals, prefix, suffix, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'The *top* five hooks', unit: 'radar --hooks --sort watch', note: 'Illustrative data · average watch time', index: '06', field: 'paper', clear: false, highlight: 0, prefix: '', suffix: ' s',
  items: [{label: 'A question', value: 21.4}, {label: 'A bold claim', value: 17.9}, {label: 'A number', value: 15.2}, {label: 'A story', value: 11.6}, {label: 'A greeting', value: 6.3}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g} = pg, items = props.items.slice(0, 5), n = items.length, hi = props.highlight ?? 0, p = {...props, decimals: decimalsOf(items.map(d => d.value), props)};
  const max = Math.max(...items.map(d => d.value), 1), pitch = 52, listTop = pg.y1 - n * pitch + 4, cy = (pg.y0 + listTop) / 2 + 2, R = Math.min(230, (listTop - pg.y0) / 2 - 14), cx = 500;
  [1, .75, .5, .25].forEach((k, i) => ring(g, cx, cy, R * k, i ? ink.faint : ink.line, i ? 2 : 3));
  ticks(g, cx, cy, R, R + 10, 72, {width: 2, color: ink.line});
  stroke(g, `M${cx - R - 40} ${cy}H${cx + R + 40}M${cx} ${cy - R - 8}V${cy + R + 8}`, ink.faint, 1.5);
  const wedge = g.append('g'); for (let k = 0; k < 14; k++) { const a = -k * 5 * Math.PI / 180, b = a - 5.4 * Math.PI / 180; wedge.append('path').attr('d', `M0 0L${Math.sin(a) * R} ${-Math.cos(a) * R}A${R} ${R} 0 0 0 ${Math.sin(b) * R} ${-Math.cos(b) * R}Z`).attr('fill', ink.accent).attr('opacity', .3 * Math.pow(1 - k / 14, 1.6)); }
  stroke(wedge, `M0 0V${-R}`, ink.accent, 4);
  const SPIN = 400, when = a => pg.T + a / SPIN;
  const blips = items.map((d, i) => {
    const a = 34 + i * (300 / n), rad = a * Math.PI / 180, r = R * (.2 + .76 * d.value / max), x = cx + Math.sin(rad) * r, y = cy - Math.cos(rad) * r, hot = i === hi, col = hot ? ink.accent : ink.fg;
    const mark = g.append('g'), echo = ring(mark, x, y, 10, col, 2); dot(mark, x, y, hot ? 14 : 10, col);
    mono(mark, x + (x > cx ? 22 : -22), y - 14, String(i + 1).padStart(2, '0'), {size: 30, weight: 700, color: col, anchor: x > cx ? 'start' : 'end'});
    const yy = listTop + i * pitch, row = g.append('g');
    if (hot) box(row, pg.x0, yy, pg.w, pitch - 8, ink.accent); else stroke(row, `M${pg.x0} ${yy + pitch - 5}H${pg.x1}`, ink.faint, 1.5);
    const rc = hot ? C.night : ink.fg, val = mono(row, pg.x1 - 14, yy + 32, '', {size: 32, weight: 700, anchor: 'end', color: rc});
    mono(row, pg.x0 + 14, yy + 32, String(i + 1).padStart(2, '0'), {size: 28, weight: 700, color: hot ? C.night : ink.mute});
    const name = mono(row, pg.x0 + 80, yy + 32, '', {size: 30, color: rc, weight: hot ? 700 : 500}), label = cut(d.label.toLowerCase().replace(/\s+/g, '_'), pg.w - 80 - monoW(fmt(max, p), 32, 700) - 60, 30);
    return {d, a, mark, echo, row, name, label, val, at: when(a), x, y};
  });
  const L = blips[hi], lock = L ? reticle(g, L.x - 26, L.y - 26, 52, 52, {width: 4, len: 16, from: 60}) : null;
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1));
    const ang = Math.max(0, t - pg.T) * SPIN; wedge.attr('transform', `translate(${cx} ${cy}) rotate(${(ang % 360).toFixed(1)})`);
    blips.forEach(b => {
      const since = (((ang - b.a) % 360) + 360) % 360 / SPIN, on = t >= b.at;
      b.mark.attr('opacity', on ? Math.max(.62, 1 - since * .55) * flick(t, b.at) : 0); b.echo.attr('r', 10 + 36 * clamp(since / .5)).attr('opacity', on ? 1 - clamp(since / .5) : 0);
      b.row.attr('opacity', flick(t, b.at + .04)); b.name.text(b.label.slice(0, Math.round(b.label.length * span(t, b.at + .05, .25)))); b.val.text(fmt(b.d.value * grow(t, b.at, .35), p));
    });
    lock?.set(span(t, when(360) + .05, .35));
  }};
}

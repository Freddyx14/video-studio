import {card, grow, fade, pop, enter, fig, num, say, rect, dot, slab, path, pill, span, clamp, C} from './_card.js';

// A process as a settings screen: one app row per step, and each row's toggle flips on in turn with a springy knob
// (the track turns red, a tick lands in the knob). A progress pill and a counter above fill as the switches go on.
// With `times` (seconds, e.g. when each step is spoken) each row waits for its cue.
// Props: title, unit, items ['step', ...] or [{label, detail}], times, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'How a reel gets *made*', unit: 'The process · four steps', note: false, index: '09', field: 'paper', clear: false, times: null,
  items: [{label: 'Record one take', detail: '01'}, {label: 'Send it over', detail: '02'}, {label: 'Approve the storyboard', detail: '03'}, {label: 'Post the reel', detail: '04'}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, items = props.items.map(d => typeof d === 'string' ? {label: d} : d), n = items.length, real = d => d.detail && !/^\d\d$/.test(d.detail);
  const meter = g.append('g'), mw = pg.w - 130, bar = pill(meter, pg.x0, pg.y0 + 8, mw, 24, {color: ink.hot, track: ink.dark ? C.night2 : C.fog});
  const counter = fig(meter, pg.x1, pg.y0 + 31, '', {size: 34, weight: 700, anchor: 'end', color: ink.fg});
  const top = pg.y0 + 62, pitch = Math.min(164, (pg.y1 - top + 8) / n), h = pitch - 16;
  const rows = items.map((d, i) => {
    const y = top + i * pitch, row = g.append('g'), s = Math.min(70, h - 30), cy = y + h / 2;
    slab(st, row, pg.x0, y, pg.w, h, {r: 30});
    rect(row, pg.x0 + 22, cy - s / 2, s, s, C.stone, 18); num(row, pg.x0 + 22 + s / 2, cy + s * .2, String(i + 1), {size: s * .56, anchor: 'middle'});
    const nx = pg.x0 + s + 46, tx = pg.x1 - 162, room = tx - nx - 22;
    say(row, nx, real(d) ? cy - 2 : cy + 15, d.label, room, {size: Math.min(46, h * .42)});
    if (real(d)) fig(row, nx, cy + 36, d.detail, {size: 26, color: C.umber});
    const track = rect(row, tx, cy - 33, 130, 66, C.fog, 33), knob = row.append('g'), k = dot(knob, tx + 33, cy, 27, C.card).style('filter', `drop-shadow(0 4px 4px color-mix(in srgb, ${C.ink} 35%, transparent))`);
    const tick = path(knob, `M${tx + 21} ${cy + 1}l9 10l16 -20`, {stroke: ink.hot, width: 7});
    return {row, track, knob, tick, k, cy};
  });
  const at = i => props.times?.[i] ?? pg.T + i * .13, on = i => (props.times?.[i] != null ? at(i) + .2 : pg.T + .55 + i * .38);
  return {seek(t) {
    pg.seek(t); enter(meter, t, pg.T - .08, 500, pg.y0 + 20, {tilt: 3, dy: -40, from: .8});
    let done = 0;
    rows.forEach((r, i) => {
      const s = on(i), e = pop(t, s, .4), bump = Math.sin(clamp(span(t, s, .3)) * Math.PI);
      enter(r.row, t, at(i), 500, r.cy, {tilt: 4, dx: i % 2 ? 220 : -220, dy: 0, from: .85, rest: bump * (i % 2 ? .9 : -.9), seed: i});
      r.track.attr('fill', t >= s + .03 ? ink.hot : C.fog);
      r.knob.attr('transform', `translate(${(64 * e).toFixed(1)} 0)`); r.k.attr('r', 27 + bump * 5); r.tick.attr('opacity', fade(t, s + .12, .1));
      done += grow(t, s, .35);
    });
    bar.set(done / n); counter.text(`${Math.round(done)}/${n}`);
  }};
}

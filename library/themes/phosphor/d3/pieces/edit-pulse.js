import {card, sourced, grow, flick, fmt, mono, cut, monoFit, box, frame, stroke, ticks, blink, clamp} from './_card.js';

// The heartbeat of an edit: a vital-signs monitor where every second of the clip is one beat, its spike as tall as the
// number of changes in that second. The beam writes the trace left to right, the busiest second gets a marker, the
// average per second is the big readout and up to four counts sit under it as small tick-ring gauges. With
// `use: 'project'` everything is counted from this very storyboard (props.project: pace, changes, duration, graphics,
// effects, transitions, zooms, layouts, sounds, edl.cuts; see projectStats in pipeline/timeline.js). Otherwise
// `values` (per second) and `counts` [{label, value}] are drawn and the command line should say they are illustrative.
// Props: title, unit, use ('project' | ''), values, counts, show (which project counts, up to 4: cuts, graphics,
// effects, transitions, sounds, layouts, zooms), caption, decimals, note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'The *pulse* of this edit', unit: 'monitor edit --per-second', note: 'Illustrative data', index: '13', field: 'paper', clear: false, use: '', caption: 'changes a second', decimals: 1, show: ['cuts', 'graphics', 'transitions', 'sounds'],
  values: [3, 1, 2, 2, 3, 2, 1, 3, 2, 2, 3, 4, 2, 2, 3, 2, 1, 2, 3, 2], counts: [{label: 'Cuts', value: 12}, {label: 'Graphics', value: 30}, {label: 'Transitions', value: 10}, {label: 'Sounds', value: 60}]};

const NAMES = {cuts: ['Cortes', p => p.edl?.cuts], graphics: ['Gráficos', p => p.graphics], effects: ['Efectos', p => p.effects], transitions: ['Transiciones', p => p.transitions], sounds: ['Sonidos', p => p.sounds], layouts: ['Diseños', p => p.layouts], zooms: ['Zooms', p => p.zooms]};

export function mount(el, props = defaults) {
  const P = props.use === 'project' && props.project?.pace?.length ? props.project : null;
  const pg = card(el, sourced(props, defaults, Boolean(P), {unit: 'medir esta-edicion --por-segundo', note: 'Contado en el storyboard de este video'})), {ink, body: g, st} = pg;
  const v = P ? P.pace : props.values, n = v.length, avg = P && P.changes != null && P.duration ? P.changes / P.duration : v.reduce((s, a) => s + a, 0) / n, max = Math.max(1, ...v), peak = v.indexOf(Math.max(...v));
  const counts = (P ? (props.show ?? []).map(k => NAMES[k] && {label: NAMES[k][0], value: NAMES[k][1](P)}).filter(c => c && c.value != null) : props.counts ?? []).slice(0, 4);
  const big = mono(g, pg.x0, pg.y0 + 108, '', {size: 116, weight: 700, color: ink.accent}).attr('filter', st.url('glow')), cap = mono(g, pg.x1, pg.y0 + 52, `[ ${props.caption} ]`, {size: 28, anchor: 'end', color: ink.fg});
  const sub = mono(g, pg.x1, pg.y0 + 98, `${n} s · máx. ${v[peak]}`, {size: 30, anchor: 'end', color: ink.sub});
  const sy = pg.y0 + 136, sh = pg.y1 - sy - (counts.length ? 172 : 8), base = sy + sh - 34, H = sh - 84, sx = pg.x0, sw = pg.w, cw = (sw - 20) / n;
  frame(g, sx, sy, sw, sh, ink.line, 2); let grid = ''; for (let i = 1; i < 16; i++) grid += `M${sx + sw * i / 16} ${sy}v${sh}`; for (let j = 1; j < 5; j++) grid += `M${sx} ${sy + sh * j / 5}h${sw}`; stroke(g, grid, ink.faint, 1);
  let d = `M${sx} ${base}`; v.forEach((a, i) => { const x = sx + 10 + cw * i, h = H * a / max; d += a > 0 ? `L${x + cw * .22} ${base}L${x + cw * .32} ${base - h * .12}L${x + cw * .4} ${base}L${x + cw * .54} ${base - h}L${x + cw * .68} ${base + Math.min(24, h * .14)}L${x + cw * .76} ${base}` : `L${x + cw} ${base}`; }); d += `L${sx + sw} ${base}`;
  const cid = st.uid('ecg'), clip = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', sx).attr('y', sy).attr('height', sh), plot = g.append('g').attr('clip-path', `url(#${cid})`);
  stroke(plot, d, ink.accent, 13).attr('opacity', .16); stroke(plot, d, ink.accent, 4).attr('stroke-linejoin', 'bevel');
  const mx = sx + 10 + cw * (peak + .54), my = base - H, left = mx > sx + sw - 240, mark = g.append('g'); frame(mark, mx - 16, my - 16, 32, 32, ink.fg, 3); mono(mark, mx + (left ? -28 : 28), my - 6, `máx. @ ${peak}s`, {size: 26, weight: 700, anchor: left ? 'end' : 'start', color: ink.fg});
  const beam = box(g, sx, sy, 5, sh, ink.fg);
  const col = pg.w / Math.max(1, counts.length), cmax = Math.max(1, ...counts.map(c => c.value));
  const gauges = counts.map((c, i) => { const cx = pg.x0 + col * (i + .5), cy = pg.y1 - 94, grp = g.append('g'), dial = ticks(grp, cx, cy, 42, 55, 24, {width: 5}); const f = mono(grp, cx, cy + 11, '', {size: monoFit(String(c.value), 70, 34, 24, 700), weight: 700, anchor: 'middle', color: ink.fg}); mono(grp, cx, pg.y1 - 2, cut(c.label.toLowerCase(), col - 14, 26), {size: 26, anchor: 'middle', color: ink.sub}); return {grp, dial, f, c}; });
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1));
    const q = clamp((t - pg.T) / .95), loop = q >= 1 ? ((t * .4) % 1) : q;
    clip.attr('width', q >= 1 ? sw : sw * q); beam.attr('x', sx + (sw - 5) * loop).attr('opacity', q <= 0 ? 0 : q >= 1 ? .35 : 1);
    mark.attr('opacity', flick(t, pg.T + .95 * (peak + .5) / n) * (q >= 1 ? .6 + .4 * blink(t, 1.2) : 1));
    big.text(fmt(avg * grow(t, pg.T, .8), {decimals: props.decimals ?? 1})).attr('opacity', flick(t, pg.T)); cap.attr('opacity', flick(t, pg.T + .15)); sub.attr('opacity', flick(t, pg.T + .25));
    gauges.forEach((r, i) => { const at = pg.T + .25 + i * .1, e = grow(t, at, .5); r.grp.attr('opacity', flick(t, at)); r.f.text(Math.round(r.c.value * e)); r.dial.set((j, s) => ({color: s <= e * r.c.value / cmax ? ink.accent : ink.faint})); });
  }};
}

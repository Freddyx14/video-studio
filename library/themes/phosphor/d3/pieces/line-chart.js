import {card, grow, fade, flick, fmt, decimalsOf, mono, monoFit, frame, stroke, ring, dot, clamp, mix} from './_card.js';

// An oscilloscope: a graticule screen on which a glowing lime trace is written left to right by a beam with a
// crosshair; a faint ghost of the signal stays behind, a pulse keeps running along the finished trace, and the live
// reading sits in a large mono readout above. Props: title, unit, values [...], labels [first, last], caption
// (beside the figure), decimals, prefix, suffix, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'Views keep *climbing*', unit: 'watch views --weekly', note: 'Illustrative data · thousand views a week', index: '02', field: 'paper', clear: false, prefix: '', suffix: 'K', caption: 'this week',
  labels: ['Week 1', 'Week 12'], values: [12, 14, 13, 18, 22, 21, 27, 33, 31, 40, 48, 61]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, v = props.values, n = v.length, p = {...props, decimals: decimalsOf(v, props)};
  const sx = pg.x0, sw = pg.w, sy = pg.y0 + 146, sh = pg.y1 - 52 - sy, lo = Math.min(0, ...v), max = Math.max(...v) || 1;
  const x = i => sx + 22 + (sw - 44) * i / Math.max(1, n - 1), y = a => sy + sh - 22 - (sh - 56) * (a - lo) / (max - lo || 1);
  frame(g, sx, sy, sw, sh, ink.line, 2);
  for (let i = 1; i < 10; i++) stroke(g, `M${sx + sw * i / 10} ${sy}V${sy + sh}`, ink.faint, 1.2);
  for (let j = 1; j < 6; j++) stroke(g, `M${sx} ${sy + sh * j / 6}H${sx + sw}`, ink.faint, 1.2);
  let t1 = ''; for (let i = 0; i <= 100; i++) t1 += `M${sx + sw * i / 100} ${sy + sh / 2 - (i % 5 ? 5 : 10)}v${i % 5 ? 10 : 20}`; stroke(g, t1, ink.line, 1.5);
  const d = v.map((a, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(a).toFixed(1)}`).join('');
  const ghost = stroke(g, d, ink.accent, 2);
  const cid = st.uid('beam'), clip = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', sx - 20).attr('y', sy - 40).attr('height', sh + 80), plot = g.append('g').attr('clip-path', `url(#${cid})`);
  stroke(plot, d, ink.accent, 14).attr('opacity', .18); const trace = stroke(plot, d, ink.accent, 5).attr('stroke-linejoin', 'round');
  v.forEach((a, i) => plot.append('rect').attr('x', x(i) - 6).attr('y', y(a) - 6).attr('width', 12).attr('height', 12).attr('fill', ink.bg).attr('stroke', ink.accent).attr('stroke-width', 3));
  const cross = stroke(g, '', ink.fg, 1.5).attr('stroke-dasharray', '4 8'), head = ring(g, 0, 0, 16, ink.fg, 3), core = dot(g, 0, 0, 7, ink.accent), pulse = dot(g, 0, 0, 7, ink.fg);
  const len = v.slice(1).map((a, i) => Math.hypot(x(i + 1) - x(i), y(a) - y(v[i]))), total = len.reduce((s, a) => s + a, 0);
  const along = s => { let i = 0; while (i < len.length - 1 && s > len[i]) s -= len[i++]; const u = clamp(s / (len[i] || 1)); return [mix(x(i), x(i + 1), u), mix(y(v[i]), y(v[i + 1]), u)]; };
  const big = mono(g, pg.x0, pg.y0 + 106, '', {size: monoFit(fmt(max, p), 380, 118, 60, 700), weight: 700, color: ink.accent}).attr('filter', st.url('glow'));
  const cap = mono(g, pg.x1, pg.y0 + 56, `[ ${props.caption ?? ''} ]`, {size: 30, anchor: 'end', color: ink.fg});
  const delta = v[n - 1] - v[0], from = mono(g, pg.x1, pg.y0 + 102, `desde ${fmt(v[0], p)}  ${delta >= 0 ? '▲ +' : '▼ -'}${fmt(Math.abs(delta), {decimals: p.decimals})}`, {size: 28, anchor: 'end', color: ink.sub});
  const ends = [0, 1].map(i => mono(g, i ? pg.x1 : pg.x0, sy + sh + 40, String(props.labels?.[i] ?? '').toLowerCase(), {size: 28, anchor: i ? 'end' : 'start', color: ink.sub}));
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1));
    const q = clamp((t - pg.T - .08) / .72), e = 1 - Math.pow(1 - q, 1.6), i = e * (n - 1), k = Math.max(0, Math.min(n - 2, Math.floor(i))), u = i - k;
    const hx = mix(x(k), x(k + 1), u), hy = mix(y(v[k]), y(v[k + 1]), u);
    clip.attr('width', Math.max(0, hx - sx + 20 + (e >= 1 ? 30 : 0))); ghost.attr('opacity', .22 * fade(t, pg.T, .3));
    cross.attr('d', `M${hx} ${sy}V${sy + sh}M${sx} ${hy}H${sx + sw}`).attr('opacity', q > 0 ? .7 : 0);
    head.attr('cx', hx).attr('cy', hy).attr('r', 16 + (e >= 1 ? 6 * ((t * 1.6) % 1) : 0)).attr('opacity', q > 0 ? 1 : 0); core.attr('cx', hx).attr('cy', hy).attr('opacity', q > 0 ? 1 : 0);
    const [px, py] = along(((t * .55) % 1) * total); pulse.attr('cx', px).attr('cy', py).attr('opacity', e >= 1 ? .95 : 0);
    trace.attr('opacity', t > 1.9 && t < 1.95 ? .5 : 1);
    big.text(fmt(e >= 1 ? v[n - 1] : mix(v[k], v[k + 1], u), p)).attr('opacity', flick(t, pg.T));
    cap.attr('opacity', flick(t, pg.T + .2)); from.attr('opacity', flick(t, pg.T + .8));
    ends.forEach((a, j) => a.attr('opacity', flick(t, pg.T + .1 + j * .6)));
  }};
}

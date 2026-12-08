import {C, stage, line, fit, span, glide, hash} from '../../kit.js';
import {panel, mono, box, shape, flick, blink, clean} from './_hud.js';

// A process list being killed: each thing runs as a row (process id, outline icon, name typed behind a cursor,
// RUNNING lamp); at its `strike` time the row glitches, a lime cut line slices through it and it reads [ KILLED ].
// Props: title, items [{label, at, strike, icon (app|timeline|file|clock)}], x, y (top), w, size, field, foot.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'kill what you no longer need', items: [{label: 'Editing app', at: .25, strike: 1.2}, {label: 'Timeline', at: .6, strike: 2.1}], x: 150, y: 250, w: 780, size: 76, field: 'paper', foot: ''};

const ICONS = {
  app: s => `M0 ${s * .12}H${s}V${s * .88}H0Z M0 ${s * .32}H${s} M${s * .38} ${s * .45}L${s * .66} ${s * .6}L${s * .38} ${s * .75}Z`,
  timeline: s => `M0 ${s * .25}H${s * .62} M${s * .3} ${s * .52}H${s} M${s * .1} ${s * .79}H${s * .55} M${s * .55} 0V${s}`,
  file: s => `M${s * .16} 0H${s * .6}L${s * .84} ${s * .24}V${s}H${s * .16}Z M${s * .6} 0V${s * .24}H${s * .84} M${s * .3} ${s * .55}H${s * .7} M${s * .3} ${s * .74}H${s * .7}`,
  clock: s => `M${s / 2} ${s * .04}L${s * .96} ${s / 2}L${s / 2} ${s * .96}L${s * .04} ${s / 2}Z M${s / 2} ${s * .26}V${s / 2}L${s * .68} ${s * .62}`,
};
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 150, y = props.y ?? 250, w = props.w ?? 780, pd = 40, items = props.items ?? [];
  const hasIcons = items.some(i => ICONS[i.icon]), ix = hasIcons ? 84 : 0, size = fit(items.map(i => i.label), w - pd * 2 - ix - 30, props.size ?? 76), pitch = size + 90, top = 92, h = top + items.length * pitch + (props.foot ? 70 : 16);
  const p = panel(st, {x, y, w, h, field: props.field, title: props.title}), f = p.f;
  const rows = items.map((it, i) => { const ry = y + top + i * pitch, g = p.body.append('g'), by = ry + 50 + size * .84;
    const bg = box(g, x + 18, ry, w - 36, pitch - 14, {stroke: f.line});
    const pid = mono(g, x + pd, ry + 36, `pid ${417 + i * 131}`, {size: 24, color: f.sub});
    const state = mono(g, x + w - pd, ry + 36, '', {size: 24, color: f.accent, anchor: 'end', weight: 700});
    const ic = ICONS[it.icon] ? shape(g, ICONS[it.icon](size * .68), {stroke: f.fg, sw: 4}).attr('transform', `translate(${x + pd} ${by - size * .7})`) : null;
    const ln = line(st, g, it.label, x + pd + ix, by, size, {color: f.fg, accent: f.accent});
    const cut = box(g, x + 18, by - size * .32, 0, 7, {fill: C.crimson});
    return {it, g, bg, pid, state, ic, ln, cut, i}; });
  const foot = props.foot ? mono(p.body, x + pd, y + h - 28, '', {size: 28, color: f.accent}) : null, last = Math.max(0, ...items.map(i => i.strike ?? 0));
  const life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life);
    for (const r of rows) { const at = r.it.at ?? 0, k = r.it.strike, dead = k != null && t >= k, s = k == null ? 0 : glide(span(t, k, .22)), g = k == null ? 0 : span(t, k, .28), jit = g > 0 && g < 1 ? (hash(Math.floor(t * 30), r.i) - .5) * 30 : 0;
      r.g.attr('opacity', flick(t, at)).attr('transform', `translate(${jit.toFixed(1)} 0)`); r.ln.set(span(t, at + .05, .35)); r.ln.g.attr('opacity', t < at ? 0 : 1 - .55 * s);
      r.cut.attr('width', (w - 36) * s); r.bg.attr('stroke', dead ? f.accent : f.line).attr('stroke-dasharray', dead ? '10 8' : null);
      r.state.text(dead ? '[ KILLED ]' : '■ RUNNING').attr('opacity', dead ? flick(t, k, .3) : blink(t + r.i * .3, 1.4)).attr('fill', dead ? f.accent : f.fg);
      r.ic?.attr('opacity', 1 - .6 * s); r.pid.attr('opacity', 1 - .4 * s); }
    foot?.text(`> ${clean(props.foot)}`).attr('opacity', flick(t, last + .25));
  }};
}

import {C, F, stage, text, brackets, fit, count, span, glide, leave} from '../../kit.js';
import {mono, box, line, shape, meter, crt, typeOn, flick, blink, clean, fitMono} from './_hud.js';

// Your own app as a device schematic: a glowing outline of a phone draws itself, the screen boots (CRT line), the app
// name types, each row comes up as a readout module with a counting figure and a signal bar, and a bracketed key is
// pressed with spreading pulses. Wireframe only. Props: name, kicker, rows [{label, value}], button, x (phone centre),
// y (top), h, rowAt, step, pressAt, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {name: 'Your *app*', kicker: 'v1.0 // live', button: 'Book now', x: 540, y: 250, h: 1120, rowAt: .7, step: .24, pressAt: 2.2,
  rows: [{label: 'bookings today', value: '12'}, {label: 'new customers', value: '5'}, {label: 'revenue', value: '$840'}]};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), H = p.h, W = Math.round(H * .52), x0 = p.x - W / 2, y0 = p.y, sx = x0 + 20, sy = y0 + 20, sw = W - 40, sh = H - 40;
  const g = st.root.append('g'), screen = g.append('g'), cx0 = sx + 30, cx1 = sx + sw - 30;
  const cut = (x, y, w, h, c) => `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;
  shape(screen, cut(sx, sy, sw, sh, 36), {fill: C.night});
  for (let y = sy + 90; y < sy + sh - 20; y += 44) line(screen, sx + 2, y, sx + sw - 2, y, C.rule, 1).attr('opacity', .3);
  const shell = shape(g, cut(x0, y0, W, H, 54), {stroke: C.crimson, sw: 4}).attr('filter', st.url('glow')), len = shell.node().getTotalLength();
  const dims = g.append('g'); box(dims, p.x - 64, y0 + 34, 128, 14, {stroke: C.crimson}); for (const k of [.2, .32]) box(dims, x0 - 12, y0 + H * k, 8, 90, {fill: C.crimson}); box(dims, x0 + W + 4, y0 + H * .25, 8, 130, {fill: C.crimson});
  const kick = mono(screen, cx0, sy + 88, '', {size: 26, color: C.umber});
  const name = clean(p.name), title = text(screen, cx0, sy + 186, '', {font: F.grot, weight: 800, size: 80, color: C.ink});
  title.style('font', `800 ${fit(name, cx1 - cx0 - 30, 80, {font: F.grot, weight: 800})}px ${F.grot}`);
  const spans = String(p.name).split('*').map((s, i) => ({s, n: title.append('tspan').attr('fill', i % 2 ? C.crimson : C.ink)}));
  box(screen, cx0, sy + 214, cx1 - cx0, 3, {fill: C.crimson});
  const bh = 112, by = sy + sh - bh - 54, rowH = Math.min(180, (by - sy - 276) / Math.max(1, p.rows.length));
  const rows = p.rows.map((r, i) => { const rg = screen.append('g'), y = sy + 250 + i * rowH, hh = rowH - 22;
    box(rg, cx0, y, cx1 - cx0, hh, {fill: C.card, stroke: C.rule}); brackets(rg, cx0, y, cx1 - cx0, hh, {len: 18, width: 4});
    const lb = clean(r.label).toLowerCase(); mono(rg, cx0 + 20, y + 38, lb, {size: Math.max(24, fitMono(lb, cx1 - cx0 - 40, 26)), color: C.umber});
    const val = text(rg, cx0 + 20, y + hh - 22, String(r.value), {font: F.grot, weight: 800, size: Math.min(62, hh * .44), color: C.ink});
    const bar = meter(rg, cx1 - 180, y + hh - 50, 160, 28, 10, {gap: 4});
    return {rg, val, bar, r}; });
  const rings = [0, 1].map(() => box(screen, cx0, by, cx1 - cx0, bh, {stroke: C.crimson, sw: 3}));
  const btn = box(screen, cx0, by, cx1 - cx0, bh, {fill: C.night, stroke: C.crimson, sw: 4}), bs = `[ ${clean(p.button).toUpperCase()} ]`;
  const bt = mono(screen, p.x, by + bh / 2 + 14, bs, {size: Math.max(24, fitMono(bs, cx1 - cx0 - 40, 42, 700)), color: C.crimson, anchor: 'middle', weight: 700});
  const life = p.life ?? meta.duration;
  return {seek(t) {
    const d = glide(span(t, 0, .55));
    crt(g, p.x, y0 + H / 2, 1, leave(t, life, .3));
    shell.attr('stroke-dasharray', len).attr('stroke-dashoffset', len * (1 - d)).attr('opacity', t <= 0 ? 0 : 1); dims.attr('opacity', flick(t, .4));
    crt(screen, p.x, sy + sh / 2, span(t, .15, .4));
    typeOn(kick, `> ${clean(p.kicker)}`, span(t, .45, .3));
    let left = Math.round(name.length * span(t, .5, .4)); for (const s of spans) { const k = Math.max(0, Math.min(s.s.length, left)); left -= k; s.n.text(s.s.slice(0, k)); }
    rows.forEach((r, i) => { const at = p.rowAt + i * p.step, q = glide(span(t, at, .45)); r.rg.attr('opacity', flick(t, at)); r.val.text(count(String(r.r.value), q)); const k = r.bar.set((.5 + .5 * ((i * 7 + 3) % 5) / 5) * q); if (q >= 1 && k > 0) r.bar.cells[k - 1].attr('fill-opacity', blink(t + i * .2, 1.5) < 1 ? .3 : 1); });
    const ba = p.rowAt + p.rows.length * p.step, done = t >= p.pressAt;
    btn.attr('opacity', flick(t, ba)).attr('fill', done ? C.crimson : C.night); bt.attr('opacity', flick(t, ba)).attr('fill', done ? C.night : C.crimson);
    rings.forEach((r, i) => { const a = span(t, p.pressAt + i * .18, .55), k = a * 28; r.attr('x', cx0 - k).attr('y', by - k).attr('width', cx1 - cx0 + k * 2).attr('height', bh + k * 2).attr('opacity', a > 0 && a < 1 ? 1 - a : 0); });
  }};
}

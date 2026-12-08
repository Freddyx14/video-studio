import {C, stage, line, fit, span, leave, clamp} from '../../kit.js';
import {pop, wob, mono, grot, grotW, grotFit, box, burst, marker, tickPath, blink, strip} from './_np.js';

// Your own app on a dark phone: the handset springs in crooked, its name sets heavy (*marked* word in red italic), the
// rows arrive as notification cards too big for the screen, popping past its edges, and the red button is tapped until
// it turns into a tick. Props: name, kicker, rows [{label, value}], button, x (phone centre), y (top), h, rowAt, step, pressAt, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {name: 'Your *app*', kicker: 'v1.0 · live', button: 'Book now', x: 540, y: 260, h: 1140, rowAt: .45, step: .24, pressAt: 1.9,
  rows: [{label: 'Bookings today', value: '12'}, {label: 'New customers', value: '5'}, {label: 'Revenue', value: '$840'}]};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'});
  const H = p.h, W = Math.round(H * .52), x0 = p.x - W / 2, y0 = p.y, g = st.root.append('g'), phone = g.append('g');
  box(st, phone, x0, y0, W, H, {fill: C.night, r: 80}); phone.append('rect').attr('x', x0 + 8).attr('y', y0 + 8).attr('width', W - 16).attr('height', H - 16).attr('rx', 72).attr('fill', 'none').attr('stroke', C.night2).attr('stroke-width', 10);
  const island = phone.append('rect').attr('y', y0 + 28).attr('height', 40).attr('rx', 20).attr('fill', C.night2), led = phone.append('circle').attr('cy', y0 + 48).attr('r', 8).attr('fill', C.crimson);
  const cx0 = x0 + 46, cx1 = x0 + W - 46;
  mono(phone, cx0, y0 + 130, `// ${strip(p.kicker).toLowerCase()}`, {size: 26, weight: 700, color: C.fog});
  const title = line(st, phone, p.name, cx0, y0 + 240, fit(p.name, W - 92, 92), {color: C.paper, accent: C.blush});
  const rowH = 150, ry0 = y0 + 296, wide = W + 76, rx = p.x - wide / 2;
  const rows = p.rows.map((r, i) => { const rg = g.append('g'), y = ry0 + i * (rowH + 18);
    box(st, rg, rx, y, wide, rowH, {r: 40}); box(st, rg, rx + 22, y + 31, 88, 88, {fill: i % 2 ? C.night : C.crimson, r: 24, shadow: false}); grot(rg, rx + 66, y + 93, strip(r.label)[0] ?? '•', {size: 48, weight: 900, anchor: 'middle', color: C.card});
    const val = String(r.value), vs = grotFit(val, wide * .4, 56, 900), vw = grotW(val, vs, 900), lb = strip(r.label);
    grot(rg, rx + 130, y + 68, lb, {size: Math.max(24, grotFit(lb, wide - 180, 38))}); grot(rg, rx + wide - 32, y + 124, val, {size: vs, weight: 900, anchor: 'end', color: C.crimson});
    const bar = rg.append('rect').attr('x', rx + 130).attr('y', y + 100).attr('height', 14).attr('rx', 7).attr('fill', C.fog), bmax = Math.max(40, wide - 130 - vw - 76);
    return {rg, bar, bmax: bmax * (.45 + ((i * 37) % 50) / 100), cy: y + rowH / 2, i}; });
  const bh = 128, by = y0 + H - bh - 62, btn = g.append('g'); box(st, btn, cx0, by, cx1 - cx0, bh, {fill: C.crimson, r: 64});
  const bl = grot(btn, p.x, by + bh / 2 + 17, strip(p.button), {size: grotFit(strip(p.button), cx1 - cx0 - 70, 50), weight: 900, anchor: 'middle', color: C.card});
  const tk = marker(btn, tickPath(p.x, by + bh / 2, 62), {color: C.card, width: 13, smooth: false});
  const ripple = g.append('circle').attr('cx', p.x + 80).attr('cy', by + bh / 2).attr('fill', 'none').attr('stroke', C.card).attr('stroke-width', 8), sp = burst(g, p.x, by + bh / 2, {r: 140, len: 54, n: 10});
  const life = p.life ?? meta.duration;
  return {seek(t) {
    pop(g, p.x, y0 + H / 2, 1, {out: leave(t, life, .3), tilt: -1.5 + wob(t, 0, .45)});
    pop(phone, p.x, y0 + H / 2, span(t, 0, .5), {from: .6, rot: 11, dy: 260});
    const isl = 130 + Math.max(0, Math.sin(Math.PI * span(t, p.rowAt, .6))) * 110; island.attr('x', p.x - isl / 2).attr('width', isl); led.attr('cx', p.x + isl / 2 - 22).attr('opacity', blink(t));
    title.set(span(t, .2, .45));
    rows.forEach(r => { const at = p.rowAt + r.i * p.step; pop(r.rg, p.x, r.cy, span(t, at, .45), {from: .5, rot: r.i % 2 ? 9 : -9, dx: r.i % 2 ? 380 : -380, dy: 0, tilt: (r.i % 2 ? 1.2 : -1.2) + wob(t, r.i, .4)}); r.bar.attr('width', r.bmax * clamp(span(t, at + .2, .6))); });
    const press = Math.sin(Math.PI * span(t, p.pressAt - .08, .26)), done = t >= p.pressAt + .22;
    pop(btn, p.x, by + bh / 2, span(t, p.rowAt + p.rows.length * p.step, .45), {from: .2, rot: -10, dy: 80, scale: 1 - press * .1 + (!done ? Math.max(0, Math.sin(t * 6)) * .025 : 0)});
    bl.attr('opacity', done ? 0 : 1); tk.draw(span(t, p.pressAt + .22, .3));
    const r = span(t, p.pressAt, .45); ripple.attr('r', 20 + r * 150).attr('opacity', r > 0 && r < 1 ? 1 - r : 0); sp.set(span(t, p.pressAt + .15, .5));
  }};
}

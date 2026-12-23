import {card, sourced, grow, pop, sway, enter, fmt, num, fig, say, dot, slab, path, ticketPath, scribble, span, clamp, C} from './_card.js';

// The pulse of an edit as a punch card: one column per second, one punched dot per authored change, punched left to
// right; the busiest second punches red and gets circled with the marker, the average a second sits on a red round
// sticker, and up to four counts print on tickets underneath. With `use: 'project'` everything is counted from this
// very storyboard (props.project: pace, changes, duration, graphics, effects, transitions, zooms, layouts, sounds,
// edl.cuts; see projectStats in pipeline/timeline.js). Otherwise `values` (per second) and `counts` [{label, value}]
// are drawn and the section strip should say they are illustrative.
// Props: title, unit, use ('project' | ''), values, counts, show (which project counts, up to 4: cuts, graphics,
// effects, transitions, sounds, layouts, zooms), caption, decimals, note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'The *pulse* of this edit', unit: 'Illustrative · changes per second', note: 'Illustrative data', index: '13', field: 'paper', clear: false, use: '', caption: 'changes a second', decimals: 1, show: ['cuts', 'graphics', 'transitions', 'sounds'],
  values: [3, 1, 2, 2, 3, 2, 1, 3, 2, 2, 3, 4, 2, 2, 3, 2, 1, 2, 3, 2], counts: [{label: 'Cuts', value: 12}, {label: 'Graphics', value: 30}, {label: 'Transitions', value: 10}, {label: 'Sounds', value: 60}]};

const NAMES = {cuts: ['Cortes', p => p.edl?.cuts], graphics: ['Gráficos', p => p.graphics], effects: ['Efectos', p => p.effects], transitions: ['Transiciones', p => p.transitions], sounds: ['Sonidos', p => p.sounds], layouts: ['Diseños', p => p.layouts], zooms: ['Zooms', p => p.zooms]};

export function mount(el, props = defaults) {
  const P = props.use === 'project' && props.project?.pace?.length ? props.project : null;
  const pg = card(el, sourced(props, defaults, Boolean(P), {unit: 'Este video · cambios por segundo', note: 'Contado en el storyboard de este video'})), {ink, body: g, st} = pg, d3 = window.d3;
  const v = P ? P.pace : props.values, n = v.length, avg = P && P.changes != null && P.duration ? P.changes / P.duration : d3.mean(v), peak = d3.maxIndex(v), top = Math.max(1, d3.max(v));
  const counts = (P ? (props.show ?? []).map(k => NAMES[k] && {label: NAMES[k][0], value: NAMES[k][1](P)}).filter(c => c && c.value != null) : props.counts ?? []).slice(0, 4);
  const Y = pg.y0 + 168, H = pg.y1 - Y - (counts.length ? 158 : 4), sheet = g.append('g');
  slab(st, sheet, pg.x0, Y, pg.w, H, {r: 26});
  const col = (pg.w - 56) / n, lv = Math.max(4, Math.min(10, top)), full = top <= lv ? lv : top, dh = (H - 74) / lv, r = Math.max(2.2, Math.min(18, col * .42, dh * .42)), base = Y + H - 46;
  const holes = v.map((val, i) => {
    const cx = pg.x0 + 28 + (i + .5) * col, hot = i === peak, lit = Math.round(val / full * lv);
    return Array.from({length: lv}, (_, j) => { const cy = base - (j + .5) * dh; dot(sheet, cx, cy, Math.min(r * .4, 6), C.fog); return {m: j < lit ? dot(sheet, cx, cy, r, hot ? ink.hot : C.ink) : null, i, j}; });
  });
  for (let i = 0; i < n; i += Math.max(1, Math.ceil(n / 7))) fig(sheet, pg.x0 + 28 + (i + .5) * col, Y + H - 14, `${i + 1}s`, {size: 24, anchor: 'middle', color: C.mute});
  const px = pg.x0 + 28 + (peak + .5) * col, litP = Math.round(v[peak] / full * lv), ring = scribble(sheet, px, base - litP * dh / 2, Math.max(30, r * 1.9), litP * dh / 2 + 18, {color: ink.hot, width: 6});
  const badge = g.append('g'), bx = pg.x0 + 94, by = pg.y0 + 72; dot(badge, bx, by, 80, ink.hot).attr('filter', st.url('lift'));
  const big = num(badge, bx, by + 26, '', {size: 72, anchor: 'middle', color: C.card});
  const cap = g.append('g'); say(cap, bx + 114, pg.y0 + 70, props.caption, 440, {size: 46, color: ink.fg});
  fig(cap, bx + 114, pg.y0 + 116, `${n} s · máx. ${v[peak]} a los ${peak + 1}s`, {size: 28, color: ink.sub});
  const cw = (pg.w - (counts.length - 1) * 16) / Math.max(1, counts.length), cy = pg.y1 - 130;
  const cells = counts.map((c, i) => {
    const x = pg.x0 + i * (cw + 16), t = g.append('g'); path(t, ticketPath(x, cy, cw, 128, {r: 16, n: 11, ny: 82}), {fill: C.ink}).attr('filter', st.url('lift')); path(t, `M${x + 18} ${cy + 82}H${x + cw - 18}`, {stroke: C.paper, width: 3, dash: '3 9', opacity: .5});
    const f = num(t, x + cw / 2, cy + 66, '', {size: 56, anchor: 'middle', color: C.card}); say(t, x + cw / 2, cy + 115, c.label, cw - 28, {size: 26, weight: 700, anchor: 'middle', color: C.paper}); return {c, t, f, cx: x + cw / 2};
  });
  return {seek(t) {
    pg.seek(t); enter(sheet, t, pg.T - .1, 500, Y + H / 2, {tilt: 3, dy: 110, from: .85});
    const sweep = span(t, pg.T + .15, .85) * n;
    holes.forEach(c => c.forEach(h => { if (!h.m) return; const q = clamp((sweep - h.i) / 2 - h.j * .12), live = t > 1.4 && h.i === Math.floor((t - 1.4) * 9) % n; h.m.attr('r', r * pop(q, 0, .9) * (live ? 1.3 : 1)); }));
    ring.draw(grow(t, pg.T + 1, .4));
    enter(badge, t, pg.T, bx, by, {tilt: 40, dy: 0, from: .2, rest: -7 + sway(t, 1, 2.2) * 3}); big.text(fmt(avg * grow(t, pg.T + .1, .8), {decimals: props.decimals ?? 1}));
    enter(cap, t, pg.T + .12, bx + 320, pg.y0 + 80, {tilt: 4, dx: 150, dy: 0, from: .85});
    cells.forEach((c, i) => { const at = pg.T + .45 + i * .1; enter(c.t, t, at, c.cx, cy + 64, {tilt: 12, dy: 80, rest: sway(t, i, 1.9) * .8, seed: i}); c.f.text(Math.round(c.c.value * grow(t, at, .5))); });
  }};
}

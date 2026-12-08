import {C, stage, tape, line, measure, fit, tone, span, leave, clamp} from '../../kit.js';
import {pop, wob, mono, monoW, grot, grotFit, box, strip} from './_np.js';

// The palette as paint chips taped up on a wall: each drops from above, swings on its strip of tape and keeps swaying,
// its name and value printed on the white foot. Props: title, chips [{color, name}], x, y (top), w, field, step, hex.
export const meta = {duration: 3.5, live: true};
export const defaults = {title: 'Colours that *ship*', chips: [{color: C.paper, name: 'Paper'}, {color: C.ink, name: 'Ink'}, {color: C.crimson, name: 'Signal'}, {color: C.wine, name: 'Deep'}, {color: C.blush, name: 'Blush'}], x: 70, y: 260, w: 940, field: 'paper', step: .11};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 260, w = props.w ?? 940, chips = props.chips ?? [], n = Math.max(1, chips.length), gap = 16, cw = (w - gap * (n - 1)) / n, ch = 340, top = y + 152, dark = ['ink', 'wine', 'maroon'].includes(props.field);
  const ts = fit(props.title ?? '', w - 80, 70), tw = measure(props.title ?? '', ts) + 64, th = ts * 1.42;
  const head = st.root.append('g'); box(st, head, x, y, tw, th, {fill: dark ? C.night : C.card, r: 22}); const ttl = line(st, head, props.title ?? '', x + 32, y + th * .7, ts, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson});
  const cells = chips.map((c, i) => { const cx = x + i * (cw + gap), cy = top + (i % 2 ? 28 : 0), g = st.root.append('g');
    box(st, g, cx, cy, cw, ch, {fill: C.card, r: 18});
    g.append('rect').attr('x', cx + 10).attr('y', cy + 10).attr('width', cw - 20).attr('height', ch - 116).attr('rx', 12).attr('fill', tone(c.color)).attr('stroke', C.ink).attr('stroke-opacity', .18).attr('stroke-width', 2);
    const nm = strip(c.name ?? ''); grot(g, cx + cw / 2, cy + ch - 60, nm, {size: Math.max(24, grotFit(nm, cw - 18, 34)), anchor: 'middle'});
    if (props.hex !== false) { const hx = String(c.color).toUpperCase(); mono(g, cx + cw / 2, cy + ch - 22, hx, {size: Math.max(24, Math.min(25, 25 * (cw - 12) / monoW(hx, 25))), anchor: 'middle', color: C.mute, track: 0}); }
    tape(g, cx + cw / 2, cy, {w: cw * .6, h: 38, rot: i % 2 ? 6 : -6, color: C.blush, opacity: .9});
    return {g, cx: cx + cw / 2, cy, i}; });
  const life = props.life ?? meta.duration, step = props.step ?? .11;
  return {seek(t) { const o = leave(t, life, .3);
    pop(head, x + tw / 2, y + th / 2, span(t, 0, .45), {out: o, dx: -260, rot: -9, tilt: -1.5}); ttl.set(span(t, .1, .45));
    for (const c of cells) { const at = .18 + c.i * step, u = Math.max(0, t - at), swing = Math.exp(-u * 2.4) * Math.sin(u * 10) * 13 * (c.i % 2 ? -1 : 1);
      pop(c.g, c.cx, c.cy, span(t, at, .45), {out: clamp(o * 1.35 - c.i * .07), from: .8, rot: 0, dy: -260, tilt: swing + wob(t, c.i, 1.6, 2.4)}); }
  }};
}

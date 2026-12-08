import {C, stage, span} from '../../kit.js';
import {panel, mono, box, typeOn, flick, clean, fitMono} from './_hud.js';

// Colour registers: each colour is a memory column that fills block by block from the bottom, with its register
// address, name and hex value typed with it, while a read head steps across. Defaults are the theme's own colours.
// Props: title, chips [{color, name}], x, y (top), w, field, step, hex (false hides the hex values).
export const meta = {duration: 3.5, live: true};
export const defaults = {title: 'dump colours', chips: [{color: C.crimson, name: 'signal'}, {color: C.wine, name: 'trace'}, {color: C.ink, name: 'type'}, {color: C.umber, name: 'dim'}, {color: C.rule, name: 'line'}], x: 70, y: 250, w: 940, field: 'paper', step: .14};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 250, w = props.w ?? 940, pd = 36, chips = props.chips ?? [], n = Math.max(1, chips.length), gap = 20, cw = (w - pd * 2 - gap * (n - 1)) / n;
  const blocks = 6, bh = 34, top = 140, colH = blocks * (bh + 6), h = top + colH + (props.hex === false ? 80 : 118);
  const p = panel(st, {x, y, w, h, field: props.field, title: props.title, tag: `${n} reg`}), f = p.f;
  const cells = chips.map((c, i) => { const cx = x + pd + i * (cw + gap);
    const ad = mono(p.body, cx, y + 112, `0x${i.toString(16).toUpperCase().padStart(2, '0')}`, {size: 24, color: f.sub});
    const bl = Array.from({length: blocks}, (_, k) => { const by = y + top + colH - (k + 1) * (bh + 6) + 6; box(p.body, cx, by, cw, bh, {stroke: f.line}); return box(p.body, cx, by, cw, bh, {fill: c.color}); });
    const nm = mono(p.body, cx, y + top + colH + 40, '', {size: Math.max(24, fitMono(c.name, cw, 28, 700)), color: f.fg, weight: 700});
    const hx = mono(p.body, cx, y + top + colH + 78, '', {size: Math.max(24, fitMono('W000000', cw, 26)), color: f.sub});
    return {cx, ad, bl, nm, hx, c, i}; });
  const head = box(p.body, 0, y + top - 14, cw, 6, {fill: f.accent});
  const life = props.life ?? meta.duration, step = props.step ?? .14;
  return {seek(t) {
    p.seek(t, life);
    for (const k of cells) { const at = .22 + k.i * step, lit = Math.floor(span(t, at, .36) * blocks + 1e-6);
      k.bl.forEach((r, j) => r.attr('opacity', j < lit ? 1 : 0)); k.ad.attr('opacity', flick(t, .15 + k.i * .05));
      typeOn(k.nm, clean(k.c.name).toLowerCase(), span(t, at + .15, .25)); typeOn(k.hx, props.hex === false ? '' : String(k.c.color).toUpperCase(), span(t, at + .28, .25)); }
    const idle = .22 + n * step + .4, cur = t > idle ? Math.floor((t - idle) * 2.5) % n : Math.max(0, Math.min(n - 1, Math.floor((t - .22) / step)));
    head.attr('x', cells[cur]?.cx ?? 0).attr('opacity', t > .22 ? 1 : 0);
  }};
}

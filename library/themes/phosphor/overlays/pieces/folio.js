import {F, stage, text, pad, span, glide} from '../../kit.js';
import {panel, mono, meter, typeOn, flick, blink, clean, fitMono} from './_hud.js';

// A sector readout in a corner: a big counter that rolls to the current index, "/ total", the section name typed and
// a segmented position meter with the current cell blinking. Can run a whole section.
// Props: index, total, label, x, y, align (left|right), field (paper|ink).
export const meta = {duration: 4, live: true};
export const defaults = {index: 3, total: 12, label: 'proof', x: 1008, y: 300, align: 'right', field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), right = props.align !== 'left', x = props.x ?? 1008, y = props.y ?? 300, w = 380, h = 150, x0 = right ? x - w : x;
  const p = panel(st, {x: x0, y, w, h, field: props.field}), f = p.f, idx = props.index ?? 1, total = props.total || 0;
  const num = text(p.body, x0 + 24, y + 90, pad(idx), {font: F.mono, weight: 700, size: 72, color: f.accent});
  if (total) mono(p.body, x0 + 122, y + 90, `/${pad(total)}`, {size: 28, color: f.sub});
  const name = clean(props.label).toLowerCase(), lb = mono(p.body, x0 + w - 24, y + 44, '', {size: Math.max(24, fitMono(`${name}_`, 190, 28, 700)), color: f.fg, anchor: 'end', weight: 700});
  const cells = Math.min(24, Math.max(1, total || 10)), bar = meter(p.body, x0 + 24, y + 112, w - 48, 16, cells, {color: f.accent, off: f.line, gap: 4});
  const life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life, .26); const q = glide(span(t, .2, .5));
    num.text(pad(Math.round(idx * q))).attr('opacity', flick(t, .18)); typeOn(lb, name, span(t, .25, .35));
    const at = Math.min(cells, total ? Math.round(idx / total * cells) : idx), k = bar.set(at / cells * q);
    if (q >= 1 && k > 0) bar.cells[k - 1].attr('fill-opacity', blink(t, 1.5) < 1 ? .25 : 1);
  }};
}

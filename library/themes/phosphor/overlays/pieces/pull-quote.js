import {stage, lines, wrap, span, ease} from '../../kit.js';
import {panel, mono, shape, wave, typeOn, flick, clean} from './_hud.js';

// An intercepted transmission: a terminal panel with a live oscilloscope trace, the quote typed line by line beside
// a large lime chevron (*marked* words glow), and the source typed underneath. Props: quote, by, x, y (top), w, size, field.
export const meta = {duration: 4, live: true};
export const defaults = {quote: 'Then I just *talked* to it.', by: 'on editing', x: 90, y: 250, w: 900, size: 84, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 90, y = props.y ?? 250, w = props.w ?? 900, size = props.size ?? 84, pad = 44;
  const arr = wrap(props.quote, size, w - pad * 2 - 90), pitch = size * 1.14, top = 188, h = top + arr.length * pitch + (props.by ? 104 : 40);
  const p = panel(st, {x, y, w, h, field: props.field, title: 'incoming transmission', tag: 'voice'}), f = p.f;
  const sig = shape(p.body, '', {stroke: f.accent, sw: 3});
  const open = mono(p.body, x + pad - 8, y + top + size * .8, '»', {size: size * 1.2, color: f.accent, weight: 700});
  const q = lines(st, p.body, arr, x + pad + 76, y + top, size, {color: f.fg, accent: f.accent});
  const by = props.by ? mono(p.body, x + pad + 76, y + h - 36, '', {size: 28, color: f.sub}) : null;
  const life = props.life ?? meta.duration, done = .3 + arr.length * .24 + .35;
  return {seek(t) {
    p.seek(t, life);
    const amp = 38 * (1 - .75 * ease(span(t, done, .4)));
    sig.attr('d', wave(x + pad, x + w - pad, y + 126, amp, t, {q: ease(span(t, .15, .5))})).attr('opacity', t < .15 ? 0 : 1);
    open.attr('opacity', flick(t, .2));
    q.seek(t, .3, null, .24, .45);
    if (by) typeOn(by, `src: ${clean(props.by)}`, span(t, done, .35));
  }};
}

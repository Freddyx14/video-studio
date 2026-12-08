import {C, stage, g, lines, rule, fit, capH, measure, span, ease, POP, easeIn, leave} from '../../kit.js';
import {sc, fitWrap, slab, box, pill} from './_local.js';

// A slammed card over footage: a thick card drops from big and lands crooked, the word springs onto it in heavy
// grotesque (italic: true, or mark part of it *like this*, sets it red italic), the kicker is a red tab clipped to the
// top edge and a marker stroke underlines it. A long phrase wraps onto two lines.
// Props: word, kicker, x (centre), y (top), width, maxSize (or size), italic, ground (paper|ink|none), color (ink|paper, for ground none).
export const meta = {duration: 3.5, live: true};
export const defaults = {word: 'Effortless', kicker: 'Read this', x: 540, y: 290, width: 860, maxSize: 210, italic: false, ground: 'paper', color: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 290, w = Math.min(props.width ?? 860, 2 * Math.min(x - 70, 1010 - x)), pad = 46;
  const raw = sc(props.word), str = props.italic ? `*${raw.replace(/\*/g, '')}*` : raw, max = props.size ?? props.maxSize ?? 210, one = fit(str, w - 2 * pad, max), two = one < 120 && /\s/.test(raw) ? fitWrap(str, w - 2 * pad, max, 2) : null, size = two ? two.size : one, arr = two ? two.lines : [str];
  const s = slab(props.ground ?? 'paper', props.color), tw = Math.max(...arr.map(l => measure(l, size))), cw = Math.min(w, Math.max(420, tw + 2 * pad)), cy0 = y + 34, uy0 = 62 + capH(size) + (arr.length - 1) * size * 1.12 + size * .34, ch = uy0 + 36;
  const card = g(st);
  if (s.fill) box(card, x - cw / 2, cy0, cw, ch, {fill: s.fill, r: 38, shadow: st.url('lift')});
  const hd = lines(st, card, arr, x, cy0 + 62, size, {anchor: 'middle', color: s.fg, accent: s.acc, shadow: s.glow});
  const uy = cy0 + uy0, ul = rule(card, x - Math.min(tw, cw - 2 * pad) / 2, uy + 4, x + Math.min(tw, cw - 2 * pad) / 2, uy - 8, {width: 10, color: C.crimson});
  let tab = null; const tg = g(st);
  if (props.kicker) tab = pill(tg, x, y + 34, props.kicker, {size: 28, h: 62, dot: C.card, maxW: cw - 40, shadow: st.url('lift')});
  const life = props.life ?? meta.duration, out = life - .32;
  return {seek(t) {
    const b = easeIn(leave(t, life, .32)), q = span(t, 0, .34), e = ease(q), shake = Math.sin(t * 55) * 11 * Math.max(0, 1 - span(t, .28, .35)) * (q >= .9 ? 1 : 0), cy = cy0 + ch / 2;
    card.attr('transform', `translate(${(x - b * 1400 + shake).toFixed(1)} ${cy.toFixed(1)}) rotate(${(-2 + (1 - e) * -10 - b * 10 + Math.sin(t * 2.1) * .35).toFixed(2)}) scale(${(1 + (1 - e) * .55).toFixed(3)}) translate(${-x} ${-cy})`).attr('opacity', (Math.min(1, q * 4) * (1 - b * b)).toFixed(3));
    hd.seek(t, .1, out); ul.range(b, ease(span(t, .55, .35)));
    const k = span(t, .3, .45), p = POP(k);
    tg.attr('transform', `translate(${(x - b * 1500).toFixed(1)} ${y + 34 - (1 - p) * 90}) rotate(${(2.5 + (1 - p) * -16 + Math.sin(t * 3) * 1).toFixed(2)}) translate(${-x} ${-(y + 34)})`).attr('opacity', Math.min(1, k * 5) * (1 - b));
    tab?.dot.attr('opacity', Math.floor(t * 3) % 2 ? 1 : .25);
  }};
}

import {C, F, M, stage, g, text, lines, scribble, fit, span, ease, POP} from '../../kit.js';
import {page, sc, mark, fitWrap, outOf, box, spring, pill, keyRect, heartD, hearts} from './_local.js';

// A post going off: an app post card springs up (avatar, the tag as the account name), the statement springs in word
// by word, a red marker circles the word that matters (*marked*, or named in `emphasis`), the heart gets tapped and
// hearts keep floating; the foot line lands as a red pill. Props: statement, emphasis, tag, foot, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {statement: 'Good ideas get better the moment you *ship* them', emphasis: [], tag: 'Hot take', labels: ['posted', 'trending', '', ''], foot: 'Ship it, then fix it', field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .74 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), lift = st.url('lift');
  const hh = 168 * u, ah = 128 * u, fh = props.foot ? 140 * u : 0, str = mark(sc(props.statement), props.emphasis), inner = w - 112;
  const {size, lines: ls} = fitWrap(str, inner, sq ? 108 : 138, 7, {}, {maxH: pg.h - 90 * u - hh - ah - fh - 40});
  const th = ls.length * size * 1.12 + size * .2, ch = hh + th + 30 + ah, top = pg.mid - (ch + fh) / 2, card = g(st), x = M + 56;
  box(card, M, top, w, ch, {r: 46, shadow: lift});
  const r = 46 * u, ay = top + hh * .52; card.append('circle').attr('cx', x + r).attr('cy', ay).attr('r', r).attr('fill', C.crimson);
  const tag = sc(props.tag ?? '').replace(/\*/g, ''); text(card, x + r, ay + r * .36, tag.slice(0, 1).toUpperCase(), {font: F.grot, weight: 900, size: r, color: C.card, anchor: 'middle'});
  text(card, x + 2 * r + 24, ay - 2, tag, {font: F.grot, weight: 800, size: Math.min(40, fit(tag || ' ', inner - 2 * r - 140, 40, {font: F.grot, weight: 800})), color: C.ink});
  text(card, x + 2 * r + 24, ay + 36, 'just now', {font: F.mono, weight: 500, size: 24, color: C.mute});
  for (let i = 0; i < 3; i++) card.append('circle').attr('cx', W - M - 52 - i * 22).attr('cy', ay).attr('r', 6).attr('fill', C.mute);
  const hd = lines(st, card, ls, x, top + hh, size, {color: C.ink, accent: C.crimson});
  let circ = null; ls.forEach((s, i) => { const k = !circ && keyRect(s, hd.rows[i], size); if (k) circ = scribble(card, k.x0 + k.w / 2, top + hh + hd.cap + i * hd.pitch - size * .26, Math.min(k.w / 2 + 22, W - M - 8 - k.x0 - k.w / 2), size * .6, {width: 8}); });
  const fy = top + ch - ah / 2; card.append('line').attr('x1', x).attr('x2', W - x).attr('y1', top + ch - ah).attr('y2', top + ch - ah).attr('stroke', C.fog).attr('stroke-width', 3);
  const heart = card.append('path').attr('d', heartD(52)).attr('stroke-width', 5);
  card.append('path').attr('d', `M${x + 118} ${fy - 22}h56a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-34l-18 16v-16h-4a12 12 0 0 1-12-12v-22a12 12 0 0 1 12-12z`).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
  card.append('path').attr('d', `M${x + 232} ${fy - 4}l58-20-24 54-10-22zM${x + 256} ${fy + 8}l34-32`).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
  box(card, W - M - 56 - 230, fy - 8, 230, 16, {fill: C.fog, r: 8}); const prog = box(card, W - M - 56 - 230, fy - 8, 0, 16, {fill: C.ink, r: 8});
  const cardIn = spring(card, {cx: W / 2, cy: top + ch / 2, at: 0, dy: 200, from: .65, rot: 5, tilt: -1, bob: 3});
  const fly = hearts(g(st), x + 26, fy - 20, {at: 1.25 + ls.length * .1, size: 40});
  let ftIn = null; if (props.foot) { const fg = g(st), y = top + ch + fh / 2 + 12; pill(fg, W / 2, y, props.foot, {size: 32, h: 84, font: F.grot, weight: 800, track: 0, caps: false, shadow: lift, maxW: w}); ftIn = spring(fg, {cx: W / 2, cy: y, at: 1.3 + ls.length * .13, dy: 90, rot: -9, tilt: 1.5, bob: 5, phase: 2}); }
  const end = .4 + ls.length * .13, tap = 1.2 + ls.length * .1;
  return {seek(t) {
    pg.seek(t, 0, out); cardIn(t, out); hd.seek(t, .18, null, .12); circ?.draw(ease(span(t, end + .3, .45)));
    const a = POP(span(t, tap, .45)), on = t > tap, beat = on ? 1 + .12 * Math.max(0, Math.sin((t - tap) * 7)) : 1;
    heart.attr('transform', `translate(${x + 30} ${fy + 2}) scale(${(on ? (.6 + .4 * a) * beat : 1).toFixed(3)})`).attr('fill', on ? C.crimson : 'none').attr('stroke', on ? C.crimson : C.ink);
    prog.attr('width', 230 * Math.min(1, t / meta.duration)); fly(t, out); ftIn?.(t, out);
  }};
}

import {C, F, M, stage, g, text, lines, fit, span} from '../../kit.js';
import {page, sc, fitWrap, outOf, box, spring, heartD, hearts, check} from './_local.js';

// A message landing: a chat contact (by, role) pops in, three dots type, then the quote bursts in as a big white chat
// bubble (*key* word in red italic); a heart reaction slaps onto its corner and read ticks appear.
// Props: quote, by, role, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {quote: 'Done beats *perfect* every single time', by: 'Note to self', role: 'Pinned since day one', labels: ['messages', '1 new', '', ''], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .74 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), lift = st.url('lift');
  const hh = props.by || props.role ? 200 * u : 0, inner = w - 120, foot = 130 * u;
  const {size, lines: ls} = fitWrap(sc(props.quote), inner, sq ? 108 : 136, 7, {}, {maxH: pg.h - 100 * u - hh - foot - 110});
  const bh = ls.length * size * 1.12 + size * .2 + 96, top = pg.mid - (hh + bh + foot) / 2, by0 = top + hh;
  let whoIn = null;
  if (hh) {
    const who = g(st), r = 68 * u, cy = top + r + 8, by = String(props.by ?? ''), role = String(props.role ?? '');
    who.append('circle').attr('cx', M + r).attr('cy', cy).attr('r', r).attr('fill', C.night);
    text(who, M + r, cy + r * .36, by.slice(0, 1).toUpperCase(), {font: F.grot, weight: 900, size: r, color: C.card, anchor: 'middle'});
    who.append('circle').attr('cx', M + r * 1.72).attr('cy', cy + r * .7).attr('r', 16).attr('fill', C.crimson).attr('stroke', st.field.bg).attr('stroke-width', 5);
    const o = {font: F.grot, weight: 800}; text(who, M + 2 * r + 30, cy - (role ? 4 : -16), by, {...o, size: Math.min(54 * u + 4, fit(by || ' ', w - 2 * r - 40, 60, o)), color: st.fg});
    if (role) text(who, M + 2 * r + 30, cy + 42, role, {font: F.mono, weight: 500, size: Math.max(24, Math.min(28, fit(role, w - 2 * r - 40, 28, {font: F.mono, weight: 500}))), color: st.sub});
    whoIn = spring(who, {cx: M + w / 3, cy, at: 0, dx: -240, dy: 0, rot: -7, bob: 2});
  }
  const dots = g(st); box(dots, M, by0, 230, 124, {r: 62, shadow: lift});
  const d3s = [0, 1, 2].map(i => dots.append('circle').attr('cx', M + 65 + i * 50).attr('cy', by0 + 62).attr('r', 15).attr('fill', C.mute));
  const dotsIn = spring(dots, {cx: M + 20, cy: by0 + 124, at: .08, from: .2, dy: 0, rot: -10, bob: 0});
  const bub = g(st); box(bub, M, by0, w, bh, {r: 60, shadow: lift});
  bub.append('path').attr('d', `M${M + 60} ${by0 + bh - 4}C${M + 56} ${by0 + bh + 36} ${M + 30} ${by0 + bh + 56} ${M - 4} ${by0 + bh + 62}C${M + 52} ${by0 + bh + 74} ${M + 118} ${by0 + bh + 46} ${M + 140} ${by0 + bh - 4}Z`).attr('fill', C.card);
  const hd = lines(st, bub, ls, M + 60, by0 + 48, size, {color: C.ink, accent: C.crimson});
  const bubIn = spring(bub, {cx: M + 90, cy: by0 + bh, at: .65, from: .25, dy: 30, rot: -9, bob: 3, phase: 1});
  const rx = W - M - 90, ry = by0 + bh + 4, re = g(st); box(re, rx - 66, ry - 50, 132, 100, {r: 50, shadow: lift}); const hp = re.append('path').attr('d', heartD(58)).attr('fill', C.crimson);
  const end = .75 + ls.length * .12, reIn = spring(re, {cx: rx, cy: ry, at: end + .5, from: 0, dy: 0, rot: 40, tilt: 6, bob: 4, phase: 3});
  const fly = hearts(g(st), rx, ry - 50, {at: end + .8, n: 3, size: 34, rise: 150, spread: 30});
  const tk = g(st), c1 = check(tk, M + 190, by0 + bh + 82, 46, {color: C.crimson}), c2 = check(tk, M + 214, by0 + bh + 82, 46, {color: C.crimson});
  return {seek(t) {
    pg.seek(t, 0, out); whoIn?.(t, out);
    dotsIn(t, out); if (t >= .65) dots.attr('opacity', 0); d3s.forEach((d, i) => d.attr('cy', by0 + 62 - Math.max(0, Math.sin(t * 13 - i * 1.1)) * 20));
    bubIn(t, out); if (t < .65) bub.attr('opacity', 0); hd.seek(t, .72, null, .11);
    reIn(t, out); hp.attr('transform', `translate(${rx} ${ry + 3}) scale(${(1 + .13 * Math.max(0, Math.sin(t * 6))).toFixed(3)})`); fly(t, out);
    c1.draw(out != null && t > out ? 0 : span(t, end + .3, .2)); c2.draw(out != null && t > out ? 0 : span(t, end + .45, .2));
  }};
}

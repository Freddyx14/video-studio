import {C, F, M, stage, g, text, line, lines, tape, fit, capH, measure, span} from '../../kit.js';
import {page, sc, fitWrap, outOf, box, spring} from './_local.js';

// Index tabs: a stack of file folders springs up one after another; the front one carries the kicker on its red tab,
// a huge number, the title (*key* word) and the note lands as a taped sticky note. Props: number, kicker, title, note, labels (4), field.
export const meta = {duration: 4.5, live: true};
export const defaults = {number: '02', kicker: 'Step', title: 'The *build*', note: 'Where the idea\nbecomes a thing', labels: ['open file', 'next up', '', ''], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .6 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), lift = st.url('lift'), no = {font: F.grot, weight: 900, track: -.04}, number = String(props.number ?? '');
  const x = M + 56, inner = w - 112, tt = fitWrap(sc(props.title), inner, 140 * u, 3), tH = tt.lines.length * tt.size * 1.14 + 20;
  const nl = props.note ? String(props.note).split('\n') : [], nh = nl.length ? nl.length * 58 * u + 80 * u : 0, back = 150 * u, tabH = 96 * u;
  const ns = Math.min(fit(number, inner, 420, no), (pg.h - 130 * u - back - tabH - tH - nh - 110 * u) / .8), ncap = capH(ns, no), fh = 70 * u + ncap + 62 * u + tH + (nh ? nh * .55 : 30);
  const top = pg.mid - (back + tabH + fh + (nh ? nh * .5 : 0)) / 2, fy = top + back + tabH;
  const folder = (y, tx, tw, fill) => { const grp = g(st); grp.append('path').attr('d', `M${tx} ${y}V${y - tabH + 26}q0-26 26-26h${tw - 52}q26 0 26 26V${y}z`).attr('fill', fill); box(grp, M, y - 2, w, fh, {fill, r: 34, shadow: lift}); grp.append('rect').attr('x', tx).attr('y', y - 8).attr('width', tw).attr('height', 40).attr('fill', fill); return grp; };
  const b1 = folder(fy - back, M + w - 280, 240, C.blush), b2 = folder(fy - back / 2, M + w / 2 - 20, 240, C.rule);
  const kk = String(props.kicker ?? '').toUpperCase(), ko = {font: F.grot, weight: 900, track: .04}, kz = Math.max(24, Math.min(42 * u + 4, fit(kk || ' ', 330, 46, ko))), tw = Math.max(240, measure(kk, kz, ko) + 90);
  const front = folder(fy, M + 26, tw, C.card); box(front, M + 44, fy - tabH + 14, tw - 36, tabH - 22, {fill: C.crimson, r: (tabH - 22) / 2}); text(front, M + 26 + tw / 2, fy - tabH / 2 + 3 + kz * .35, kk, {...ko, size: kz, color: C.card, anchor: 'middle'});
  const base = fy + 70 * u + ncap, num = line(st, front, number, x - ns * .02, base, ns, {...no, color: C.ink});
  const hd = lines(st, front, tt.lines, x, base + 60 * u, tt.size, {color: C.ink, accent: C.crimson});
  const dots = [0, 1, 2].map(i => front.append('circle').attr('cx', W - M - 60 - i * 40).attr('cy', fy + 52).attr('r', 11).attr('fill', C.crimson));
  const ins = [[b1, 0], [b2, .1], [front, .18]].map(([n, at], i) => spring(n, {cx: W / 2, cy: fy + fh / 2 - back, at, dy: 340, from: .8, rot: i % 2 ? -7 : 7, tilt: [2.4, -1.6, 0][i], bob: i === 2 ? 2 : 4, phase: i * 1.8}));
  let ntIn = null;
  if (nl.length) {
    const o = {font: F.italic}, fz = Math.min(54 * u, fit(nl, w * .72, 60, o)), nw = Math.max(...nl.map(s => measure(s, fz, o))) + 100, nx = W - M - nw - 6, ny = fy + fh - nh * .5, nt = g(st);
    box(nt, nx, ny, nw, nh, {fill: C.blush, r: 6, shadow: lift}); tape(nt, nx + nw / 2, ny, {w: 150, h: 40, rot: -5, color: C.card, opacity: .8});
    nl.forEach((s, i) => text(nt, nx + nw / 2, ny + 40 * u + fz * .85 + i * 58 * u, s, {...o, size: fz, color: C.ink, anchor: 'middle'}));
    ntIn = spring(nt, {cx: nx + nw / 2, cy: ny + nh / 2, at: 1.1 + tt.lines.length * .12, dx: 260, dy: 120, rot: 22, tilt: 3.5, bob: 5, phase: 4});
  }
  return {seek(t) {
    pg.seek(t, 0, out); ins.forEach((f, i) => f(t, out == null ? null : out + (2 - i) * .03));
    num.set(span(t, .32, .45), 0); hd.seek(t, .62, null, .12); ntIn?.(t, out);
    dots.forEach((d, i) => d.attr('opacity', Math.floor(t * 3) % 3 === 2 - i ? 1 : .22));
  }};
}

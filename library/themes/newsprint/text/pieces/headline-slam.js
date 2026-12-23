import {C, F, M, stage, g, text, lines, scribble, tape, fit, capH, measure, span, ease, POP} from '../../kit.js';
import {page, scAll, sc, outOf, box, spring, keyRect, ZONE, tall} from './_local.js';

// A front alert: a phone notification (the masthead is the app, the kicker its message, an unread badge counting up)
// drops in, the headline springs in word by word, a red marker circles the *key* word, and the note lands as a taped
// sticky note. Props: masthead, lines, kicker, note, labels [header left, header right, foot left, foot right], foot, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {masthead: 'Your feed', lines: ['Nobody tells', 'you *this*'], kicker: 'Read before you scroll', note: 'Save it for later', labels: ['today', 'live', '', ''], foot: '', field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .75 : 1, w = W - 2 * M, arr = scAll(props.lines), L = [].concat(props.labels ?? []), ft = [].concat(props.foot ?? []);
  const pg = page(st, [L[0], L[1], L[2] || ft[0], L[3] || ft[1]]), out = outOf(props), lift = st.url('lift');
  const nh = 178 * u, ny = pg.top + 46 * u, ban = g(st), isz = 106 * u, tx = M + 34 * u + isz + 30 * u, tw = W - M - 32 - tx;
  box(ban, M, ny, w, nh, {r: 40 * u, shadow: lift});
  box(ban, M + 34 * u, ny + (nh - isz) / 2, isz, isz, {fill: C.crimson, r: 28 * u});
  const name = sc(props.masthead ?? '').replace(/\*/g, ''), nmo = {font: F.grot, weight: 800};
  text(ban, M + 34 * u + isz / 2, ny + nh / 2 + isz * .22, name.slice(0, 1).toUpperCase(), {font: F.grot, weight: 900, size: isz * .62, color: C.card, anchor: 'middle'});
  text(ban, tx, ny + nh * .44, name, {...nmo, size: Math.min(44 * u, fit(name || ' ', tw - 110, 60, nmo)), color: C.ink});
  text(ban, W - M - 34, ny + nh * .43, 'ahora', {font: F.mono, weight: 500, size: Math.max(24, 28 * u), color: C.mute, anchor: 'end'});
  const kk = props.kicker ?? ''; if (kk) text(ban, tx, ny + nh * .75, kk, {font: F.grot, weight: 600, size: Math.min(36 * u, fit(kk, tw, 40, {font: F.grot, weight: 600})), color: C.umber});
  const badge = ban.append('g'), bx = M + 34 * u + isz, by = ny + (nh - isz) / 2 + 4;
  badge.append('circle').attr('cx', bx).attr('cy', by).attr('r', 27).attr('fill', C.ink).attr('stroke', C.card).attr('stroke-width', 5);
  const bt = text(badge, bx, by + 9, '1', {font: F.mono, weight: 700, size: 26, color: C.card, anchor: 'middle'});
  const banIn = spring(ban, {cx: W / 2, cy: ny + nh / 2, at: 0, dy: -260 * u, from: .7, rot: -6, tilt: -1.2, bob: 4});
  const noteH = props.note ? 190 * u : 0, a0 = ny + nh + 60 * u, a1 = pg.bottom - 40 - noteH - (noteH ? 30 : 0), lead = 1.12;
  const size = Math.min(fit(arr, w, sq ? 170 : 230), (a1 - a0) / (arr.length * lead + .2)), bh = capH(size) + (arr.length - 1) * size * lead + size * .24, top = a0 + (a1 - a0 - bh) * .5;
  const hd = lines(st, st.root, arr, M, top, size, {leading: lead});
  let circ = null; arr.forEach((s, i) => { const k = !circ && keyRect(s, hd.rows[i], size); if (k) circ = scribble(st.root, k.x0 + k.w / 2, top + hd.cap + i * hd.pitch - size * .26, Math.min(k.w / 2 + 24, k.x0 + k.w / 2 - 14, W - 14 - k.x0 - k.w / 2), size * .6, {width: 9}); });
  let noteIn = null;
  if (props.note) {
    const ns = sc(props.note), fz = Math.min(66 * u, fit(ns, w * .78, 80, {font: F.italic})), nw = measure(ns, fz, {font: F.italic}) + 110, y0 = pg.bottom - 40 - noteH, x0 = (tall(st) ? Math.min(W - M - 16, ZONE.rightLow) : W - M - 16) - nw, nt = g(st);
    box(nt, x0, y0 + 20, nw, noteH - 44, {fill: C.blush, r: 6, shadow: lift}); tape(nt, x0 + nw / 2, y0 + 22, {w: 150, h: 40, rot: 4, color: C.card, opacity: .75});
    text(nt, x0 + nw / 2, y0 + 20 + (noteH - 44) / 2 + fz * .34, ns, {font: F.italic, size: fz, color: C.ink, anchor: 'middle'});
    noteIn = spring(nt, {cx: x0 + nw / 2, cy: y0 + noteH / 2, at: 1.15 + arr.length * .14, dx: 200, dy: 80, rot: 18, tilt: -3.5, bob: 5, phase: 2});
  }
  return {seek(t) {
    pg.seek(t, .1, out); banIn(t, out); noteIn?.(t, out);
    const n = 1 + Math.min(8, Math.floor(Math.max(0, t - .6) / .45)); bt.text(n);
    badge.attr('transform', `translate(${bx} ${by}) scale(${(1 + .3 * (1 - POP(span(t, .6 + (n - 1) * .45, .35)))).toFixed(3)}) translate(${-bx} ${-by})`);
    hd.seek(t, .3, out, .14); circ?.draw(out != null && t > out ? 0 : ease(span(t, .75 + arr.length * .14, .45)));
  }};
}

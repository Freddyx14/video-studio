import {C, F, M, stage, g, text, line, fit, capH, pad, span, ease, POP, glide} from '../../kit.js';
import {page, sc, outOf, box, spring, pill, check} from './_local.js';

// A to-do app: the list card springs up with the title and a progress bar; each item pops in as a row, the live one
// highlighted, and gets ticked red when the next arrives while the bar fills. Up to 7 items.
// Props: title, kicker, items (*key* marks allowed), step (seconds between items) or times [seconds], labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {title: 'The plan', kicker: 'To do', items: ['Find the hook', 'Write it short', 'Cut the fluff', 'Post it today'], labels: ['checklist', 'today', '', ''], step: .45, times: null, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .7 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), lift = st.url('lift'), items = [].concat(props.items ?? []).slice(0, 7).map(s => sc(s)), n = items.length;
  const x = M + 48, inner = w - 96, title = sc(props.title), ts = Math.min(fit(title || ' ', inner, 130), 130 * u), kh = props.kicker ? 84 * u : 20, headH = 54 * u + kh + capH(ts) + ts * .3 + 96 * u;
  const rh = Math.min(sq ? 104 : 158, (pg.h - 100 * u - headH - 40) / Math.max(1, n)), ch = headH + n * rh + 36, top = pg.mid - ch / 2;
  const card = g(st); box(card, M, top, w, ch, {r: 48, shadow: lift});
  if (props.kicker) pill(card, x, top + 40 * u + 30, props.kicker, {size: 26, h: 56, anchor: 'start', fill: C.night, dot: C.crimson});
  const ty = top + 54 * u + kh + capH(ts), hd = line(st, card, title, x, ty, ts, {color: C.ink, accent: C.crimson});
  const py = ty + ts * .3 + 34 * u; box(card, x, py, inner - 130, 22, {fill: C.fog, r: 11}); const prog = box(card, x, py, 0, 22, {fill: C.crimson, r: 11});
  const cnt = text(card, x + inner, py + 22, `0/${n}`, {font: F.mono, weight: 700, size: 30, color: C.ink, anchor: 'end'});
  const cardIn = spring(card, {cx: W / 2, cy: top + ch / 2, at: 0, dy: 220, from: .7, rot: 4, bob: 2});
  const at = i => props.times?.[i] ?? .5 + i * (props.step ?? .45), done = i => i < n - 1 ? at(i + 1) : at(i) + .7;
  const is = Math.min(rh * .46, fit(items, inner - 200, 70)), y0 = top + headH;
  const rows = items.map((s, i) => {
    const r = card.append('g'), y = y0 + i * rh, cy = y + rh / 2, hi = box(r, M + 22, y + 6, w - 44, rh - 12, {fill: C.paper, r: 28}), bz = Math.min(64, rh * .5);
    box(r, x, cy - bz / 2, bz, bz, {fill: C.card, r: 18, stroke: C.ink, sw: 5}); const fb = r.append('g'); box(fb, x - 2.5, cy - bz / 2 - 2.5, bz + 5, bz + 5, {fill: C.crimson, r: 20}); const ck = check(fb, x + bz / 2, cy, bz * .72);
    const tx = line(st, r, s, x + bz + 34, cy + capH(is) / 2, is, {color: C.ink, accent: C.crimson});
    const strike = r.append('rect').attr('x', x + bz + 28).attr('y', cy - 3).attr('height', 6).attr('rx', 3).attr('fill', C.ink).attr('width', 0);
    text(r, x + inner, cy + 10, pad(i + 1), {font: F.mono, weight: 500, size: 28, color: C.mute, anchor: 'end'});
    return {r, hi, tx, fb, ck, strike, cx: x + bz / 2, cy};
  });
  return {seek(t) {
    pg.seek(t, 0, out); cardIn(t, out); hd.set(span(t, .1, .45), 0);
    let k = 0;
    rows.forEach((r, i) => {
      const q = span(t, at(i), .45), e = POP(q), d = span(t, done(i), .35), live = t >= at(i) && t < done(i); if (t >= done(i)) k++;
      r.r.attr('transform', `translate(${((1 - e) * 260).toFixed(1)} 0) rotate(${((1 - e) * 4).toFixed(2)} ${r.cx} ${r.cy})`).attr('opacity', Math.min(1, q * 5));
      r.tx.set(q, 0); r.hi.attr('opacity', live ? 1 : 0);
      r.fb.attr('opacity', d > 0 ? 1 : 0).attr('transform', `translate(${r.cx} ${r.cy}) scale(${(d > 0 ? .4 + .6 * POP(d) : 0).toFixed(3)}) translate(${-r.cx} ${-r.cy})`); r.ck.draw(ease(span(t, done(i) + .08, .25)));
      const struck = d > 0 && i < n - 1; r.strike.attr('width', struck ? (r.tx.w + 12) * glide(span(t, done(i) + .05, .3)) : 0).attr('opacity', .5); r.tx.g.attr('opacity', q <= 0 ? 0 : struck ? .5 : 1);
    });
    const p = rows.reduce((s, _, i) => s + glide(span(t, done(i), .35)), 0) / Math.max(1, n);
    prog.attr('width', (inner - 130) * p).attr('opacity', p > .01 ? 1 : 0); cnt.text(`${k}/${n}`);
  }};
}

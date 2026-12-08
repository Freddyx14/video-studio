import {C, F, M, stage, g, text, lines, scribble, fit, capH, span, ease, POP, mix} from '../../kit.js';
import {page, scAll, outOf, box, spring, hearts, check, keyRect} from './_local.js';

// The follow tap: the closing lines spring in (*key* word red italic), a profile card pops up with the handle and the
// action, a finger taps the red plus button, it flips to a tick and hearts keep floating; the sign-off is a ticket stub.
// Props: lines, action, handle, strip, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {lines: ['Follow', 'for *more*'], action: 'New video every week', handle: '@yourname', strip: 'See you next time', labels: ['last tap', '+1', '', ''], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .72 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), arr = scAll(props.lines), cx = W / 2, lift = st.url('lift');
  const ch = 220 * u, sh = props.strip ? 140 * u : 0, lead = 1.12;
  const size = Math.min(fit(arr, w, sq ? 170 : 230), (pg.h - 130 * u - 90 * u - ch - sh - 80 * u) / (arr.length * lead + .2)), bh = capH(size) + (arr.length - 1) * size * lead + size * .24, top = pg.mid - (bh + 90 * u + ch + (sh ? sh + 60 * u : 0)) / 2;
  const hd = lines(st, st.root, arr, cx, top, size, {anchor: 'middle', leading: lead});
  let circ = null; arr.forEach((s, i) => { const k = !circ && keyRect(s, hd.rows[i], size); if (k) circ = scribble(st.root, k.x0 + k.w / 2, top + hd.cap + i * hd.pitch - size * .26, Math.min(k.w / 2 + 24, k.x0 + k.w / 2 - 14, W - 14 - k.x0 - k.w / 2), size * .6, {width: 9}); });
  const y = top + bh + 90 * u, prof = g(st), r = 66 * u, my = y + ch / 2; box(prof, M, y, w, ch, {r: 52, shadow: lift});
  const handle = String(props.handle ?? ''), ax = M + 46 + r;
  const halo = prof.append('circle').attr('cx', ax).attr('cy', my).attr('r', r + 8).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 6).attr('stroke-dasharray', '40 9');
  prof.append('circle').attr('cx', ax).attr('cy', my).attr('r', r - 4).attr('fill', C.night);
  text(prof, ax, my + r * .36, handle.replace(/^@/, '').slice(0, 1).toUpperCase(), {font: F.grot, weight: 900, size: r, color: C.card, anchor: 'middle'});
  const bw = 190 * u, bx = W - M - 40 - bw / 2, tx = ax + r + 36, tw = bx - bw / 2 - 30 - tx, ho = {font: F.grot, weight: 800}, ao = {font: F.grot, weight: 600}, action = String(props.action ?? '');
  if (handle) text(prof, tx, my - (action ? 6 : -16), handle, {...ho, size: Math.min(56 * u + 4, fit(handle, tw, 62, ho)), color: C.ink});
  if (action) text(prof, tx, my + 46, action, {...ao, size: Math.max(24, Math.min(34, fit(action, tw, 34, ao))), color: C.umber});
  const btn = prof.append('g'), bf = box(btn, bx - bw / 2, my - 54 * u, bw, 108 * u, {fill: C.crimson, r: 54 * u});
  const plus = btn.append('path').attr('d', `M${bx - 26} ${my}h52M${bx} ${my - 26}v52`).attr('stroke', C.card).attr('stroke-width', 12).attr('stroke-linecap', 'round');
  const tick = check(btn, bx, my, 70 * u);
  const end = .4 + arr.length * .13, tap = end + 1.05, profIn = spring(prof, {cx, cy: my, at: end + .1, dy: 220, from: .6, rot: -6, bob: 3});
  const fly = hearts(g(st), bx, my - 80, {at: tap + .15, n: 5, size: 46, rise: 260, spread: 40});
  const finger = g(st), ripple = finger.append('circle').attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 7), tip = finger.append('g');
  tip.append('circle').attr('r', 40).attr('fill', C.ink).attr('opacity', .28); tip.append('circle').attr('r', 25).attr('fill', C.card).attr('stroke', C.ink).attr('stroke-width', 6);
  let stIn = null;
  if (props.strip) {
    const sg = g(st), o = {font: F.mono, weight: 700, track: .08}, s = String(props.strip).toUpperCase(), fz = Math.min(30, fit(s, w - 200, 30, o)), sw = Math.min(w, Math.max(520, s.length * fz * .7 + 160)), sy = y + ch + 60 * u, h = sh - 30, x0 = cx - sw / 2;
    sg.append('path').attr('d', `M${x0} ${sy}H${x0 + sw}V${sy + h * .32}a${h * .18} ${h * .18} 0 0 0 0 ${h * .36}V${sy + h}H${x0}V${sy + h * .68}a${h * .18} ${h * .18} 0 0 0 0 ${-h * .36}Z`).attr('fill', C.night);
    text(sg, cx, sy + h / 2 + fz * .35, s, {...o, size: fz, color: C.card, anchor: 'middle'});
    stIn = spring(sg, {cx, cy: sy + h / 2, at: end + .4, dy: 140, rot: 10, tilt: -2.5, bob: 5, phase: 2});
  }
  return {seek(t) {
    pg.seek(t, 0, out); hd.seek(t, .1, out, .13); circ?.draw(out != null && t > out ? 0 : ease(span(t, end + .25, .45))); profIn(t, out); stIn?.(t, out);
    halo.attr('transform', `rotate(${(t * 40).toFixed(1)} ${ax} ${my})`);
    const done = t > tap, press = Math.sin(Math.PI * span(t, tap - .12, .3)), k = done ? .8 + .2 * POP(span(t, tap, .45)) : 1 - press * .12;
    btn.attr('transform', `translate(${bx} ${my}) scale(${k.toFixed(3)}) translate(${-bx} ${-my})`); bf.attr('fill', done ? C.night : C.crimson); plus.attr('opacity', done ? 0 : 1); tick.draw(span(t, tap + .05, .25));
    const a = ease(span(t, tap - .65, .5)), away = ease(span(t, tap + .35, .5)), fx = mix(mix(W - 40, bx + 14, a), W + 100, away), fy = mix(mix(my + 330, my + 14, a), my + 260, away);
    finger.attr('opacity', t > tap - .65 && t < tap + .85 && (out == null || t < out) ? 1 : 0); tip.attr('transform', `translate(${fx.toFixed(1)} ${fy.toFixed(1)}) scale(${(1 - press * .2).toFixed(3)})`);
    const q = span(t, tap, .5); ripple.attr('cx', bx).attr('cy', my).attr('r', 30 + q * 130).attr('opacity', q > 0 ? (1 - q).toFixed(3) : 0);
    fly(t, out);
  }};
}

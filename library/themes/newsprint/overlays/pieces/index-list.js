import {C, stage, line, fit, pad, span, leave, clamp, POP} from '../../kit.js';
import {pop, wob, mono, box, pill, strip} from './_np.js';

// A stack of index folders: each entry springs up as a folder with its own staggered tab; the newest (or `active`) one
// is pulled out of the stack, its tab turns red and its arrow button nudges.
// Props: title, items, step, startAt, x, y (top), w, size, field, active.
export const meta = {duration: 5, live: true};
export const defaults = {title: 'open tabs', items: ['The raw take', 'The cut', 'The *finished* reel'], step: .45, startAt: .2, x: 90, y: 260, w: 870, size: 76, field: 'paper', active: null};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 90, y = props.y ?? 260, w = props.w ?? 870, items = [].concat(props.items ?? []), dark = ['ink', 'wine', 'maroon'].includes(props.field);
  const size = fit(items, w - 200, props.size ?? 76), body = Math.max(118, size * 1.62), tabH = 52, pitch = body + tabH - 8, top = y + 82;
  const rows = items.map((it, i) => { const ry = top + i * pitch, g = st.root.append('g'), inner = g.append('g'), tx = x + 26 + (i % 3) * 200, bg = dark ? C.night : C.card;
    const tab = inner.append('path').attr('d', `M${tx} ${ry + tabH + 10}V${ry + 18}q0 -18 18 -18h124q18 0 22 18l12 36v10z`).attr('fill', bg);
    box(st, inner, x, ry + tabH - 4, w, body, {fill: bg, r: 22}); tab.raise();
    const no = mono(inner, tx + 78, ry + 38, pad(i + 1), {size: 30, weight: 700, anchor: 'middle', color: dark ? C.paper : C.ink});
    const ln = line(st, inner, it, x + 40, ry + tabH + body / 2 + size * .34, size, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson});
    const go = inner.append('g'), ax = x + w - 66, ay = ry + tabH + body / 2 - 4; go.append('circle').attr('cx', ax).attr('cy', ay).attr('r', 38).attr('fill', C.crimson); const arr = go.append('path').attr('d', `M${ax - 16} ${ay}h30m-13 -14l14 14l-14 14`).attr('fill', 'none').attr('stroke', C.card).attr('stroke-width', 7).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    return {g, inner, tab, no, ln, go, arr, ax, ay, bg, cy: ry + tabH + body / 2, at: (props.startAt ?? .2) + i * (props.step ?? .45)}; });
  const title = props.title ? pill(st, st.root, x, y, strip(props.title).toLowerCase(), {size: 30, bg: C.night, fg: C.paper, dot: true}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const o = leave(t, life, .3), newest = props.active ?? rows.reduce((k, r, i) => t >= r.at ? i : k, -1);
    if (title) pop(title.g, title.cx, title.cy, span(t, 0, .4), {out: o, tilt: -2.5 + wob(t, 0, .8), dx: -200});
    rows.forEach((r, i) => { const on = i === newest, next = rows[i + 1], k = on ? POP(span(t, props.active != null ? r.at + .35 : r.at + .2, .5)) : i === newest - 1 && next && t >= next.at ? 1 - POP(span(t, next.at + .2, .4)) : 0;
      pop(r.g, x + w / 2, r.cy, span(t, r.at, .45), {out: clamp(o * 1.3 - i * .08), from: .7, rot: i % 2 ? 6 : -6, dy: 150, tilt: on ? -.7 + wob(t, i, .35) : .3});
      r.inner.attr('transform', `translate(${(k * 34).toFixed(1)} 0)`);
      r.ln.set(span(t, r.at + .1, .45));
      r.tab.attr('fill', on ? C.crimson : r.bg); r.no.attr('fill', on ? C.card : dark ? C.paper : C.ink);
      pop(r.go, r.ax, r.ay, on ? span(t, r.at + .25, .4) : 0, {from: .1, rot: -50, dy: 0}); r.arr.attr('transform', `translate(${(Math.max(0, Math.sin(t * 5)) * 7).toFixed(1)} 0)`); });
  }};
}

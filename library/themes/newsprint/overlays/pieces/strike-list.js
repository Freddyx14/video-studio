import {C, stage, card, line, fit, span, ease, leave, clamp} from '../../kit.js';
import {pop, wob, marker, pill, box, strip} from './_np.js';

// Things you no longer need, as app cards: each springs in on its own card with a red icon tile; at its `strike` time a
// marker scrawls through it, a round black cross stamps on and the card sags crooked and fades back.
// Items may carry an `icon` (app | timeline | file | clock). Props: title, items [{label, at, strike, icon}], x, y (top), w, size, field, foot.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'delete these', items: [{label: 'Editing app', at: .2, strike: .9, icon: 'app'}, {label: 'Timeline', at: .6, strike: 1.5, icon: 'timeline'}, {label: 'Export queue', at: 1, strike: 2.1, icon: 'clock'}], x: 100, y: 260, w: 880, size: 76, field: 'paper', foot: ''};

const ICONS = {
  app: (g, s) => { g.append('rect').attr('x', s * .18).attr('y', s * .22).attr('width', s * .64).attr('height', s * .56).attr('rx', s * .08); g.append('path').attr('d', `M${s * .18} ${s * .38}H${s * .82}M${s * .43} ${s * .47}l${s * .17} ${s * .1}l${-s * .17} ${s * .1}z`); },
  timeline: (g, s) => g.append('path').attr('d', `M${s * .18} ${s * .32}h${s * .34}M${s * .4} ${s * .52}h${s * .42}M${s * .22} ${s * .72}h${s * .3}M${s * .62} ${s * .18}v${s * .66}`),
  file: (g, s) => g.append('path').attr('d', `M${s * .28} ${s * .18}h${s * .28}l${s * .18} ${s * .18}v${s * .46}h${-s * .46}z`),
  clock: (g, s) => { g.append('circle').attr('cx', s / 2).attr('cy', s / 2).attr('r', s * .32); g.append('path').attr('d', `M${s / 2} ${s * .3}v${s * .2}l${s * .14} ${s * .1}`); },
};
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 100, y = props.y ?? 260, w = props.w ?? 880, items = props.items ?? [];
  const max = props.size ?? 76, size = fit(items.map(i => i.label), w - 340, max), rh = Math.max(132, size * 1.65), pitch = rh + 22, top = y + (props.title ? 86 : 0);
  const rows = items.map((it, i) => { const ry = top + i * pitch, rx = x + (i % 2 ? 22 : -10), cd = card(st, st.root, {x: rx, y: ry, w, h: rh, field: props.field, radius: 34}), f = cd.f, is = Math.min(100, rh - 36);
    const tile = cd.body.append('g'); box(st, tile, rx + 20, ry + (rh - is) / 2, is, is, {fill: C.crimson, r: 24, shadow: false});
    const ig = tile.append('g').attr('transform', `translate(${rx + 20} ${ry + (rh - is) / 2})`).attr('fill', 'none').attr('stroke', C.card).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    (ICONS[it.icon] ?? ICONS.app)(ig, is);
    const tx = rx + is + 52, ln = line(st, cd.body, it.label, tx, ry + rh / 2 + size * .36, size, {color: f.fg, accent: f.accent}), my = ry + rh / 2 + 4;
    const veil = cd.body.append('rect').attr('x', rx).attr('y', ry).attr('width', w).attr('height', rh).attr('rx', 34).attr('fill', C.stone);
    const sw = marker(cd.body, [[tx - 14, my + 14], [tx + ln.w * .5, my - 14], [tx + ln.w + 22, my - 6], [tx + ln.w * .4, my + 8], [tx + 20, my + 22], [tx + ln.w + 6, my + 12]], {width: 9});
    const x1 = rx + w - 70, no = cd.body.append('g'); no.append('circle').attr('cx', x1).attr('cy', ry + rh / 2).attr('r', 40).attr('fill', C.night); no.append('path').attr('d', `M${x1 - 14} ${ry + rh / 2 - 14}l28 28m0 -28l-28 28`).attr('stroke', C.card).attr('stroke-width', 8).attr('stroke-linecap', 'round');
    return {it, cd, ln, tile, sw, no, veil, x1, rx, tx: rx + 20 + is / 2, cy: ry + rh / 2, i}; });
  const title = props.title ? pill(st, st.root, x, y, strip(props.title).toLowerCase(), {size: 30, bg: C.night, fg: C.paper, dot: true}) : null;
  const foot = props.foot ? pill(st, st.root, x + w / 2, top + items.length * pitch + 12, strip(props.foot).toLowerCase(), {size: 30, anchor: 'middle'}) : null, last = Math.max(0, ...items.map(i => i.strike ?? 0));
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const o = leave(t, life, .3);
    if (title) pop(title.g, title.cx, title.cy, span(t, 0, .4), {out: o, tilt: -2.5 + wob(t, 0, .8), dx: -200});
    for (const r of rows) {
      const at = r.it.at ?? 0, s = r.it.strike == null ? 0 : span(t, r.it.strike, .3), sag = r.it.strike == null ? 0 : span(t, r.it.strike + .18, .5), tilt = (r.i % 2 ? 1 : -1) * (.4 + sag * .5) + wob(t, r.i, .15);
      r.cd.set({a: span(t, at, .45), b: clamp(o * 1.3 - r.i * .08)}); r.cd.g.attr('transform', `rotate(${(t > at ? tilt : 0).toFixed(2)} ${r.rx + w / 2} ${r.cy})`);
      r.ln.set(span(t, at + .08, .4)); r.sw.draw(s); r.veil.attr('opacity', ease(sag) * .5);
      pop(r.tile, r.tx, r.cy, span(t, at + .1, .45), {from: .2, rot: -30, dy: 0, tilt: wob(t, r.i + 3, 2)});
      pop(r.no, r.x1, r.cy, r.it.strike == null ? 0 : span(t, r.it.strike + .14, .4), {from: 2.4, rot: -60, dy: 0});
    }
    if (foot) pop(foot.g, foot.cx, foot.cy, span(t, last + .3, .45), {out: o, tilt: 2});
  }};
}

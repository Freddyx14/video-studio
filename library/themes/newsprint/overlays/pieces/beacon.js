import {C, stage, tone, span, leave, clamp} from '../../kit.js';
import {pop, wob, grot, burst} from './_np.js';

// Two alert badges ringing in the top corners: a fat round sticker with a bell at each point, red and black. They take
// turns: the bell shakes, rings ripple out, marker strokes fly and an alert bubble bounces.
// Props: left [x, y], right [x, y], size, rate, colors [first, second], reach (how far the rings spread).
export const meta = {duration: 2.5, live: true};
export const defaults = {left: [140, 340], right: [940, 340], size: 66, rate: 2, colors: ['crimson', 'night'], reach: 520};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), s = Math.max(50, props.size ?? 66), life = props.life ?? meta.duration, reach = props.reach ?? 520, rate = props.rate ?? 2;
  const lamps = [[props.left ?? defaults.left, (props.colors ?? defaults.colors)[0], 0, 1], [props.right ?? defaults.right, (props.colors ?? defaults.colors)[1], .5, -1]].map(([pt, c, phase, dir]) => {
    const [x, y] = pt, col = tone(c), g = st.root.append('g');
    const rings = [0, 1].map(() => g.append('circle').attr('cx', x).attr('cy', y).attr('fill', 'none').attr('stroke', col));
    const body = g.append('g'); body.append('circle').attr('cx', x).attr('cy', y).attr('r', s * 1.2).attr('fill', C.card).attr('filter', st.url('lift')); body.append('circle').attr('cx', x).attr('cy', y).attr('r', s).attr('fill', col);
    const bell = body.append('g');
    bell.append('path').attr('d', `M${x - s * .5} ${y + s * .3}q${s * .14} ${-s * .14} ${s * .14} ${-s * .42}a${s * .36} ${s * .42} 0 0 1 ${s * .72} 0q0 ${s * .28} ${s * .14} ${s * .42}z`).attr('fill', C.card).attr('stroke', C.card).attr('stroke-width', s * .08).attr('stroke-linejoin', 'round');
    bell.append('circle').attr('cx', x).attr('cy', y + s * .48).attr('r', s * .13).attr('fill', C.card); bell.append('circle').attr('cx', x).attr('cy', y - s * .57).attr('r', s * .09).attr('fill', C.card);
    const bx = x + dir * s * .86, by = y - s * .86, badge = g.append('g'); badge.append('circle').attr('cx', bx).attr('cy', by).attr('r', s * .44).attr('fill', C.blush).attr('stroke', C.card).attr('stroke-width', 6); grot(badge, bx, by + s * .19, '!', {size: s * .56, weight: 900, anchor: 'middle'});
    const sp = burst(g, x, y, {n: 6, r: s * 1.35, len: s * .55, color: col, width: s * .13, phase: .3});
    return {g, rings, body, bell, badge, sp, x, y, bx, by, phase, dir};
  });
  return {seek(t) {
    const o = leave(t, life, .25);
    lamps.forEach((l, i) => { const u = (t * rate / 2 + l.phase) % 1, live = u < .5 ? 1 - u * 2 : 0;
      pop(l.g, l.x, l.y, span(t, i * .08, .45), {out: o, from: .1, rot: l.dir * -40, dy: 0, side: -l.dir, scale: 1 + live * .08});
      l.body.attr('transform', `rotate(${wob(t, i, 3, 3).toFixed(2)} ${l.x} ${l.y})`);
      l.bell.attr('transform', `rotate(${(Math.sin(t * 38) * 24 * live).toFixed(2)} ${l.x} ${l.y - s * .55})`);
      l.rings.forEach((r, k) => { const q = clamp(((t * rate / 2 + l.phase + k * .22) % 1) * 1.8); r.attr('r', s * 1.25 + q * reach * .22).attr('stroke-width', 10 * (1 - q)).attr('opacity', q < 1 ? 1 - q : 0); });
      l.sp.set(clamp(u * 2.4)); pop(l.badge, l.bx, l.by, span(t, .2 + i * .1, .4), {from: .1, rot: 40, dy: 0, scale: 1 + live * .3}); });
  }};
}

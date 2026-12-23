import {C, stage, brackets, span, ease, leave, tone} from '../../kit.js';
import {mono, line, ring, box, flick} from './_hud.js';

// Two alert radars for the top corners: each a small scope with tick ring and crosshair, a sweeping beam with a fading
// wake that throws a long wedge of its colour, and an ALERT flag; the two light in turn. Made for the theme's
// siren_beams effect on the footage. Props: left [x, y], right [x, y], size, rate, colors, reach.
export const meta = {duration: 2.5, live: true};
export const defaults = {left: [150, 330], right: [930, 330], size: 54, rate: 2, colors: [C.crimson, C.ink], reach: 520};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), s = props.size ?? 54, life = props.life ?? meta.duration, reach = props.reach ?? 520, R = s * 1.45;
  const lamps = [[props.left ?? defaults.left, tone((props.colors ?? defaults.colors)[0]), 0, 1, 'A'], [props.right ?? defaults.right, tone((props.colors ?? defaults.colors)[1]), .5, -1, 'B']].map(([pt, col, phase, dir, id]) => {
    const [x, y] = pt, g = st.root.append('g'), gid = st.uid('beam'), gr = st.defs.append('radialGradient').attr('id', gid).attr('gradientUnits', 'userSpaceOnUse').attr('cx', x).attr('cy', y).attr('r', reach);
    gr.append('stop').attr('offset', 0).attr('stop-color', col).attr('stop-opacity', .55); gr.append('stop').attr('offset', 1).attr('stop-color', col).attr('stop-opacity', 0);
    const beam = g.append('path').attr('d', `M${x} ${y}L${x + reach} ${y - reach * .14}L${x + reach} ${y + reach * .02}Z`).attr('fill', `url(#${gid})`);
    const disc = ring(g, x, y, R, {fill: C.night, stroke: col, sw: 3}).attr('fill-opacity', .9);
    ring(g, x, y, R * .55, {stroke: col, sw: 2}).attr('opacity', .45); line(g, x - R, y, x + R, y, col, 1.5).attr('opacity', .45); line(g, x, y - R, x, y + R, col, 1.5).attr('opacity', .45);
    ring(g, x, y, R + 12, {stroke: col, sw: 8}).attr('stroke-dasharray', `3 ${((R + 12) * Math.PI * 2 / 32 - 3).toFixed(2)}`).attr('opacity', .7);
    const sweep = g.append('g'); for (let i = 0; i < 12; i++) { const a = -dir * i * 7 * Math.PI / 180; line(sweep, x, y, x + Math.cos(a) * R, y + Math.sin(a) * R, col, i ? 8 : 4).attr('opacity', i ? .45 * (1 - i / 12) : 1); }
    const core = ring(g, x, y, s * .2, {fill: col});
    const flag = g.append('g'); box(flag, x - 74, y + R + 28, 148, 44, {fill: C.night, stroke: col}); mono(flag, x, y + R + 59, `ALERTA ${id}`, {size: 24, color: col, anchor: 'middle', weight: 700});
    const lock = brackets(g, x - R - 24, y - R - 24, R * 2 + 48, R * 2 + 48, {len: 24, color: col});
    return {g, beam, disc, sweep, core, flag, lock, x, y, phase, dir};
  });
  return {seek(t) {
    const on = flick(t, 0, .25) * (1 - ease(leave(t, life, .25))), rate = props.rate ?? 2;
    for (const l of lamps) { const hot = (t * rate + l.phase) % 1 < .5, ang = l.dir * t * rate * 240 + (l.dir > 0 ? 40 : 140);
      l.g.attr('opacity', on); l.beam.attr('transform', `rotate(${ang.toFixed(1)} ${l.x} ${l.y})`).attr('opacity', hot ? .95 : .2); l.sweep.attr('transform', `rotate(${ang.toFixed(1)} ${l.x} ${l.y})`);
      l.disc.attr('stroke-width', hot ? 7 : 3); l.core.attr('r', s * (hot ? .26 : .14)); l.flag.attr('opacity', hot ? 1 : .35); l.lock.g.attr('opacity', hot ? 1 : 0); }
  }};
}

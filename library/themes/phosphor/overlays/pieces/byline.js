import {M, stage, line, measure, fit, span} from '../../kit.js';
import {panel, mono, shape, box, ring, hex, typeOn, flick, blink, clean, mw} from './_hud.js';

// An identity lock: a small terminal tag opens from a bright line with a hex node whose ring keeps turning; the role
// types as a "whoami" line and the name types behind a block cursor, with a live signal lamp.
// Props: role, name, y (top), field (paper|ink|wine), size.
export const meta = {duration: 3.5, live: true};
export const defaults = {role: 'edited by', name: 'a *machine*', y: 1250, field: 'paper', size: 70};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), y = props.y ?? 1250, role = `> whoami --${clean(props.role).toLowerCase().replace(/\s+/g, '-')}`;
  const x = M, size = fit(props.name, 945 - x - 190 - 70, props.size ?? 70), h = 164;
  const w = Math.min(945 - x, 190 + Math.max(measure(props.name, size) + size * .5, mw(role, 28)) + 50);
  const p = panel(st, {x, y, w, h, field: props.field}), f = p.f, cx = x + 92, cy = y + h / 2;
  shape(p.body, hex(cx, cy, 46), {stroke: f.accent, sw: 3});
  const orbit = ring(p.body, cx, cy, 64, {stroke: f.line, sw: 5}).attr('stroke-dasharray', '38 14 6 14');
  const core = shape(p.body, hex(cx, cy, 22), {fill: f.accent});
  const rl = mono(p.body, x + 190, y + 56, '', {size: 28, color: f.sub});
  const nm = line(st, p.body, props.name, x + 190, y + 130, size, {color: f.fg, accent: f.accent});
  const lamp = box(p.body, x + w - 34, y + 18, 14, 14, {fill: f.accent});
  const life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life, .3); orbit.attr('transform', `rotate(${(t * 55).toFixed(1)} ${cx} ${cy})`);
    core.attr('opacity', flick(t, .25) * (.55 + .45 * Math.sin(t * 4) ** 2));
    typeOn(rl, role, span(t, .2, .4)); nm.set(span(t, .45, .45)); lamp.attr('opacity', flick(t, .35) * blink(t, 1.2));
  }};
}

import {C, F, stage, g, text, measure, capH, fieldOf, up, hash, span, glide, ease, leave} from '../../kit.js';
import {sc, crt, blink} from './_local.js';

// A data ticker across the footage: a dark band opens from a bright line, marching dashes along both edges, the phrase
// streams through it, alternately in heavy type and lime mono capitals with little level bars between; a lime tab at the
// left holds the sub line behind a blinking square. Props: text, sub, y (centre), height, speed, tilt, field.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'New episode', sub: 'live now', y: 1330, height: 104, speed: 1, tilt: 0, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), W = 1080, f = fieldOf(props.field ?? 'paper'), h = Math.max(72, props.height ?? 104), cy = props.y ?? 1330, y = cy - h / 2, str = sc(props.text).replace(/\*/g, '');
  const band = g(st), outer = band.append('g'), lime = f.name === 'wine', hot = lime ? C.paper : f.accent; if (props.tilt) outer.attr('transform', `rotate(${props.tilt} ${W / 2} ${cy})`);
  outer.append('rect').attr('x', -60).attr('y', y).attr('width', W + 120).attr('height', h).attr('fill', f.name === 'paper' ? C.card : f.bg).attr('fill-opacity', .96);
  const edges = [y + 2, y + h - 2].map(yy => outer.append('line').attr('x1', -60).attr('x2', W + 60).attr('y1', yy).attr('y2', yy).attr('stroke', hot).attr('stroke-width', 4).attr('stroke-dasharray', '26 12'));
  const size = Math.max(38, (h - 24) * .62), by = cy + capH(size) / 2, run = outer.append('g'), ha = {font: F.grot, weight: 800}, hb = {font: F.mono, weight: 700};
  const wa = measure(str, size, ha), wb = measure(up(str), size * .9, hb), sep = 120, P = wa + wb + 2 * sep, reps = Math.ceil(W / P) + 2, bars = [];
  for (let i = 0; i < reps; i++) { text(run, i * P, by, str, {...ha, size, color: f.fg}); text(run, i * P + wa + sep, by, up(str), {...hb, size: size * .9, color: hot});
    for (const bx of [i * P + wa, i * P + wa + sep + wb]) for (let k = 0; k < 4; k++) bars.push({n: bars.length % 8, node: run.append('rect').attr('x', bx + 34 + k * 14).attr('width', 8).attr('fill', C.mute)}); }
  const sub = props.sub ? up(props.sub) : '', so = {font: F.mono, weight: 700, track: .06}, tw = sub ? measure(sub, 28, so) + 128 : 0, tab = sub ? outer.append('g') : null;
  let led = null;
  if (tab) { tab.append('rect').attr('x', -60).attr('y', y).attr('width', 60 + tw).attr('height', h).attr('fill', lime ? C.paper : C.crimson); led = tab.append('rect').attr('x', 62).attr('y', cy - 9).attr('width', 18).attr('height', 18).attr('fill', lime ? C.crimson : C.night); text(tab, 98, cy + 10, sub, {...so, size: 28, color: lime ? C.crimson : C.night}); }
  const life = props.life ?? meta.duration, flash = outer.append('rect').attr('x', -60).attr('y', y).attr('width', W + 120).attr('height', h).attr('fill', C.crimson);
  return {seek(t) {
    const a = glide(span(t, 0, .35)), b = leave(t, life, .3);
    crt(band, W / 2, cy, b > 0 ? b : (1 - a) * .98); if (t <= 0) band.attr('opacity', 0);
    flash.attr('opacity', .85 * Math.max(1 - span(t, 0, .22), ease(b)));
    edges.forEach((e, i) => e.attr('stroke-dashoffset', ((i ? 1 : -1) * t * 90).toFixed(1)));
    run.attr('transform', `translate(${(tw - ((t * 130 * (props.speed ?? 1)) % P)).toFixed(1)} 0)`);
    bars.forEach(r => { const hh = 8 + hash(r.n, Math.floor(t * 9)) * (h - 52); r.node.attr('y', cy - hh / 2).attr('height', hh); });
    tab?.attr('opacity', t > .22 ? 1 : 0); led?.attr('opacity', .2 + .8 * blink(t, 1.5));
  }};
}

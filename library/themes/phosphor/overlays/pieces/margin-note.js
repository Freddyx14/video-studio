import {C, stage, brackets, span, glide, leave, mix} from '../../kit.js';
import {panel, mono, ring, shape, flick, blink, clean, mw} from './_hud.js';

// A reticle callout: a rotating target closes onto a point of the picture, an elbow leader draws from it to a small
// terminal comment where the note types behind a cursor. Props: label, note, x, y (box top-left), w,
// to [x, y] (the target; null = no pointer), size, field.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'note', note: 'tighter here', x: 90, y: 1250, w: 500, to: [760, 1110], size: 44, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 90, y = props.y ?? 1250, w = props.w ?? 500, size = props.size ?? 44, to = props.to, pd = 30;
  const rows = []; let cur = '';
  for (const wd of clean(props.note).split(/\s+/)) { const next = cur ? `${cur} ${wd}` : wd; if (cur && mw(next, size) > w - pd * 2 - 30) { rows.push(cur); cur = wd; } else cur = next; }
  if (cur) rows.push(cur);
  const h = 98 + rows.length * size * 1.3, under = st.root.append('g').style('filter', `drop-shadow(0 0 6px ${C.night})`);
  let lead = null, tgt = null, cross = null, br = null, len = 0;
  if (to) { const sx = to[0] < x ? x : to[0] > x + w ? x + w : x + w * .75, side = sx === x || sx === x + w, sy = side ? y + h / 2 : to[1] < y ? y : y + h, mx = side ? mix(sx, to[0], .5) : sx, my = side ? to[1] : mix(sy, to[1], .5);
    lead = shape(under, side ? `M${sx} ${sy}H${mx}L${to[0]} ${my}` : `M${sx} ${sy}V${my}L${to[0]} ${to[1]}`, {stroke: C.crimson, sw: 3});
    tgt = under.append('g'); cross = ring(tgt, to[0], to[1], 34, {stroke: C.crimson, sw: 4}).attr('stroke-dasharray', '34 19.4'); ring(tgt, to[0], to[1], 7, {fill: C.crimson});
    br = brackets(tgt, to[0] - 52, to[1] - 52, 104, 104, {len: 20}); len = lead.node().getTotalLength(); }
  const p = panel(st, {x, y, w, h, field: props.field, title: props.label, pad: pd});
  const lamp = mono(p.body, x + w - pd, y + 46, '●', {size: 26, color: p.f.accent, anchor: 'end'});
  const nodes = rows.map((r, i) => mono(p.body, x + pd, y + 122 + i * size * 1.3, '', {size, color: p.f.fg})), total = rows.join('').length;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const q = leave(t, life, .26); p.seek(t, life, .26); lamp.attr('opacity', blink(t, 1.4));
    let left = Math.round(total * span(t, .35, .6)); rows.forEach((r, i) => { const n = Math.max(0, Math.min(r.length, left)); left -= n; nodes[i].text(r.slice(0, n) + (n > 0 && n < r.length ? '█' : '')); });
    if (to) { const a = glide(span(t, .2, .45)), l = glide(span(t, .4, .35)) * (1 - q), gap = 52 + (1 - a) * 90 + Math.sin(t * 5) * 3;
      tgt.attr('opacity', flick(t, .2) * (1 - q)); br.set(to[0] - gap, to[1] - gap, gap * 2, gap * 2); cross.attr('transform', `rotate(${(t * 90).toFixed(1)} ${to[0]} ${to[1]})`);
      lead.attr('stroke-dasharray', len).attr('stroke-dashoffset', len * (1 - l)).attr('opacity', l > 0 ? 1 : 0); }
  }};
}

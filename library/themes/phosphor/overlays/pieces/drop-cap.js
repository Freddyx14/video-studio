import {F, stage, text, measure, span, hash} from '../../kit.js';
import {panel, mono, box, flick, blink, clean} from './_hud.js';

// A console readout of a paragraph: the first letter boots up in a big lit memory cell (decoding through glyphs),
// and the rest streams out beside and under it behind a block cursor. Props: kicker, text, x, y (top), w, size, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {kicker: 'cat story.log', text: 'One recording went in. A finished reel came out, and nobody opened an editor.', x: 90, y: 250, w: 900, size: 54, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 90, y = props.y ?? 250, w = props.w ?? 900, pd = 40, size = props.size ?? 54, str = clean(props.text), cap = str[0] ?? 'A', o = {font: F.grot, weight: 500};
  const cell = size * 3.1, pitch = size * 1.28, top = 108, words = str.slice(1).split(' '), rows = [];
  let cur = '';
  for (const wd of words) { const next = cur ? `${cur} ${wd}` : wd, max = w - pd * 2 - (rows.length < 3 ? cell + 30 : 0); if (cur && measure(next, size, o) > max) { rows.push(cur); cur = wd; } else cur = next; }
  if (cur) rows.push(cur);
  const h = top + Math.max(3.4, rows.length) * pitch + 80, p = panel(st, {x, y, w, h, field: props.field, title: props.kicker, tag: 'read'}), f = p.f;
  const bg = box(p.body, x + pd, y + top, cell, cell, {fill: f.accent});
  const big = text(p.body, x + pd + cell / 2, y + top + cell * .76, cap, {font: F.grot, weight: 900, size: cell * .76, anchor: 'middle', color: f.bg});
  const addr = mono(p.body, x + pd, y + top + cell + 36, '0x00', {size: 24, color: f.sub});
  const nodes = rows.map((r, i) => { const nx = x + pd + (i < 3 ? cell + 30 : 0), ny = y + top + size * .86 + i * pitch; return {r, x: nx, y: ny, n: text(p.body, nx, ny, '', {...o, size, color: f.fg}).style('white-space', 'pre')}; });
  const cursor = box(p.body, 0, 0, size * .36, size * .86, {fill: f.accent}), total = rows.join('').length;
  const foot = mono(p.body, x + w - pd, y + h - 28, '', {size: 24, color: f.sub, anchor: 'end'});
  const life = props.life ?? meta.duration, dur = Math.max(.6, Math.min(1.7, life - 1.6));
  return {seek(t) {
    p.seek(t, life);
    const boot = span(t, .2, .4), GL = '#%/<>=+*01';
    bg.attr('opacity', flick(t, .15)); big.text(boot >= 1 ? cap : GL[Math.floor(hash(1, Math.floor(t * 22)) * GL.length)]).attr('opacity', t < .2 ? 0 : 1);
    const q = span(t, .45, dur); let left = Math.round(total * q), cx = nodes[0]?.x ?? 0, cy = nodes[0]?.y ?? 0;
    for (const k of nodes) { const n = Math.max(0, Math.min(k.r.length, left)); left -= n; k.n.text(k.r.slice(0, n)); if (n) { cx = k.x + measure(k.r.slice(0, n), size, o) + 8; cy = k.y; } }
    cursor.attr('x', cx).attr('y', cy - size * .74).attr('opacity', t < .35 ? 0 : q < 1 ? 1 : blink(t, 1.6));
    addr.text(`0x${Math.round(q * 255).toString(16).toUpperCase().padStart(2, '0')}`).attr('opacity', flick(t, .4));
    foot.text(q >= 1 ? 'EOF ■' : `${Math.round(total * q)} chars`).attr('opacity', flick(t, .5));
  }};
}

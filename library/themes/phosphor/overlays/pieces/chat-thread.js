import {stage, span} from '../../kit.js';
import {panel, mono, box, flick, blink, clean, mw} from './_hud.js';

// A live agent log: a terminal where customer messages arrive as stamped input lines and the assistant answers,
// typed behind a block cursor beside a lime rail with a [ TAG ] for the queue it handled; a prompt keeps beating.
// Props: label, messages [{from: 'them'|'bot', text, at (s), tag}], typeFor (s per reply), x, y (top), w, size, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {label: 'joes_plumbing · agent log', x: 70, y: 250, w: 940, size: 36, field: 'paper', typeFor: .55,
  messages: [{from: 'them', text: 'Any slots Saturday?', at: .3}, {from: 'bot', text: 'Yes: 10am or 2pm. Book one?', at: .8, tag: 'Sales'},
             {from: 'them', text: 'Where’s my invoice?', at: 1.9}, {from: 'bot', text: 'Sent to your email just now.', at: 2.4, tag: 'Support'}]};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), x = p.x, y = p.y, w = p.w, pd = 36, size = p.size, lh = size * 1.34, room = w - pd * 2 - 60;
  const msgs = p.messages.map(m => { const rows = []; let cur = ''; for (const wd of clean(m.text).split(/\s+/)) { const next = cur ? `${cur} ${wd}` : wd; if (cur && mw(next, size) > room) { rows.push(cur); cur = wd; } else cur = next; } if (cur) rows.push(cur); return {...m, rows: rows.slice(0, 3)}; });
  const heights = msgs.map(m => 42 + m.rows.length * lh + 30);
  const h = 94 + heights.reduce((a, b) => a + b, 0) + 52;
  const pn = panel(st, {x, y, w, h, field: p.field, title: p.label, tag: 'en línea'}), f = pn.f;
  let cy = y + 94;
  const items = msgs.map((m, i) => {
    const bot = m.from === 'bot', g = pn.body.append('g'), who = bot ? 'agente <' : 'usuario >';
    mono(g, x + pd + 32, cy + 26, `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${String(12 + i * 7).padStart(2, '0')}  ${who}`, {size: 24, color: bot ? f.accent : f.sub, weight: 700});
    const tg = m.tag ? mono(g, x + w - pd, cy + 26, `[ ${clean(m.tag).toUpperCase()} ]`, {size: 24, color: f.accent, anchor: 'end', weight: 700}) : null;
    box(g, x + pd, cy + 6, 8, heights[i] - 32, {fill: bot ? f.accent : f.line});
    const nodes = m.rows.map((r, k) => mono(g, x + pd + 32, cy + 42 + size * .92 + k * lh, '', {size, color: f.fg}));
    const item = {m, g, nodes, tg, bot}; cy += heights[i]; return item;
  });
  const idle = mono(pn.body, x + pd, y + h - 26, '', {size: 26, color: f.sub});
  const life = p.life ?? meta.duration;
  return {seek(t) {
    pn.seek(t, life);
    let busy = false;
    for (const it of items) {
      it.g.attr('opacity', flick(t, it.m.at));
      const q = it.bot ? span(t, it.m.at + .12, p.typeFor) : span(t, it.m.at + .06, .22), total = it.m.rows.join('').length; let left = Math.round(total * q);
      if (it.bot && q > 0 && q < 1) busy = true;
      it.m.rows.forEach((r, k) => { const n = Math.max(0, Math.min(r.length, left)); left -= n; it.nodes[k].text(r.slice(0, n) + (n > 0 && n < r.length ? '█' : '')); });
      it.tg?.attr('opacity', flick(t, it.m.at + .12 + p.typeFor));
    }
    idle.text(busy ? `> respondiendo${'.'.repeat(1 + Math.floor(t * 8) % 3)}` : '> escuchando █').attr('opacity', t < .3 ? 0 : busy ? 1 : .5 + .5 * blink(t, 1.2));
  }};
}

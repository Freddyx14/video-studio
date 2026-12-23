import {C, F, stage, typed, wrap, measure, span, leave} from '../../kit.js';
import {pop, wob, mono, grot, grotFit, box, pill, blink, strip} from './_np.js';

// A business's AI assistant answering customers on a dark phone surface: an app header with a live dot, customer
// messages springing in from the left, typing dots, then the assistant's white reply bubbles typing on the right, each
// stamped with a red tag (sales, support). Messages wrap to two lines at most.
// Props: label, messages [{from: 'them'|'bot', text, at (s), tag}], typeFor (s per reply), x, y (top), w, size, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {label: 'Joe’s Plumbing', x: 70, y: 250, w: 940, size: 40, field: 'ink', typeFor: .55,
  messages: [{from: 'them', text: 'Any slots Saturday?', at: .3}, {from: 'bot', text: 'Yes: 10am or 2pm. Book one?', at: .8, tag: 'Sales'},
             {from: 'them', text: 'Where’s my invoice?', at: 1.9}, {from: 'bot', text: 'Sent to your email just now.', at: 2.4, tag: 'Support'}]};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), x = p.x, y = p.y, w = p.w, pd = 36, size = p.size, light = ['stone', 'blush'].includes(p.field);
  const bg = light ? C.stone : C.night, fg = light ? C.ink : C.paper, o = {font: F.sans, weight: 600}, lh = size * 1.2, maxW = w * .76, padX = 30, padY = 18;
  const msgs = p.messages.map(m => { const rows = wrap(strip(m.text), size, maxW - padX * 2, o).slice(0, 2); return {...m, rows, bw: Math.max(m.tag ? 240 : 150, ...rows.map(r => measure(r, size, o) + padX * 2 + 6))}; });
  const heights = msgs.map(m => m.rows.length * lh + padY * 2 + (m.tag ? 34 : 0)), h = 140 + heights.reduce((a, b) => a + b + 18, 0) + 16;
  const all = st.root.append('g'); box(st, all, x, y, w, h, {fill: bg, r: 52});
  all.append('circle').attr('cx', x + pd + 34).attr('cy', y + 66).attr('r', 36).attr('fill', C.crimson); grot(all, x + pd + 34, y + 80, strip(p.label)[0] ?? 'A', {size: 40, weight: 900, anchor: 'middle', color: C.card});
  const name = strip(p.label); grot(all, x + pd + 90, y + 66, name, {size: grotFit(name, w - pd * 2 - 90 - 220, 38), color: fg});
  const live = all.append('circle').attr('cx', x + pd + 100).attr('cy', y + 94).attr('r', 7).attr('fill', C.crimson); mono(all, x + pd + 118, y + 102, 'en línea', {size: 24, color: light ? C.umber : C.fog});
  pill(st, all, x + w - pd, y + 42, 'agente de IA', {size: 26, anchor: 'end', shadow: false});
  all.append('line').attr('x1', x + pd).attr('x2', x + w - pd).attr('y1', y + 122).attr('y2', y + 122).attr('stroke', fg).attr('stroke-opacity', .15).attr('stroke-width', 3);
  let cy = y + 142;
  const items = msgs.map((m, i) => {
    const bot = m.from === 'bot', bh = m.rows.length * lh + padY * 2, bx = bot ? x + w - pd - m.bw : x + pd, g = all.append('g'), fill = bot ? C.card : light ? C.card : C.night2;
    box(st, g, bx, cy, m.bw, bh, {fill, r: 38, shadow: bot});
    g.append('path').attr('d', bot ? `M${bx + m.bw - 30} ${cy + bh - 8}q6 22 36 14q-20 -10 -14 -34z` : `M${bx + 30} ${cy + bh - 8}q-6 22 -36 14q20 -10 14 -34z`).attr('fill', fill);
    const lines = m.rows.map((r, k) => g.append('text').attr('x', bx + padX).attr('y', cy + padY + size * .94 + k * lh).attr('fill', bot ? C.ink : fg).style('font', `600 ${size}px ${F.sans}`).text(bot ? '' : r));
    const tg = m.tag ? pill(st, all, bx + m.bw - 18, cy + bh - 14, strip(m.tag).toLowerCase(), {size: 24, anchor: 'end'}) : null;
    const dots = bot ? [0, 1, 2].map(k => g.append('circle').attr('cx', bx + padX + 10 + k * 32).attr('r', 10).attr('fill', C.mute)) : [];
    const item = {m, g, lines, tg, dots, bot, cx: bot ? bx + m.bw : bx, my: cy + bh / 2}; cy += heights[i] + 18; return item;
  });
  const life = p.life ?? meta.duration;
  return {seek(t) {
    pop(all, x + w / 2, y + h / 2, span(t, 0, .45), {out: leave(t, life, .28), from: .7, rot: -3, dy: 160, tilt: wob(t, 0, .25)}); live.attr('opacity', blink(t, 1));
    for (const it of items) {
      pop(it.g, it.cx, it.my, span(t, it.m.at, .45), {from: .3, rot: it.bot ? 7 : -7, dx: it.bot ? 90 : -90, dy: 0});
      const typeAt = it.m.at + .28;
      if (it.bot) {
        const s = typed(it.m.rows.join('\n'), span(t, typeAt, p.typeFor)).split('\n');
        it.lines.forEach((ln, k) => ln.text(s[k] ?? ''));
        it.dots.forEach((d, k) => d.attr('cy', it.my - Math.max(0, Math.sin(t * 15 - k * 1.1)) * 12).attr('opacity', t < typeAt ? 1 : 0));
      }
      if (it.tg) pop(it.tg.g, it.tg.cx, it.tg.cy, span(t, typeAt + p.typeFor * .8, .4), {from: 2, rot: -30, dy: 0, tilt: -4});
    }
  }};
}

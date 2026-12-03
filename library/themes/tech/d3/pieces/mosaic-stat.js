import {card, heavy, figure, C, STEP, unit, photo, mono, label, up, span, snap, glide, fit} from './_card.js';

// Four stats in a 2x2 grid of glass cells. Each cell is ONE unit (index, figure, caption and an optional image move together):
// the cells spring in one by one, then each figure counts up in heavy white with a tracked caption. images: stills for the cells.
export const meta = {duration: 6};
export const defaults = {title: 'The year in numbers', unit: 'Channel summary', clear: false,
  items: [{label: 'Videos', value: '148'}, {label: 'Hours watched', value: '92K'}, {label: 'Countries', value: '64'}, {label: 'New subscribers', value: '31K'}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, items = (props.items ?? []).slice(0, 4), top = 250, bottom = 890, gap = 16, cw = (880 - gap) / 2, ch = (bottom - top - gap) / 2;
  const rank = [0, 3, 1, 2];
  const cells = items.map((d, i) => {
    const x = 60 + (i % 2) * (cw + gap), y = top + Math.floor(i / 2) * (ch + gap), v = String(d.value ?? '');
    const u = unit(st, root, {x, y, w: cw, h: ch, r: 44, from: [0, 28]});
    photo(st, u.g, {x, y, w: cw, h: ch, r: 44, image: (props.images ?? [])[i] ?? null, wash: (props.images ?? [])[i] ? .5 : .7});
    mono(u.g, x + cw - 32, y + 50, String(i + 1).padStart(2, '0'), {size: 17, anchor: 'end', color: C.dim});
    const size = Math.min(120, fit(v, cw * .74, 120)), num = heavy(u.g, x + 40, y + ch - 76, '', size);
    label(u.g, x + 42, y + ch - 36, up(d.label), {size: 17, track: .26, color: C.dim});
    u.g.append('rect').attr('x', x + 42).attr('y', y + 38).attr('width', 40).attr('height', 6).attr('rx', 3).attr('fill', C.accent);
    return {u, v, num, at: T + rank[i] * STEP * .5};
  });
  return {seek(t) {
    c.seek(t);
    for (const cl of cells) {
      cl.u.set(span(t, cl.at, .75));
      const q = snap(span(t, cl.at + STEP, STEP * 5)), x = cl.v.match(/-?[\d,]*\.?\d+/);
      cl.num.selectAll('tspan').text(x ? cl.v.slice(0, x.index) + figure(x[0].replace(/,/g, ''), q) + cl.v.slice(x.index + x[0].length) : cl.v);
    }
  }};
}

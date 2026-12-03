import {card, heavy, figure, fx, C, STEP, unit, photo, label, up, span, snap, glide, spring, fit} from './_card.js';

// One huge number in a single glass unit: card, figure, small dim unit and caption spring in and settle as one object, then the
// figure counts up in heavy tabular type. images: optional stills (the first fills the unit behind the figure).
// "2.4M views", "87% of people", "x3 faster".
export const meta = {duration: 5};
export const defaults = {title: 'In thirty days', unit: 'Channel total', value: '2.4M', label: 'Views', clear: false};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, value = String(props.value ?? '');
  const box = {x: 60, y: 250, w: 880, h: 630}, u = unit(st, root, {...box, r: 52, from: [0, 30]});
  photo(st, u.g, {...box, r: 52, image: (props.images ?? [])[0] ?? null, wash: (props.images ?? [])[0] ? .5 : .72});
  const m = value.match(/-?[\d,]*\.?\d+/), unitTxt = m ? (value.slice(0, m.index) + value.slice(m.index + m[0].length)).trim() : '';
  const num0 = m ? m[0] : value, size = fit(num0, unitTxt ? 600 : 760, 280), cy = box.y + box.h / 2 + size * .2;
  const numX = unitTxt ? 500 - Math.min(110, unitTxt.length * 30) : 500;
  const num = heavy(u.g, numX, cy, '', size, {anchor: 'middle'}).attr('filter', fx('glow'));
  if (unitTxt) heavy(u.g, 500 + Math.min(300, size * num0.length * .27), cy, unitTxt, size * .42, {anchor: 'start', color: C.dim});
  label(u.g, 500, cy + 84, up(props.label ?? ''), {size: 30, anchor: 'middle', track: .32, weight: 600});
  return {seek(t) {
    c.seek(t); u.set(span(t, T, .75));
    const q = snap(span(t, T + .45, STEP * 6));
    const txt = m ? figure(m[0].replace(/,/g, ''), q).replace(/\B(?=(\d{3})+(?!\d))/g, m[0].includes(',') ? ',' : '') : value;
    num.selectAll('tspan').text(txt);
  }};
}

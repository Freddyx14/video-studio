import {card, heavy, figure, C, STEP, unit, photo, bar, label, fx, up, span, snap, glide, spring, fit} from './_card.js';

// Two glass cards side by side with staggered tops, each ONE unit (label, value and optional image move together) gliding in from
// opposite ends; a small rounded VS pill sits on the seam and a split bar underneath shows the two as shares.
export const meta = {duration: 6};
export const defaults = {title: 'Short vs long', unit: 'Average views, thousands', clear: false,
  a: {label: 'Short form', value: 64}, b: {label: 'Long form', value: 36}};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, A = props.a ?? defaults.a, B = props.b ?? defaults.b;
  const L = {x: 80, y: 250, w: 410, h: 500}, R = {x: 510, y: 290, w: 410, h: 500};
  const side = (d, box, i) => {
    const u = unit(st, root, {...box, r: 48, from: [i ? 90 : -90, 0]});
    photo(st, u.g, {...box, r: 48, image: d.image ?? null, wash: d.image ? .5 : .66});
    const vs = Math.min(150, fit(figure(d.value), box.w * .78, 150)), cx = box.x + box.w / 2, cy = box.y + box.h / 2 + vs * .3;
    const val = heavy(u.g, cx, cy, '', vs, {anchor: 'middle'});
    label(u.g, cx, cy - vs * .78 - 34, up(d.label), {size: 22, anchor: 'middle', track: .3});
    u.g.append('rect').attr('x', cx - 28).attr('y', box.y + box.h - 48).attr('width', 56).attr('height', 6).attr('rx', 3).attr('fill', C.accent).attr('fill-opacity', i ? .6 : 1);
    return {d, u, val};
  };
  const s = [side(A, L, 0), side(B, R, 1)];
  const pill = root.append('g'), pw = 96, ph = 54;
  pill.append('rect').attr('x', -pw / 2).attr('y', -ph / 2).attr('width', pw).attr('height', ph).attr('rx', ph / 2).attr('fill', C.ink).attr('stroke', C.accent).attr('stroke-width', 3);
  heavy(pill, 0, 11, 'VS', 30, {anchor: 'middle'}); pill.attr('filter', fx('glow'));
  const tot = Math.max(1e-9, A.value + B.value), y = 850, wA = 840 * A.value / tot, gap = 10;
  const barA = bar(st, root, {x: 80, y, w: Math.max(20, wA - gap / 2), h: 22, track: false, color: null}), barB = bar(st, root, {x: 80 + wA + gap / 2, y, w: Math.max(20, 840 - wA - gap / 2), h: 22, track: false, color: 'violet'});
  const pa = label(root, 80, y + 64, '', {size: 20, track: .2, font: '"Space Mono"', weight: 700}), pb = label(root, 920, y + 64, '', {size: 20, anchor: 'end', track: .2, font: '"Space Mono"', weight: 700, color: C.dim});
  return {seek(t) {
    c.seek(t);
    s.forEach((o, i) => {
      o.u.set(span(t, T - .1 + i * STEP * .6, .75));
      o.val.selectAll('tspan').text(figure(o.d.value, snap(span(t, T + .5 + i * STEP, STEP * 6))));
    });
    const bs = spring(span(t, T + .5, STEP * 3));
    pill.attr('opacity', glide(bs * 3)).attr('transform', `translate(500 ${520}) scale(${Math.max(0, bs).toFixed(3)})`);
    const b = snap(span(t, T + .9, STEP * 4));
    barA.set(b); barB.set(b);
    pa.attr('opacity', glide(b * 3)).selectAll('tspan').text(Math.round(100 * A.value / tot) + '%');
    pb.attr('opacity', glide(b * 3)).selectAll('tspan').text(Math.round(100 * B.value / tot) + '%');
  }};
}

import {C, F, stage, unit, label, chip, span, glide, snap, count, up} from '../../kit.js';

// Frosted glass widgets float round the head, each one a unit that springs in, bobs gently and leaves: a ring gauge, a small bar chart,
// a pair of switches and a pill at the foot. Props: value (gauge number), caption, pill.
export const meta = {duration: 4, live: true};
export const defaults = {value: '38', caption: 'EFFECTS', pill: 'EDITED BY CLAUDE'};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st;
  const mk = (x, y, w, h, ph) => { const o = st.root.append('g'), u = unit(st, o, {x, y, w, h, r: 40, from: [0, 36]}); return {o, u, ph, x, y, w, h}; };
  const A = mk(60, 262, 300, 200, 0), R = 54, ac = A.x + 100, ay = A.y + A.h / 2, circ = 2 * Math.PI * R;
  A.u.g.append('circle').attr('cx', ac).attr('cy', ay).attr('r', R).attr('fill', 'none').attr('stroke', '#fff').attr('stroke-opacity', .1).attr('stroke-width', 14);
  const ring = A.u.g.append('circle').attr('cx', ac).attr('cy', ay).attr('r', R).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 14).attr('stroke-linecap', 'round').attr('stroke-dasharray', circ).attr('transform', `rotate(-90 ${ac} ${ay})`);
  const num = label(A.u.g, ac, ay + 14, String(p.value), {size: 40, weight: 900, font: F.head, anchor: 'middle', track: 0});
  label(A.u.g, A.x + 178, ay + 6, up(p.caption), {size: 20, weight: 700, track: .2, color: C.dim});
  const B = mk(700, 270, 320, 190, 1.7), hs = [.4, .65, .5, .85, 1];
  const bars = hs.map((v, i) => B.u.g.append('rect').attr('x', B.x + 40 + i * 52).attr('width', 32).attr('rx', 10).attr('fill', i === 4 ? C.accent : C.white).attr('fill-opacity', i === 4 ? 1 : .3));
  const Cc = mk(60, 1130, 330, 170, 3.1);
  const sw = [0, 1].map(i => {
    const y = Cc.y + 50 + i * 68, tr = Cc.u.g.append('rect').attr('x', Cc.x + Cc.w - 106).attr('y', y - 20).attr('width', 70).attr('height', 40).attr('rx', 20).attr('fill', C.accent), kn = Cc.u.g.append('circle').attr('cy', y).attr('r', 15).attr('fill', C.white);
    label(Cc.u.g, Cc.x + 36, y + 8, ['CUTS', 'ZOOMS'][i], {size: 22, weight: 700, track: .18}); return {tr, kn};
  });
  const pill = chip(st, st.root, p.pill, {x: W / 2, y: 1350, size: 24, dot: 'accent', align: 'middle'});
  const life = props.life ?? meta.duration, out = life - .6;
  return {seek(t) {
    [[A, .15], [B, .4], [Cc, .65]].forEach(([w, at]) => { w.u.set(span(t, at, .8), span(t, out + at * .2, .5)); w.o.attr('transform', `translate(0 ${(Math.sin(t * 1.6 + w.ph) * 7).toFixed(2)})`); });
    const rq = snap(span(t, .5, 1.2)); ring.attr('stroke-dashoffset', circ * (1 - .78 * rq)); num.text(count(String(p.value), rq));
    bars.forEach((b, i) => { const h = 110 * hs[i] * snap(span(t, .8 + i * .08, .7)); b.attr('y', B.y + 150 - h).attr('height', Math.max(0, h)); });
    sw.forEach((s, i) => { const q = snap(span(t, 1.3 + i * .5, .35)); s.kn.attr('cx', Cc.x + Cc.w - 86 + 30 * q); s.tr.attr('fill-opacity', .14 + .76 * q); });
    pill.set(span(t, 1.5, .6) * (1 - glide(span(t, out, .4))));
  }};
}

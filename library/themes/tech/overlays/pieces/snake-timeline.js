import {C, F, unit, label, mono, rule, up, pad, span, snap, glide, io} from '../../kit.js';
import {cutaway} from './_cut.js';

// A timeline that snakes: a glowing line draws an S-curve down the frame while a bright comet runs along it; each milestone is ONE
// unit (a ring, its mono index and a card with a title and a note) that springs open when the comet reaches it. Props: word, kicker,
// events ([{label, note}] up to 5), labels, field.
export const meta = {duration: 6, live: true};
export const defaults = {word: 'IN ORDER', kicker: 'WHAT HAPPENED, THEN WHAT', events: [{label: 'THE SPARK', note: 'where it starts'}, {label: 'THE BUILD', note: 'pressure grows'}, {label: 'THE TURN', note: 'it breaks open'}, {label: 'THE RESULT', note: 'what is left'}], labels: ['TIMELINE VIEW', 'FIRST TO LAST'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const k = cutaway(el, props, defaults, meta), {st, W, S, p} = k, E = p.events.slice(0, 5), n = E.length;
  const y0 = k.titleBottom + 120 * S, y1 = 1380 * S, xs = [W * .3, W * .7];
  const pts = E.map((_, i) => [xs[i % 2], y0 + (y1 - y0) * i / (n - 1)]);
  const d = window.d3.line().curve(window.d3.curveCatmullRom.alpha(.7))([[W * .5, y0 - 80 * S], ...pts, [W * .5, y1 + 60 * S]]);
  const track = st.root.append('path').attr('d', d).attr('fill', 'none').attr('stroke', C.rule).attr('stroke-width', 6 * S).attr('stroke-linecap', 'round').attr('pathLength', 1).attr('stroke-dasharray', '1 1');
  const lit = st.root.append('path').attr('d', d).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 6 * S).attr('stroke-linecap', 'round').attr('filter', 'url(#md-fx-glow)').attr('pathLength', 1).attr('stroke-dasharray', '1 1');
  const len = lit.node().getTotalLength(), comet = st.root.append('circle').attr('r', 14 * S).attr('fill', C.white).attr('filter', 'url(#md-fx-glow)');
  const prog = pts.map(([x, y]) => { let lo = 0, hi = len; for (let it = 0; it < 24; it++) { const mid = (lo + hi) / 2, q = lit.node().getPointAtLength(mid); (q.y < y ? lo = mid : hi = mid); } return lo / len; });
  const cards = E.map((e, i) => {
    const [x, y] = pts[i], left = i % 2 === 1, cw = 360 * S, chh = 150 * S, cx = left ? x - 56 * S - cw : x + 56 * S;
    const u = unit(st, st.root, {x: cx, y: y - chh / 2, w: cw, h: chh, r: 30 * S, from: [left ? 40 * S : -40 * S, 0]});
    u.g.append('circle').attr('cx', x).attr('cy', y).attr('r', 26 * S).attr('fill', C.coal).attr('stroke', C.accent).attr('stroke-width', 5 * S);
    mono(u.g, x, y + 8 * S, String(i + 1), {size: 22 * S, anchor: 'middle', color: C.accent});
    label(u.g, cx + 30 * S, y - 6 * S, up(e.label), {size: 30 * S, weight: 800, font: F.head, track: .06});
    label(u.g, cx + 30 * S, y + 36 * S, e.note ?? '', {size: 24 * S, weight: 500, track: .02, color: C.dim});
    return u;
  });
  const trail = [...Array(7).keys()].map(j => st.root.append('circle').attr('r', (11 - j * 1.3) * S).attr('fill', C.accent).attr('filter', 'url(#md-fx-glow)'));
  const rip = pts.map(([x, y]) => [0, 1].map(() => st.root.append('circle').attr('cx', x).attr('cy', y).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3 * S)));
  const flow = st.root.append('path').attr('d', d).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 3 * S).attr('stroke-linecap', 'round').attr('stroke-dasharray', `${4 * S} ${40 * S}`).attr('opacity', .7);
  const run = k.out - .6, invert = pg => { let lo = 0, hi = 1; for (let it = 0; it < 24; it++) { const mid = (lo + hi) / 2; (snap(mid) < pg ? lo = mid : hi = mid); } return hi; };
  const opens = prog.map(pg => .3 + run * .95 * invert(pg) - .15);
  return {seek(t) {
    k.head(t);
    const q = snap(span(t, .3, run * .95)), o = t < k.out ? 1 : 1 - glide(span(t, k.out, .4)), tq = q;
    track.attr('stroke-dashoffset', 1 - snap(span(t, .2, .8))).attr('opacity', o); lit.attr('stroke-dashoffset', 1 - tq).attr('opacity', o);
    const pt = lit.node().getPointAtLength(len * tq); comet.attr('cx', pt.x).attr('cy', pt.y).attr('opacity', o * glide(span(t, .3, .2)) * (tq < .995 ? 1 : 1 - glide(span(t, .3 + run * .95, .3))));
    const endT = .3 + run * .95, loop = t > endT ? ((t - endT) * .45) % 1 : null;
    const head = loop == null ? tq : loop;
    trail.forEach((c, j) => { const pp = lit.node().getPointAtLength(len * Math.max(0, head - j * .012)); c.attr('cx', pp.x).attr('cy', pp.y).attr('opacity', o * glide(span(t, .4, .2)) * (1 - j / 8) * (loop == null && tq < .02 ? 0 : 1)); });
    if (loop != null) { const pl = lit.node().getPointAtLength(len * loop); comet.attr('cx', pl.x).attr('cy', pl.y).attr('opacity', o); }
    flow.attr('stroke-dashoffset', -t * 60 * S).attr('opacity', .6 * o * glide(span(t, 1, .5)));
    rip.forEach((pair, i) => pair.forEach((r, j) => { const u2 = ((t - opens[i] - j * .8) % 1.6) / 1.6; const on = t > opens[i] + .2 && u2 >= 0; r.attr('r', (26 + u2 * 60) * S).attr('opacity', on ? (1 - u2) * .7 * o : 0); }));
    cards.forEach((u, i) => u.set(glide(span(t, opens[i], .5)), span(t, k.out + i * .04, .4)));
  }};
}

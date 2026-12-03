import {C, F, label, mono, up, span, snap, glide, settle} from '../../kit.js';
import {cutaway} from './_cut.js';

// An isometric exploded view: four slabs drawn as thick diamonds sit stacked, then slide apart along one vertical axis with a soft
// settle while dashed guides draw between their corners and a label with a leader line lands beside each. Slab + label share one
// transform per layer. Props: word, kicker, layers (3-5 labels, top first), labels, field.
export const meta = {duration: 6, live: true};
export const defaults = {word: 'PULLED APART', kicker: 'HOW IT IS BUILT', layers: ['SURFACE', 'LOGIC', 'POWER', 'FRAME'], labels: ['EXPLODED VIEW', 'LAYER BY LAYER'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const k = cutaway(el, props, defaults, meta), {st, W, S, p} = k, L = p.layers.slice(0, 5).map(up), n = L.length;
  const w = 460 * S, hh = 230 * S, th = 24 * S, cx = W * .42, gap = Math.min(190 * S, (1360 * S - k.titleBottom - 160 * S - hh) / (n - 1));
  const guides = st.root.append('g'), slabs = st.root.append('g');
  const parts = L.map((name, i) => {
    const g = slabs.append('g'), pts = [[0, -hh / 2], [w / 2, 0], [0, hh / 2], [-w / 2, 0]], P = pts.map(q => q.join(',')).join(' ');
    const accent = i === 0;
    g.append('polygon').attr('points', pts.map(([x, y]) => `${x},${y + th}`).join(' ')).attr('fill', C.ink).attr('stroke', accent ? C.accent : C.dim).attr('stroke-width', 3 * S).attr('stroke-linejoin', 'round');
    g.append('polygon').attr('points', `${-w / 2},0 0,${hh / 2} 0,${hh / 2 + th} ${-w / 2},${th}`).attr('fill', C.graphite).attr('stroke', accent ? C.accent : C.dim).attr('stroke-width', 3 * S).attr('stroke-linejoin', 'round');
    g.append('polygon').attr('points', `${w / 2},0 0,${hh / 2} 0,${hh / 2 + th} ${w / 2},${th}`).attr('fill', C.coal).attr('stroke', accent ? C.accent : C.dim).attr('stroke-width', 3 * S).attr('stroke-linejoin', 'round');
    g.append('polygon').attr('class', 'tf').attr('points', P).attr('fill', C.graphite).attr('stroke', accent ? C.accent : C.white).attr('stroke-width', 4 * S).attr('stroke-linejoin', 'round').attr('filter', accent ? 'url(#md-fx-glow)' : null);
    for (let j = 1; j <= 2; j++) g.append('polygon').attr('points', pts.map(([x, y]) => `${x * (1 - j * .28)},${y * (1 - j * .28)}`).join(' ')).attr('fill', 'none').attr('stroke', accent ? C.accent : C.dim).attr('stroke-opacity', .5).attr('stroke-width', 2.5 * S);
    const lx = cx + w / 2 + 50 * S, tx = lx + 24 * S;
    g.append('line').attr('x1', w / 2).attr('y1', 0).attr('x2', lx - cx).attr('y2', 0).attr('stroke', C.dim).attr('stroke-width', 2.5 * S);
    mono(g, lx - cx + 14 * S, -12 * S, String(i + 1).padStart(2, '0'), {size: 20 * S, color: C.dim});
    label(g, lx - cx + 14 * S, 28 * S, name, {size: 30 * S, weight: 800, font: F.head, track: .08, color: accent ? C.accent : C.white});
    return g;
  });
  const dots = [...Array(9).keys()].map(j => guides.append('circle').attr('r', 6 * S).attr('fill', C.accent).attr('filter', 'url(#md-fx-glow)'));
  const gl = [-1, 1].map(s => guides.append('line').attr('stroke', C.mute).attr('stroke-width', 2.5 * S).attr('stroke-dasharray', `${10 * S} ${10 * S}`));
  const gl2 = guides.append('line').attr('stroke', C.mute).attr('stroke-width', 2.5 * S).attr('stroke-dasharray', `${10 * S} ${10 * S}`);
  const cy0 = k.titleBottom + 170 * S + hh / 2;
  return {seek(t) {
    k.head(t);
    const e = settle(span(t, 1.1, 1.3)), o = t < k.out ? 1 : 1 - glide(span(t, k.out, .4));
    parts.forEach((g, i) => { const y = cy0 + i * gap * e, dly = glide(span(t, .2 + i * .1, .5));
      g.attr('transform', `translate(${cx} ${y + (1 - dly) * -40 * S + Math.sin(t * 1.9 + i * 1.1) * 7 * S * e})`).attr('opacity', dly * (t < k.out ? 1 : 1 - glide(span(t, k.out + i * .04, .4)))); });
    const act = Math.floor((t * 1.1) % n);
    parts.forEach((g, i) => g.select('.tf').attr('stroke', i === act || i === 0 ? C.accent : C.white).attr('fill-opacity', 1).attr('fill', i === act ? '#2c3a57' : C.graphite));
    const yT = cy0, yB = cy0 + (n - 1) * gap * e;
    gl[0].attr('x1', cx - w / 2).attr('x2', cx - w / 2).attr('y1', yT).attr('y2', yB); gl[1].attr('x1', cx + w / 2).attr('x2', cx + w / 2).attr('y1', yT).attr('y2', yB); gl2.attr('x1', cx).attr('x2', cx).attr('y1', yT + hh / 2).attr('y2', yB + hh / 2);
    gl.forEach(l => l.attr('stroke-dashoffset', -t * 30 * S)); gl2.attr('stroke-dashoffset', -t * 30 * S);
    dots.forEach((dd, j) => { const side = j % 3, u = ((t * .5 + j * .21) % 1), xx = [cx - w / 2, cx + w / 2, cx][side], y0 = [yT, yT, yT + hh / 2][side], y1 = [yB, yB, yB + hh / 2][side]; dd.attr('cx', xx).attr('cy', y0 + (y1 - y0) * u).attr('opacity', Math.sin(u * Math.PI) * e); });
    guides.attr('opacity', glide(span(t, 1.6, .6)) * o * .8);
  }};
}

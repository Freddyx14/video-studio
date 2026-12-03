import {C, stage, fx, span, glide, snap, hash} from '../../kit.js';

// Marker doodles that draw themselves round the speaker: a loop, a curly arrow, a wavy underline, two sparkles and three dots, each a
// single round-capped stroke wiped on by its length and faded off. Props: arrowX, arrowY (where the arrow ends).
export const meta = {duration: 3.4, live: true};
export const defaults = {};

const wob = (pts, k, seed) => pts.map(([x, y], i) => [x + (hash(i, seed) - .5) * k, y + (hash(i, seed + 4) - .5) * k]);
const smooth = pts => pts.reduce((d, [x, y], i, a) => i ? d + ` Q ${a[i - 1][0]} ${a[i - 1][1]} ${(a[i - 1][0] + x) / 2} ${(a[i - 1][1] + y) / 2}` : `M ${x} ${y}`, '') + ` L ${pts.at(-1)[0]} ${pts.at(-1)[1]}`;
const spark = (x, y, r) => `M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r}`;

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), g = st.root.append('g').attr('filter', fx('glow'));
  const loop = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2.25 - 1.2, r = 120 - i * .9; loop.push([205 + Math.cos(a) * r * 1.1, 640 + Math.sin(a) * r]); }
  const wave = []; for (let i = 0; i <= 16; i++) wave.push([300 + i * 30, 1135 + Math.sin(i * 1.3) * 16]);
  const ax = props.arrowX ?? 800, ay = props.arrowY ?? 560;
  const arrow = [[955, 330], [985, 400], [940, 470], [870, 480], [850, 540], [ax, ay]];
  const head = `M ${ax + 6} ${ay - 46} L ${ax} ${ay} L ${ax + 52} ${ay - 12}`;
  const defs = [
    {d: smooth(wob(loop, 8, 1)), at: .35, len: .9}, {d: smooth(wob(wave, 3, 2)), at: 1.1, len: .8},
    {d: smooth(wob(arrow, 6, 3)), at: .7, len: .9}, {d: head, at: 1.5, len: .3}, {d: spark(135, 330, 46), at: 1.5, len: .5, fillIt: true}, {d: spark(960, 1000, 34), at: 1.8, len: .5, fillIt: true},
  ].map(o => { const n = g.append('path').attr('d', o.d).attr('stroke-width', 9).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round'); o.n = n; o.L = n.node().getTotalLength(); n.attr('stroke-dasharray', `${o.L} ${o.L + 40}`); return o; });
  const dots = [[400, 300], [455, 285], [510, 300]].map(([x, y], i) => ({n: g.append('circle').attr('cx', x).attr('cy', y).attr('fill', C.accent), at: 2 + i * .12}));
  const life = props.life ?? meta.duration, out = life - .7;
  return {seek(t) {
    defs.forEach((o, i) => {
      const a = snap(span(t, o.at, o.len)), b = glide(span(t, out + i * .06, .4));
      o.n.attr('stroke-dashoffset', o.L * (1 - a)).attr('opacity', a > 0 ? 1 - b : 0).attr('stroke', i % 2 ? C.white : C.accent).attr('fill', o.fillIt ? C.accent : 'none').attr('fill-opacity', o.fillIt ? a * .6 : 0);
    });
    dots.forEach(d => { const a = glide(span(t, d.at, .3)); d.n.attr('opacity', a * (1 - glide(span(t, out, .4)))).attr('r', 13 * (.6 + .4 * a)); });
  }};
}

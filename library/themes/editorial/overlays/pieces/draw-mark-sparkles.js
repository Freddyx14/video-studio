import {C, stage, span, hash, POP, clamp} from '../../kit.js';
import {resample, ribbon, note, setup} from './_ink.js';

// Printed stars and asterisks, flat ink with hairline rays, that pop in one after another (no halo, no shimmer). ~2 s, ~700 px wide, with a proof-reader note.
export const meta = {duration: 2.6, live: true};
export const defaults = {dur: 2.6, cx: 540, cy: 960, scale: 1, seed: 4, settleAt: 1.7, tone: 'surface', label: 'Fig. 3'};

// kind (s star | a asterisk), x, y, radius, start, tilt (deg)
const MARKS = [['s', -215, 46, 92, .1, -6], ['a', -92, -118, 44, .4, 8], ['s', 20, -26, 138, .7, 3], ['a', 168, -146, 48, 1.0, -10], ['s', 252, 64, 74, 1.25, 7]];

const starD = (r, seed) => {
  const tips = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + (hash(i, seed) - .5) * .08, l = r * (.92 + .16 * hash(i + 9, seed)); return [Math.cos(a) * l, Math.sin(a) * l, a]; });
  let d = `M${tips[0][0].toFixed(1)} ${tips[0][1].toFixed(1)}`;
  tips.forEach((t, i) => { const n = tips[(i + 1) % 4], m = Math.atan2(Math.sin(t[2]) + Math.sin(n[2]), Math.cos(t[2]) + Math.cos(n[2])), c = r * .1; d += `Q${(Math.cos(m) * c).toFixed(1)} ${(Math.sin(m) * c).toFixed(1)} ${n[0].toFixed(1)} ${n[1].toFixed(1)}`; });
  return d + 'Z';
};

export function mount(el, props = defaults) {
  const {st, p, root, place} = setup(el, props, stage, defaults), S = p.seed, col = C[p.tone] ?? C.surface;
  const marks = MARKS.map(([kind, x, y, r, at, tilt], i) => {
    const g = root.append('g'), seed = S + i * 5, parts = [];
    if (kind === 's') {
      g.append('path').attr('d', starD(r, seed)).attr('fill', col);
      [0, 1, 2, 3].forEach(j => { const a = Math.PI / 4 + j * Math.PI / 2 + (hash(j, seed) - .5) * .2, r0 = r * .5, r1 = r * (.78 + .12 * hash(j + 3, seed));
        parts.push({pts: resample([{x: Math.cos(a) * r0, y: Math.sin(a) * r0}, {x: Math.cos(a) * r1, y: Math.sin(a) * r1}], 12), pa: g.append('path').attr('fill', col), w: 3.2, d: j * .05}); });
    } else {
      [0, 1, 2].forEach(j => { const a = -Math.PI / 2 + j * Math.PI / 3 + (hash(j, seed) - .5) * .1;
        parts.push({pts: resample([{x: -Math.cos(a) * r, y: -Math.sin(a) * r}, {x: Math.cos(a) * r, y: Math.sin(a) * r}], 24), pa: g.append('path').attr('fill', col), w: 7, d: 0, sym: true}); });
    }
    return {g, parts, x, y, at, tilt, seed};
  });
  const nt = note(root, {x: 0, y: 190, x0: 24, y0: 146, str: p.label, color: col, anchor: 'middle'});
  return {seek(t) {
    place(t);
    marks.forEach(s => {
      const k = t - s.at, grow = POP(clamp(k / .45), 1.5);
      s.g.attr('opacity', clamp(k / .1).toFixed(3)).attr('transform', `translate(${s.x} ${s.y}) rotate(${(s.tilt + (1 - grow) * -40).toFixed(2)}) scale(${Math.max(0, grow).toFixed(4)})`);
      s.parts.forEach(ry => { const q = clamp((k - .1 - ry.d) / .32); ry.pa.attr('d', ribbon(ry.pts, ry.sym ? u => ry.w * Math.pow(Math.sin(Math.PI * u), .5) + .8 : u => ry.w * Math.pow(1 - u, .8), q)); });
    });
    nt.set(span(t, 1.7, .5));
  }};
}

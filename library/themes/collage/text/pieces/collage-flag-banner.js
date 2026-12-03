import {stage} from '../../kit.js';
import {C, text, paperDefs, spring, frame, FPS, fall, hash, seedOf, f1} from './_fx.js';

// FLAG BANNER, collage OVERLAY (top band): a bunting string drops across the top, then torn paper triangle flags drop onto it one after another, each
// swinging into place with an elastic overshoot, one letter of the word printed on each flag (1-6 letters, ransom-note fonts). Shaken off at life.
// Props: word (letters used, spaces skipped, max 6), y (string height at its left end, 250-300), sag (px, default 60), slope (px drop to the right, default 24), life (s), seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {word: 'HELLO', y: 262};

const FONTS = [['"Fraunces"', 900], ['"Archivo"', 900], ['"Bodoni Moda"', 800], ['"DM Serif Display"', 400], ['"Playfair Display"', 900], ['"Inter Tight"', 800]];
const FILLS = [[C.crimson, C.card], [C.sun, C.ink], [C.sky, '#FFFFFF'], [C.pink, C.ink], [C.paper, C.ink], [C.clay, C.ink]];

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), word = String(props.word ?? defaults.word), letters = [...word].filter(c => c.trim()).slice(0, 6), n = Math.max(1, letters.length), seed = props.seed ?? seedOf(word), pp = paperDefs(st);
  const x0 = 80, x1 = 1000, y0 = Math.min(300, Math.max(250, props.y ?? 262)), sag = props.sag ?? 60, slope = props.slope ?? 24, yAt = u => y0 + slope * u + sag * 4 * u * (1 - u), fw = Math.min(180, (x1 - x0) / n * .86), fh = fw * 1.2;
  const sgn = st.root.append('g'), sd = 'M' + Array.from({length: 25}, (_, i) => `${f1(x0 + (x1 - x0) * i / 24)} ${f1(yAt(i / 24))}`).join('L');
  sgn.append('path').attr('d', sd).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 6).attr('stroke-linecap', 'round'); sgn.append('circle').attr('cx', x0).attr('cy', y0).attr('r', 11).attr('fill', C.crimson); sgn.append('circle').attr('cx', x1).attr('cy', y0 + slope).attr('r', 11).attr('fill', C.crimson);
  const flags = letters.map((ch, i) => {
    const u = (i + .5) / n, ax = x0 + (x1 - x0) * u, ay = yAt(u), du = .01, ang = Math.atan2(yAt(u + du) - yAt(u - du), (x1 - x0) * 2 * du) * 180 / Math.PI, [fill, ink] = FILLS[(i + Math.floor(hash(1, seed) * 6)) % 6], [ff, fwt] = FONTS[Math.floor(hash(i, seed + 2) * FONTS.length)];
    const g = st.root.append('g'), body = g.append('g').attr('filter', pp.lift1), j = k => (hash(k + i * 7, seed + 9) - .5) * 7, d = `M${f1(-fw / 2 + j(1))} ${f1(j(2))}L${f1(fw / 2 + j(3))} ${f1(j(4))}L${f1(j(5) * .5)} ${f1(fh + j(6))}Z`;
    body.append('path').attr('d', d).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8).attr('stroke-linejoin', 'round'); body.append('path').attr('d', d).attr('fill', fill); body.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .42);
    text(g, 0, fh * .34 + fw * .2, ch.toUpperCase(), {font: ff, weight: fwt, size: fw * .56, anchor: 'middle', color: ink});
    return {g, ax, ay, ang, i, sw: i % 2 ? 1 : -1};
  });
  const step = n > 4 ? 1 : 2, outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 0, 5), tt = outF != null ? (fr - outF) / FPS : 0, sf = tt > 0 ? fall(tt, .5) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || sf.op <= .01) sgn.attr('display', 'none'); else sgn.attr('display', null).attr('opacity', sf.op >= .999 ? null : sf.op.toFixed(2)).attr('transform', `translate(${f1(sf.dx)} ${f1(-170 * a.e + sf.dy)})`);
    flags.forEach(Fl => {
      const s = spring(fr, 2 + Fl.i * step, 5), t2 = tt > 0 ? Math.max(0, tt - Fl.i * .05) : 0, f = t2 > 0 ? fall(t2, hash(Fl.i, seed + 5)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!s || f.op <= .01) { Fl.g.attr('display', 'none'); return; }
      const b = (hash((fr + Fl.i) % 3, seed) - .5) * 1.4;
      Fl.g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(Fl.ax + f.dx)} ${f1(Fl.ay - 190 * s.e + f.dy)}) rotate(${(Fl.ang + s.e * 22 * Fl.sw + b + f.r).toFixed(2)}) scale(${(1 + s.e * .12).toFixed(3)})`);
    });
  }};
}

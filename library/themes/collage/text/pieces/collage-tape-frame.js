import {stage} from '../../kit.js';
import {tape} from '../../overlays/pieces/_paper.js';
import {C, hash, tornPath, paperDefs, spring, frame, FPS, fall, stick} from './_fx.js';

// TAPE FRAME, collage (OVERLAY, see-through, only the edges are used): a thin torn paper border slams in around the whole picture
// (it overshoots inward, then settles) and four washi tape strips stick on the corners one after another. The middle stays fully clear.
// At the end the border and tapes are shaken off.
// Props: life (s), seed, paper ('cream' | 'kraft' | 'white'), thickness (px of border, default 30).
export const meta = {duration: 3.2, live: true};
export const defaults = {paper: 'cream', thickness: 30};

const PAPER = {cream: C.paper, kraft: C.clay, white: C.card};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), seed = props.seed ?? 5, th = props.thickness ?? 30, fill = PAPER[props.paper] ?? C.paper;
  const life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS);
  const border = st.root.append('g'), body = border.append('g').attr('filter', pp.lift1);
  const outer = tornPath(-620, -1040, 1240, 2080, {seed, amp: 0, step: 80}), ins = (d, s) => tornPath(-540 + d, -960 + d, 1080 - 2 * d, 1920 - 2 * d, {seed: s, amp: 4.5, step: 12});
  body.append('path').attr('d', outer + ins(th - 5, seed + 9)).attr('fill', C.card2).attr('fill-rule', 'evenodd');
  body.append('path').attr('d', outer + ins(th, seed)).attr('fill', fill).attr('fill-rule', 'evenodd');
  border.append('path').attr('d', outer + ins(th, seed)).attr('fill', pp.fibre).attr('fill-rule', 'evenodd').attr('opacity', .45);
  const cols = [C.sun, C.pink, C.sky, C.blush], spots = [[70, 70, -42], [1010, 70, 42], [1010, 1850, -42], [70, 1850, 42]];
  const tapes = spots.map(([x, y, r], i) => { const g = st.root.append('g'), t = g.append('g'); tape(t, 220, 60, {fill: cols[i], op: .88}); return {g, x, y, r, i}; });
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), tt = (fr - outF) / FPS, f = tt > 0 ? fall(tt, .37) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || f.op <= .01) border.attr('display', 'none');
    else border.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${(540 + f.dx).toFixed(1)} ${(960 + f.dy).toFixed(1)}) rotate(${f.r.toFixed(2)}) scale(${(1 + (a.e) * .22 + (a.u < .2 ? (.2 - a.u) * .6 : 0)).toFixed(4)})`);
    tapes.forEach(({g, x, y, r, i}) => {
      const p = stick(fr, 4 + i * 2, 6); if (!p) { g.attr('display', 'none'); return; }
      const ft = (fr - outF - 1 - i) / FPS, h = ft > 0 ? fall(ft, hash(i, seed)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (h.op <= .01) { g.attr('display', 'none'); return; }
      g.attr('display', null).attr('opacity', h.op >= .999 ? null : h.op.toFixed(2)).attr('transform', `translate(${(x + h.dx).toFixed(1)} ${(y + h.dy).toFixed(1)}) rotate(${(r + p.rot + h.r).toFixed(2)}) scale(${p.sc.toFixed(3)})`);
    });
  }};
}

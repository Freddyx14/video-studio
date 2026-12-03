import {stage, wrap, measure} from '../../kit.js';
import {C, F, text, paperDefs, spring, frame, FPS, fall, hash, seedOf, f1} from './_fx.js';

// THOUGHT BUBBLE, collage OVERLAY (top band): three small paper dots pop in one after another climbing up from above the speaker's head, then a cloud of paper
// bumps pops open with an elastic overshoot and a wobble, holding a short thought (up to 3 lines). Shaken off at life.
// Props: thought, x, y (cloud centre, y 330-420), tx, ty (where the trail starts; default above the speaker's head, y <= 600), size (px >= 44), life (s), seed.
export const meta = {duration: 3, live: true};
export const defaults = {thought: 'hmm, what if...', x: 540, y: 380, size: 56};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), thought = String(props.thought ?? defaults.thought), seed = props.seed ?? seedOf(thought), size = Math.max(44, props.size ?? 56), o = {font: F.italic, weight: 700};
  const lines = wrap(thought, size, 520, o).slice(0, 3), lw = Math.max(...lines.map(l => measure(l, size, o))), W = Math.min(900, lw + 150), H = lines.length * size * 1.18 + 110;
  const x = Math.min(1010 - W / 2, Math.max(70 + W / 2, props.x ?? 540)), y = Math.min(540 - H / 2, Math.max(250 + H / 2, props.y ?? 380)), tx = props.tx ?? x + 60, ty = Math.min(600, props.ty ?? 592);
  const pp = paperDefs(st), g = st.root.append('g'), cloud = g.append('g'), body = cloud.append('g').attr('filter', pp.lift2), rb = Math.min(H * .3, 52), rx = W / 2 - rb * .75, ry = H / 2 - rb * .75, n = Math.max(12, Math.round(W / 62));
  const bumps = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .2; bumps.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry, rb * (.85 + hash(i, seed) * .3)]); }
  body.append('ellipse').attr('cx', x).attr('cy', y).attr('rx', rx).attr('ry', ry).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8);
  bumps.forEach(b => body.append('circle').attr('cx', b[0]).attr('cy', b[1]).attr('r', b[2]).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8));
  body.append('ellipse').attr('cx', x).attr('cy', y).attr('rx', rx).attr('ry', ry).attr('fill', C.card);
  bumps.forEach(b => body.append('circle').attr('cx', b[0]).attr('cy', b[1]).attr('r', b[2]).attr('fill', C.card));
  const bb = cloud.append('g').attr('pointer-events', 'none'); bb.append('ellipse').attr('cx', x).attr('cy', y).attr('rx', rx).attr('ry', ry).attr('fill', pp.fibre).attr('opacity', .4); bumps.forEach(b => bb.append('circle').attr('cx', b[0]).attr('cy', b[1]).attr('r', b[2]).attr('fill', pp.fibre).attr('opacity', .4));
  lines.forEach((l, i) => text(cloud, x, y - (lines.length - 1) * size * .59 + i * size * 1.18 + size * .33, l, {font: F.italic, weight: 700, size, anchor: 'middle', color: C.ink}));
  const sy = y + H / 2 + rb * .2, dots = [[tx, ty, 14, C.pink], [x + (tx - x) * .55, sy + (ty - sy) * .5, 22, C.sun], [x + (tx - x) * .15, sy + (ty - sy) * .12, 32, C.card]].map(([cx, cy, r, fill], i) => {
    const dg = g.append('g'); dg.append('circle').attr('r', r).attr('fill', fill).attr('stroke', C.card2).attr('stroke-width', 5).attr('filter', pp.lift1); return {dg, cx, cy, i};
  });
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), tt = outF != null ? (fr - outF) / FPS : 0;
    dots.forEach(({dg, cx, cy, i}) => { const a = spring(fr, 1 + i, 4), f = tt > 0 ? fall(Math.max(0, tt - i * .04), .2 + i * .25) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a || f.op <= .01) dg.attr('display', 'none'); else dg.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(cx + f.dx)} ${f1(cy + f.dy)}) rotate(${f.r.toFixed(1)}) scale(${(1 + a.e * .6).toFixed(3)})`); });
    const a = spring(fr, 2, 6), f = tt > 0 ? fall(tt, .55) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || f.op <= .01) cloud.attr('display', 'none'); else cloud.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(x + f.dx)} ${f1(y + f.dy)}) rotate(${(a.e * 6 + f.r + (hash(fr % 3, seed) - .5)).toFixed(2)}) scale(${(1 + a.e * .4).toFixed(3)}) translate(${f1(-x)} ${f1(-y)})`);
  }};
}

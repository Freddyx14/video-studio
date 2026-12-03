import {stage, wrap, measure} from '../../kit.js';
import {C, F, text, paperDefs, spring, frame, FPS, fall, hash, seedOf, f1} from './_fx.js';

// SPEECH BUBBLE, collage OVERLAY (top band): a torn, slightly lumpy paper speech bubble with a tail pops open from the tip of its tail with an elastic
// overshoot and a tilt wobble; a tomato quote-mark scrap slaps onto its corner. Short quote (up to 3 lines). Sits above the speaker's head, tail pointing down at the speaker.
// Props: quote, x, y (bubble centre, y 330-440), tx, ty (tail tip; default just above the speaker's head, y <= 600), size (px >= 44), life (s), seed.
export const meta = {duration: 3, live: true};
export const defaults = {quote: 'wait, it works?', x: 540, y: 385, size: 58};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), quote = String(props.quote ?? defaults.quote), seed = props.seed ?? seedOf(quote), size = Math.max(44, props.size ?? 58), o = {font: F.head, weight: 800};
  const lines = wrap(quote, size, 560, o).slice(0, 3), lw = Math.max(...lines.map(l => measure(l, size, o))), W = Math.min(900, lw + 130), H = lines.length * size * 1.18 + 100;
  const x = Math.min(1010 - W / 2, Math.max(70 + W / 2, props.x ?? 540)), y = Math.min(585 - H / 2 - 40, Math.max(250 + H / 2, props.y ?? 385)), tx = props.tx ?? x - 70, ty = Math.min(600, props.ty ?? y + H / 2 + 80);
  const pp = paperDefs(st), dir = Math.atan2(ty - y, tx - x), N = 56, d0 = .17, sp = a => { const c = Math.cos(a), s = Math.sin(a), q = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), 2 / 3.6) * k; return [x + q(c, W / 2), y + q(s, H / 2)]; };
  const pts = []; for (let i = 0; i <= N; i++) { const a = dir + d0 + (2 * Math.PI - 2 * d0) * i / N, p = sp(a), j = (hash(i, seed) - .5) * 7; pts.push([p[0] + Math.cos(a) * j, p[1] + Math.sin(a) * j]); }
  pts.push([tx, ty]); const d = 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
  const g = st.root.append('g'), body = g.append('g').attr('filter', pp.lift2);
  body.append('path').attr('d', d).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 9).attr('stroke-linejoin', 'round');
  body.append('path').attr('d', d).attr('fill', C.card); body.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4);
  lines.forEach((l, i) => text(g, x, y - (lines.length - 1) * size * .59 + i * size * 1.18 + size * .33, l, {font: F.head, weight: 800, size, anchor: 'middle', color: C.ink}));
  const qm = st.root.append('g'); qm.append('circle').attr('r', 46).attr('fill', C.crimson).attr('stroke', C.card2).attr('stroke-width', 5).attr('filter', pp.lift1); text(qm, 0, 98, '“', {font: F.head, weight: 900, size: 130, anchor: 'middle', color: C.card});
  const qx = x - W / 2 + 12, qy = y - H / 2 + 6, outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), q = spring(fr, 5, 5), tt = outF != null ? (fr - outF) / FPS : 0, f = tt > 0 ? fall(tt, .45) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || f.op <= .01) g.attr('display', 'none');
    else g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(f.dx)} ${f1(f.dy)}) translate(${f1(tx)} ${f1(ty)}) rotate(${(a.e * 7 + f.r + (hash(fr % 3, seed) - .5)).toFixed(2)}) scale(${(1 + a.e * .45).toFixed(3)}) translate(${f1(-tx)} ${f1(-ty)})`);
    if (!q || f.op <= .01) qm.attr('display', 'none'); else qm.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(qx + f.dx * 1.1)} ${f1(qy + f.dy * 1.1)}) rotate(${(-12 + q.e * 18 + f.r).toFixed(2)}) scale(${(1 + q.e * .5).toFixed(3)})`);
  }};
}

import {stage} from '../../kit.js';
import {C, F, text, paperDefs, frame, FPS, fall, hash, planWord, makeWord, seedOf, f1} from './_fx.js';

// PRICE TAG, collage OVERLAY (top band): a kraft paper tag hangs on a piece of string from a tack. It drops in from above, swings wide like a pendulum
// and settles with a damped rocking (stepped at 12 fps); the price is set in ransom-note scraps with a small label above and a note below. Shaken off at life.
// Props: price (e.g. "$19"), label (small caps above), note (small line below), x (tack x), y (tack y, 240-290), string (px), life (s), seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {price: '$19', label: 'ONLY', note: 'this week', x: 540, y: 250};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), price = String(props.price ?? defaults.price), seed = props.seed ?? seedOf(price), L = props.string ?? 36, w = 310, h = 300;
  const x = Math.min(1010 - 190, Math.max(70 + 190, props.x ?? 540)), y = Math.min(300, Math.max(240, props.y ?? 250)), pp = paperDefs(st);
  const g = st.root.append('g'), swing = g.append('g'), ty = L;
  swing.append('path').attr('d', `M0 0L0 ${ty + 38}`).attr('stroke', C.umber).attr('stroke-width', 5).attr('fill', 'none').attr('stroke-linecap', 'round');
  const tag = swing.append('g').attr('transform', `translate(0 ${ty})`), pts = [[-w / 2 + 60, 0], [w / 2 - 60, 0], [w / 2, 60], [w / 2, h], [-w / 2, h], [-w / 2, 60]].map((p, i) => [p[0] + (hash(i, seed) - .5) * 5, p[1] + (hash(i, seed + 4) - .5) * 5]);
  const d = 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z', tb = tag.append('g').attr('filter', pp.lift2);
  tb.append('path').attr('d', d).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8).attr('stroke-linejoin', 'round'); tb.append('path').attr('d', d).attr('fill', C.clay); tb.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .45);
  tag.append('circle').attr('cx', 0).attr('cy', 38).attr('r', 24).attr('fill', C.card2); tag.append('circle').attr('cx', 0).attr('cy', 38).attr('r', 12).attr('fill', C.ink).attr('opacity', .8);
  text(tag, 0, 112, String(props.label ?? defaults.label).toUpperCase(), {font: F.grot, weight: 800, size: 40, anchor: 'middle', color: C.ink, track: .12});
  const plan = planWord(price, {seed, avoid: ['ink'], rotMax: 7}), size = Math.min(100, (w - 70) / plan.w100 * 100), word = makeWord(st, tag, plan, size, {x: 0, y: 170, rot: -3, len: 5});
  text(tag, 0, h - 16, String(props.note ?? defaults.note), {font: F.italic, weight: 700, size: 40, anchor: 'middle', color: C.ink});
  const tack = st.root.append('g').attr('transform', `translate(${x} ${y})`); tack.append('circle').attr('r', 14).attr('fill', C.crimson).attr('filter', pp.lift1); tack.append('circle').attr('cx', -4).attr('cy', -4).attr('r', 4.5).attr('fill', '#fff').attr('opacity', .55);
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), f0 = 1, s = (fr - f0) / FPS;
    if (s < 0) { g.attr('display', 'none'); tack.attr('display', 'none'); return; }
    const tt = outF != null ? (fr - outF) / FPS : 0, f = tt > 0 ? fall(tt, .35) : {dx: 0, dy: 0, r: 0, op: 1}, ang = 40 * Math.exp(-4.4 * s) * Math.cos(2 * Math.PI * 1.45 * s), drop = -190 * Math.exp(-14 * s);
    g.attr('display', f.op <= .01 ? 'none' : null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(x + f.dx)} ${f1(y + drop + f.dy)}) rotate(${(ang + f.r).toFixed(2)})`);
    tack.attr('display', f.op <= .01 ? 'none' : null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2));
    word.seek(fr, f0 + 2, {step: 1});
  }};
}

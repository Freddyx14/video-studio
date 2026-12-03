// Shared plumbing for the collage chart pieces (the underscore keeps it out of piece ids).
// A chart here is a taped, torn cream sheet that slaps onto the table with a ransom-note title; the marks are torn paper
// strips, wedges and tags cut for the idea, popped in on the 12 fps stepped clock with an elastic overshoot and a boil
// (3 poses). Exits are a fall (set props.life). Everything is a pure function of the frame number; ragged edges come from hash().
import {stage, C, F, text, hash, measure, comma, clamp, wrap} from '../../kit.js';
import {sheet, tornPath, paperDefs, tape} from '../../overlays/pieces/_paper.js';
import {frame, FPS, fall, planWord, makeWord, seedOf, spring, f1, strip} from '../../text/pieces/_fx.js';
import {grain, handArrow, handCircle} from '../../text/pieces/_collage.js';
export {stage, C, F, text, hash, measure, comma, clamp, wrap, tornPath, paperDefs, tape, frame, FPS, fall, planWord, makeWord, seedOf, spring, f1, strip, handArrow, handCircle};

/** neutral papers for the marks that are not the point; the one loud accent is kept for the datum that matters */
export const NEUTRAL = [C.clay, C.fog, C.mute, C.stone, C.tile];
export const hiOf = (items, h) => h ?? items.reduce((b, it, i) => (it.value > items[b].value ? i : b), 0);
export const num = (parent, x, y, str, size, o = {}) => text(parent, x, y, str, {font: F.head, weight: 900, size, anchor: 'middle', ...o});
export const sans = (parent, x, y, str, size, o = {}) => text(parent, x, y, str, {font: F.grot, weight: 800, size, anchor: 'middle', ...o});
export const fmt = (v, dec = 0) => (dec ? (+v).toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec}) : comma(v));

/** a polygon with a torn edge: every edge is subdivided and its inner points nudged sideways */
export function rough(pts, {seed = 1, amp = 2.5, step = 9} = {}) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = Math.max(1, Math.round(L / step)), nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L;
    for (let k = 0; k < n; k++) { const t = k / n, d = k === 0 ? 0 : (hash(k + i * 31, seed) - .5) * 2 * amp; out.push([p[0] + (q[0] - p[0]) * t + nx * d, p[1] + (q[1] - p[1]) * t + ny * d]); }
  });
  return 'M' + out.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
}
/** points along an arc (angles in radians, 0 = twelve o'clock, clockwise) */
export function arcPts(cx, cy, r, a0, a1, step = 14) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / step)), pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.sin(a) * r, cy - Math.cos(a) * r]); }
  return pts;
}

/** a torn paper shape (origin = its centre unless `d` is given): white fibre rim, fill, grain, a soft shadow. */
export function torn(st, parent, w, h, fill, seed, {sides = 'tblr', lift = 1, amp = 2.8, d = null} = {}) {
  const pp = paperDefs(st), g = (parent.root ?? parent).append('g'), b = g.append('g');
  if (lift) b.attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
  const path = d ?? tornPath(-w / 2, -h / 2, w, h, {seed, amp, step: 11, sides});
  b.append('path').attr('d', path).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
  b.append('path').attr('d', path).attr('fill', fill);
  b.append('path').attr('d', path).attr('fill', pp.fibre).attr('opacity', .4);
  return g;
}
/** a paper tag whose text can change (counting numbers): {g, t, w, h, set(str)} */
export function tagText(st, parent, w, h, size, fill, color, seed, {font = F.grot, weight = 900} = {}) {
  const g = torn(st, parent, w, h, fill, seed), t = text(g, 0, size * .35, '', {font, weight, size, anchor: 'middle', color});
  return {g, t, w, h, set: s => t.text(s)};
}

/**
 * The chart page. Returns the helpers every piece uses:
 *   c.g(): a new layer; c.begin(t): call first in seek (places the sheet and the title, returns the frame);
 *   c.pop(g, f0, x, y, rot, {sx, sy, len, drop, exit}): elastic entrance + boil + fall exit for a group drawn around its own origin.
 */
export function chart(el, props, o = {}) {
  const title = props.title ?? o.title ?? '', st = stage(el, {field: props.field ?? 'paper'}), W = st.W, H = st.H, seed = props.seed ?? seedOf(title || 'c'), pp = paperDefs(st);
  grain(st);
  const sw = o.w ?? 940, sh = o.h ?? 1190, cy = Math.round(H * .44), top = cy - sh / 2, bottom = cy + sh / 2, tilt = o.tilt ?? -.8;
  const acc = C[props.accent] ?? C.crimson, onAcc = ['sun', 'pink', 'blush'].includes(props.accent) ? C.ink : C.card;
  const plate = st.root.append('g');
  sheet(st, plate, sw, sh, {fill: C.card, torn: 'tblr', seed: seed + 3, lift: 2});
  tape(plate, 150, 42, {fill: C.blush}).attr('transform', `translate(${-sw / 2 + 96} ${-sh / 2 + 18}) rotate(-33)`);
  tape(plate, 150, 42, {fill: C.blush}).attr('transform', `translate(${sw / 2 - 96} ${-sh / 2 + 18}) rotate(31)`);
  if (props.note !== false) text(plate, 0, sh / 2 - 34, props.note ?? o.note ?? 'Illustrative data', {font: F.mono, size: 26, weight: 500, anchor: 'middle', color: C.umber});
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  let tw = null;
  if (title) { const tp = planWord(title, {seed}), ts = Math.min(o.titleSize ?? 100, 780 / tp.w100 * 100); tw = makeWord(st, st.root, tp, ts, {x: W / 2, y: top + 118, rot: -1.5, len: 5}); }
  const S = {st, W, H, seed, pp, acc, onAcc, cx: W / 2, cy, top, bottom, sw, sh, outF, fr: 0, ex: 0,
    x0: W / 2 - sw / 2 + 70, x1: W / 2 + sw / 2 - 70, y0: top + 235, y1: bottom - 80,
    g: () => st.root.append('g'),
    exitF: h => (S.ex ? fall(S.ex, h) : {dx: 0, dy: 0, r: 0, s: 1, op: 1}),
    begin(t) {
      const fr = frame(t); S.fr = fr; S.ex = outF != null && fr > outF ? (fr - outF) / FPS : 0;
      const f = S.exitF(.5), a = spring(fr, 0, 6);
      if (a) plate.attr('display', f.op <= .01 ? 'none' : null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f1(W / 2 + f.dx)} ${f1(cy + f.dy)}) rotate(${(tilt + a.e * 4 + f.r).toFixed(2)}) scale(${((a.u < 1 ? .5 + .5 * a.u : 1) + a.e * .15).toFixed(3)})`);
      else plate.attr('display', 'none');
      tw?.seek(fr, 3, {step: 1, outF});
      return fr;
    },
    pop(g, f0, x, y, rot = 0, {sx = 1, sy = 1, len = 6, drop = 0, exit = true, boil = 1} = {}) {
      const fr = S.fr, a = spring(fr, f0, len);
      if (!a) { g.attr('display', 'none'); return null; }
      const f = exit ? S.exitF(hash(f0, seed)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (f.op <= .01) { g.attr('display', 'none'); return a; }
      const pose = (fr + f0) % 3, bx = (hash(pose, f0 + 40) - .5) * 3 * boil, by = (hash(pose, f0 + 50) - .5) * 3 * boil, br = (hash(pose, f0 + 60) - .5) * 2 * boil;
      const k = a.u < 1 ? .5 + .5 * a.u : 1, s = k + a.e * .28, dy = drop ? -drop * (a.u < 1 ? (1 - a.u) * (1 - a.u) : 0) + a.e * drop * .06 : 0;
      g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2))
        .attr('transform', `translate(${f1(x + f.dx + bx)} ${f1(y + f.dy + dy + by)}) rotate(${(rot + a.e * 5 + f.r + br).toFixed(2)}) scale(${(sx * s).toFixed(3)} ${(sy * s).toFixed(3)})`);
      return a;
    },
  };
  return S;
}

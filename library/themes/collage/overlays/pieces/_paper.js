// PAPERCUT helpers: everything in this theme is cut paper lying on a cream card table. Soft real shadows (a tight contact shadow plus a wide ambient one),
// torn / deckled edges, tape, clips, folds. All helpers are PURE in T (no Math.random / Date.now): ragged edges come from hash(i, seed).
// Conventions: sheet()/scrap()/label()/tape() return a <g> whose ORIGIN IS THE CENTRE of the object (so xf(n, cx, cy, scale, rot) pivots on the middle).
import {C, F, text, clamp, ease, span, POP, RISE, hash, measure} from '../../kit.js';
import {FIBRE} from './_fibre.js';

const f1 = n => (+n).toFixed(1);
const ap = (p) => p.root ?? p;

/** filters used by every paper object, created once per stage: pl1 = paper resting on the table, pl2 = paper lifted a little (bigger softer shadow), fibre = paper grain overlay */
export function paperDefs(st) {
  if (st._pp) return st._pp;
  const d = st.defs, id = st.id;
  const shadow = (name, [dy1, s1, o1], [dy2, s2, o2]) => {
    const f = d.append('filter').attr('id', `${id}-${name}`).attr('x', '-25%').attr('y', '-25%').attr('width', '150%').attr('height', '160%').attr('color-interpolation-filters', 'sRGB');
    f.append('feGaussianBlur').attr('in', 'SourceAlpha').attr('stdDeviation', s1).attr('result', 'b1');
    f.append('feOffset').attr('in', 'b1').attr('dy', dy1).attr('result', 'o1');
    f.append('feFlood').attr('flood-color', C.ink).attr('flood-opacity', o1).attr('result', 'c1');
    f.append('feComposite').attr('in', 'c1').attr('in2', 'o1').attr('operator', 'in').attr('result', 's1');
    f.append('feGaussianBlur').attr('in', 'SourceAlpha').attr('stdDeviation', s2).attr('result', 'b2');
    f.append('feOffset').attr('in', 'b2').attr('dy', dy2).attr('result', 'o2');
    f.append('feFlood').attr('flood-color', C.ink).attr('flood-opacity', o2).attr('result', 'c2');
    f.append('feComposite').attr('in', 'c2').attr('in2', 'o2').attr('operator', 'in').attr('result', 's2');
    const m = f.append('feMerge'); m.append('feMergeNode').attr('in', 's2'); m.append('feMergeNode').attr('in', 's1'); m.append('feMergeNode').attr('in', 'SourceGraphic');
  };
  shadow('pl1', [1.6, 1.3, .34], [7, 7, .2]);
  shadow('pl2', [2.6, 2, .3], [16, 15, .26]);
  const pt = d.append('pattern').attr('id', `${id}-fibre`).attr('width', 256).attr('height', 256).attr('patternUnits', 'userSpaceOnUse'); pt.append('image').attr('href', FIBRE).attr('width', 256).attr('height', 256);
  return st._pp = {lift1: `url(#${id}-pl1)`, lift2: `url(#${id}-pl2)`, fibre: `url(#${id}-fibre)`};   // fibre is a pattern: use it as a FILL
}

/** a rectangle whose chosen sides are torn: sides is any of 't' 'r' 'b' 'l'. Path in absolute coordinates (x, y = top-left). */
export function tornPath(x, y, w, h, {seed = 1, amp = 3.2, step = 13, sides = 'tblr'} = {}) {
  const pts = [];
  const edge = (x0, y0, x1, y1, on, nx, ny, k) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / step));
    for (let i = 0; i < n; i++) { const t = i / n, dd = on ? (hash(i + k * 97, seed + k) - .5) * 2 * amp : 0; pts.push([x0 + (x1 - x0) * t + nx * dd, y0 + (y1 - y0) * t + ny * dd]); }
  };
  edge(x, y, x + w, y, sides.includes('t'), 0, 1, 1); edge(x + w, y, x + w, y + h, sides.includes('r'), 1, 0, 2);
  edge(x + w, y + h, x, y + h, sides.includes('b'), 0, 1, 3); edge(x, y + h, x, y, sides.includes('l'), 1, 0, 4);
  return 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
}

/** a sheet of paper (origin = centre). o: fill, rot (static tilt, deg), lift 0|1|2 (shadow), torn: sides that are torn ('' = clean cut with tiny rounded corners), seed, grain (0..1 fibre texture on top).
 *  Returns the <g>; its content area is x -w/2..w/2, y -h/2..h/2. A torn edge shows a pale fibre rim under the sheet. */
export function sheet(st, parent, w, h, {fill = C.card, rot = 0, lift = 1, torn = '', seed = 1, r = 5, grain = .55} = {}) {
  const pp = paperDefs(st), g = ap(parent).append('g'), inner = g.append('g');
  if (lift) inner.attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
  if (torn) {
    inner.append('path').attr('d', tornPath(-w / 2 - 1.8, -h / 2 - 1.8, w + 3.6, h + 3.6, {seed: seed + 5, amp: 3.4, sides: torn})).attr('fill', C.card2);
    inner.append('path').attr('d', tornPath(-w / 2, -h / 2, w, h, {seed, amp: 3, sides: torn})).attr('fill', fill);
  } else inner.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', r).attr('fill', fill);
  if (grain) g.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', r).attr('fill', pp.fibre).attr('opacity', grain).attr('pointer-events', 'none');
  g.attr('data-w', w).attr('data-h', h);
  if (rot) g.attr('transform', `rotate(${rot})`);
  g.content = inner;   // append your own children to g (they sit on the sheet), not to g.content
  return g;
}

/** an irregular cut-out scrap (5-8 corners) with shadow. radius ~ size. Origin = centre. */
export function scrap(st, parent, radius, {fill = C.clay, seed = 1, lift = 1, n = 6} = {}) {
  const pp = paperDefs(st), g = ap(parent).append('g');
  const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (hash(i, seed) - .5) * .6, rr = radius * (.6 + hash(i, seed + 3) * .5); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  g.append('path').attr('d', 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z').attr('fill', fill).attr('stroke-linejoin', 'round').attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
  return g;
}

/** a torn paper label with text (teal by default). Returns {g, w, h}; origin = centre. */
export function paperLabel(st, parent, str, {size = 44, fill = C.crimson, color = C.card, font = F.italic, weight = 600, seed = 3, padX = 22, padY = 10, lift = 1, rot = 0} = {}) {
  const w = measure(str, size, {font, weight}) + padX * 2, h = size * 1.3 + padY, pp = paperDefs(st), g = ap(parent).append('g');
  g.append('path').attr('d', tornPath(-w / 2, -h / 2, w, h, {seed, amp: 2.6, step: 11, sides: 'tblr'})).attr('fill', fill).attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
  text(g, 0, size * .33, str, {font, weight, size, anchor: 'middle', color});
  if (rot) g.attr('transform', `rotate(${rot})`);
  return {g, w, h};
}

/** washi tape strip across a corner or a seam (translucent, notched ends). Origin = centre. */
export function tape(parent, w = 130, h = 38, {fill = C.blush, op = .82, stripe = true} = {}) {
  const g = ap(parent).append('g'), n = 5, pts = [];
  for (let i = 0; i <= n; i++) pts.push([-w / 2 + (i % 2 ? 4 : 0), -h / 2 + h * i / n]);
  for (let i = n; i >= 0; i--) pts.push([w / 2 - (i % 2 ? 4 : 0), -h / 2 + h * i / n]);
  g.append('path').attr('d', 'M' + [...pts.slice(0, n + 1), ...pts.slice(n + 1)].map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z').attr('fill', fill).attr('opacity', op);
  if (stripe) for (let x = -w / 2 + 14; x < w / 2 - 8; x += 18) g.append('line').attr('x1', x).attr('y1', -h / 2 + 4).attr('x2', x - 8).attr('y2', h / 2 - 4).attr('stroke', C.card).attr('stroke-width', 3).attr('opacity', .45);
  return g;
}

/** a metal paper clip (stroke), a thumbtack, a staple: small fixings. Origin = centre. */
export function clip(parent, {s = 1, color = C.umber} = {}) {
  const g = ap(parent).append('g');
  g.append('path').attr('d', `M-9 ${-34 * s} v${58 * s} a9 9 0 0 0 18 0 v${-52 * s} a14 14 0 0 0 -28 0 v${60 * s}`).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 4.5 * s).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  return g;
}
export function tack(st, parent, {r = 13, fill = C.crimson} = {}) {
  const g = ap(parent).append('g'); g.append('circle').attr('r', r).attr('fill', fill).attr('filter', paperDefs(st).lift1);
  g.append('circle').attr('cx', -r * .3).attr('cy', -r * .3).attr('r', r * .3).attr('fill', '#FFFFFF').attr('opacity', .55); return g;
}

/** a dog-ear: a folded top-right corner on a sheet of size w x h (centred origin). The fold flap is lighter, the cut-off corner shows the table. */
export function dogear(parent, w, h, {size = 60, fill = C.stone, under = C.paper} = {}) {
  const g = ap(parent).append('g'), x = w / 2, y = -h / 2;
  g.append('path').attr('d', `M${x - size} ${y} L${x} ${y} L${x} ${y + size} Z`).attr('fill', under);
  g.append('path').attr('d', `M${x - size} ${y} L${x} ${y + size} L${x - size} ${y + size} Z`).attr('fill', fill);
  g.append('path').attr('d', `M${x - size} ${y} L${x} ${y + size}`).attr('stroke', C.ink).attr('stroke-opacity', .18).attr('stroke-width', 1.5).attr('fill', 'none');
  return g;
}

// ------------------------------------------------------------------ motion: paper is dropped, slid, unfolded, flutters. All return raw progress q (0..1).
const T3 = (n, x, y, s, rot) => n.attr('transform', `translate(${f1(x)} ${f1(y)}) rotate(${(+rot).toFixed(2)}) scale(${Math.max(0, s).toFixed(4)})`);
/** paper dropped onto the table from above: starts 1.35x (close to the camera), lands with an elastic settle and a tilt that wobbles out. */
export function drop(n, T, t0, {x = 0, y = 0, s = 1, rot = 0, from = 1.38, len = .44, dy = -70, spin = null} = {}) {
  const q = span(T, t0, len), e = POP(q), sp = spin ?? (hash(Math.round(t0 * 100), 9) - .5) * 22;
  T3(n, x, y + (1 - e) * dy, s * (from + (1 - from) * e), rot + (1 - e) * sp).attr('opacity', clamp(q * 6).toFixed(3));
  return q;
}
/** paper slid in from outside the frame (fromX/fromY = offset it starts at), glides then settles with a small overshoot. */
export function slide(n, T, t0, {x = 0, y = 0, fromX = 0, fromY = 0, s = 1, rot = 0, len = .5, spin = 0} = {}) {
  const q = span(T, t0, len), e = POP(q);
  T3(n, x + (1 - e) * fromX, y + (1 - e) * fromY, s, rot + (1 - e) * spin).attr('opacity', clamp(q * 8).toFixed(3));
  return q;
}
/** a pop-up: unfolds from a crease. h = height of the object, axis 'y' unfolds upward from its bottom edge, 'x' sideways from its left edge. */
export function unfold(n, T, t0, {x = 0, y = 0, s = 1, rot = 0, len = .46, h = 200, w = 200, axis = 'y'} = {}) {
  const q = span(T, t0, len), e = Math.max(0, POP(q));
  const sx = axis === 'x' ? e : 1, sy = axis === 'y' ? e : 1, px = axis === 'x' ? -w / 2 : 0, py = axis === 'y' ? h / 2 : 0;
  n.attr('transform', `translate(${f1(x)} ${f1(y)}) rotate(${(+rot).toFixed(2)}) scale(${s}) translate(${px} ${py}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-px} ${-py})`).attr('opacity', clamp(q * 8).toFixed(3));
  return q;
}
/** degrees of idle sway for a resting piece of paper (stays small and slow) */
export const flutter = (T, seed = 0, amp = 1.1) => amp * Math.sin(T * 1.7 + hash(seed, 5) * 6.283) * (.6 + .4 * Math.sin(T * .53 + seed));
/** a paper scrap flying out: returns {x, y, rot, op} for scrap j launched at time t0 from (ox, oy), gravity pulls it down, it flips as it falls. */
export function flyer(T, t0, j, ox, oy, {speed = 640, life = 1.0} = {}) {
  const t = T - t0; if (t < 0 || t > life) return null;
  const a = -Math.PI / 2 + (hash(j, 21) - .5) * 2.3, v = speed * (.5 + hash(j, 22) * .7);
  return {x: ox + Math.cos(a) * v * t, y: oy + Math.sin(a) * v * t + 900 * t * t, rot: (hash(j, 23) - .5) * 900 * t, op: 1 - Math.pow(t / life, 3), flip: Math.cos(t * (8 + hash(j, 24) * 8))};
}

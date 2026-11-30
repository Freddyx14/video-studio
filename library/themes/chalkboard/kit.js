// Chalkboard theme drawing kit. Every piece in the theme draws with these colours, fonts and chalk helpers.
//
// THE STYLE  a maths classroom blackboard (original work in the genre of chalk talks).
//   Surface   Deep green slate with soft eraser smudges and a little chalk dust; no gloss. A black slate ('stone'),
//             a blue one ('sky') and a brown one ('dusk') are its alternates.
//   Type      Everything on the board is written by hand. Two voices: a fat chalk-marker capital (Permanent Marker)
//             for THE word, and quick handwriting (Caveat 700) for numbers, sentences and small print. White chalk is
//             the voice, yellow chalk the emphasis, sky and pink chalk for a second and third thing. Edges are rough.
//   Paper     Printouts (articles, posts, screenshots) and notes are cream sheets taped to the board, a little crooked,
//             written on in dark green ink and marked up in chalk: a highlighter swipe, a circle round a number, ticks.
//   Motion    Writing goes on left to right, as a hand would; marks draw along their stroke; numbers count while
//             they are written; paper is slapped on (a fast pop, a small settle). Nothing bounces for long.
//
// The engine is shared with the fashion theme (`"extends": "fashion"`): the same piece contract and the same kit
// interface, redrawn here in chalk, so every fashion piece this theme does not have itself draws with this file.
// The role names of the shared engine are kept: poppy = yellow chalk (THE accent), cobalt = sky, sun = pink;
// bone = paper, ink = the deep slate. The second half of the file is the theme's own chalk helpers (plain DOM, not d3),
// used by its own pieces (overlays/chalk-board, overlays/chalk-clip).
// Everything here is a pure function of its inputs: pieces set every animated value from t.
import {clamp, span, mix, easeOut, easeInOut, easeBack} from '/library/_shared/kit.js';
export {clamp, span, mix, easeOut, easeInOut, easeBack};

// ---------------------------------------------------------------- colours and type
export const C = {
  white: '#F5F2E6', bone: '#F4EEDC', ink: '#172C24', coal: '#1F3A30', smoke: '#8FA398', ash: '#B9C7BC',
  poppy: '#F7D95B', cobalt: '#8FD3F0', sun: '#F5A3B8',
  // the theme's own names
  slate: '#1F3A30', slateDeep: '#172C24', slateLight: '#2B4A3E', chalk: '#F5F2E6', dust: '#B9C7BC', yellow: '#F7D95B', sky: '#8FD3F0', pink: '#F5A3B8', paper: '#FFFFFF', tape: '#E9DFB4',
};
/** Data colours, in the order diagrams should use them: yellow chalk first, then sky, pink and the quiet ones. */
export const series = [C.poppy, C.cobalt, C.sun, C.ash, C.smoke, C.slateLight];
export const accents = {poppy: C.poppy, cobalt: C.cobalt, sun: C.sun, white: C.white};
/** Marker colours that read on paper, for an accent asked for on a light ground. */
const MARKER = {[C.poppy]: '#C77A12', [C.cobalt]: '#1F6F99', [C.sun]: '#C2456A', [C.white]: C.ink};
/** Boards (stand-ins for footage): [base, a lighter smudge, a darker smudge, dust]. */
export const fields = {
  noir: ['#1F3A30', '#2B4A3E', '#172C24', '#F5F2E6'],
  bone: ['#234236', '#30554A', '#1A3229', '#F5F2E6'],        // a freshly wiped board: where diagrams are drawn
  sky: ['#25384A', '#33495E', '#1B2A38', '#EEF3F6'],
  meadow: ['#28503C', '#366650', '#1D3B2C', '#F5F2E6'],
  stone: ['#26292B', '#353A3C', '#1B1E20', '#F2F2EE'],
  dusk: ['#4A302B', '#5E4038', '#372320', '#F6EEE6'],
  // The bold grounds, for fast edits. Poppy and cobalt take chalk-white writing, sun (pink) takes ink.
  poppy: ['#8A6712', '#A37D1F', '#6F520C', '#FFF6D6'],
  cobalt: ['#1E5B7C', '#2A7196', '#164660', '#E6F6FF'],
  sun: ['#F5A3B8', '#F9BFCD', '#EC8CA5', '#FFFFFF'],
};
/** Grounds that take ink writing. */
export const LIGHT = ['sun'];
export const F = {wide: 'Permanent Marker', tall: 'Caveat', hand: 'Caveat', loud: 'Permanent Marker', text: 'Inter Tight'};
/** Type roles. spacing is in em; `scale` makes handwriting (small for its point size) as large as the sans it stands in for. */
export const type = {
  wide: {font: F.wide, weight: 400, spacing: .0, scale: .94},      // THE word: fat chalk-marker capitals
  tall: {font: F.tall, weight: 700, spacing: .02, scale: 1.3},     // the quick handwritten word
  num: {font: F.tall, weight: 700, spacing: .0, scale: 1.25},      // numerals, written fast
  label: {font: F.tall, weight: 700, spacing: .07, scale: 1.25},   // small print, always caps
  text: {font: F.tall, weight: 600, spacing: .0, scale: 1.3},      // sentences
  bold: {font: F.tall, weight: 700, spacing: .0, scale: 1.3},      // short emphasised phrases
};
export const FRAME = {width: 1080, height: 1920};

export const tone = c => C[c] ?? c ?? C.poppy;
export const up = s => String(s ?? '').toUpperCase();
export const flat = s => String(s ?? '').replace(/\n/g, ' ');
/** The inks of a piece: `field` decides ink or chalk writing, `accent` the one colour. */
export function look(accent, field = 'noir') {
  const light = LIGHT.includes(field), a = accents[accent] ?? (field === 'poppy' ? C.white : C.poppy);
  return {light, head: light ? C.ink : C.white, soft: light ? '#2B4A3E' : '#E6E7DC', dim: light ? '#4F6A5D' : C.ash, line: light ? C.ink : C.white, accent: light ? MARKER[a] ?? a : a, bg: fields[field]?.[0] ?? C.slate};
}

// ---------------------------------------------------------------- motion
/** Seeded pseudo-random 0..1 (pieces may not use Math.random). */
export const hash = (n, seed = 0) => { const x = Math.sin(n * 127.1 + seed * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
/** THE theme ease: arrive fast, settle for a long time, never overshoot. */
export const glide = x => 1 - Math.pow(1 - clamp(x), 4);
/** Slow start and slow stop, for panels and cards that travel. */
export const swell = x => { x = clamp(x); return x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2; };
export const easeIn = x => { x = clamp(x); return x * x * x; };
/** Opacity of something that fades up starting at `start`. */
export const fade = (t, start, length = .4) => easeInOut(span(t, start, length));
/** 0 while a piece is up, rising to 1 over its last `len` seconds when the storyboard gives it a `life`. */
export const leave = (t, life, len = .3) => life ? easeInOut(span(t, life - len, len)) : 0;
/** Overall opacity of an overlay: fades up, and dims away before `life` ends. */
export const presence = (t, life, len = .3) => fade(t, 0, .25) * (1 - leave(t, life, len));
/** The barely visible push-in everything keeps doing while it holds: a scale factor. */
export const drift = (t, amount = .03, over = 8) => 1 + amount * (1 - Math.exp(-t / over * 2.2));
/** Reveal a stroked path by drawing along its length. q is 0..1 (ease it yourself). */
export function draw(path, q) {
  const n = path.node(), length = n.__len ??= n.getTotalLength() || 1;
  path.attr('stroke-dasharray', `${length} ${length}`).attr('stroke-dashoffset', length * (1 - clamp(q))).attr('visibility', q <= 0 ? 'hidden' : null);   // null, not 'visible': that would show through a hidden parent
}
export const comma = n => Math.round(n).toLocaleString('en-US');
export const pad2 = n => String(n).padStart(2, '0');

// ---------------------------------------------------------------- stage
let stages = 0;
/** The chalk edge: a little displacement, then small holes bitten out. `shadow` adds a dark halo so chalk reads on footage. */
function roughFilter(defs, id, seed = 1, shadow = 0) {
  const f = defs.append('filter').attr('id', id).attr('x', '-20%').attr('y', '-30%').attr('width', '140%').attr('height', '160%');
  f.append('feTurbulence').attr('type', 'fractalNoise').attr('baseFrequency', '.9').attr('numOctaves', 2).attr('seed', 7 + seed).attr('result', 'n');
  f.append('feDisplacementMap').attr('in', 'SourceGraphic').attr('in2', 'n').attr('scale', 3.2).attr('xChannelSelector', 'R').attr('yChannelSelector', 'G').attr('result', 'd');
  f.append('feColorMatrix').attr('in', 'n').attr('type', 'matrix').attr('values', '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.1 1.8').attr('result', 'holes');
  f.append('feComposite').attr('in', 'd').attr('in2', 'holes').attr('operator', 'in').attr('result', 'c');
  if (shadow) f.append('feDropShadow').attr('in', 'c').attr('dx', 0).attr('dy', 2).attr('stdDeviation', 9).attr('flood-color', '#06100B').attr('flood-opacity', shadow);
  return `url(#${id})`;
}
/**
 * An SVG stage.
 *   mode 'overlay' -> transparent 1080x1920, to sit on footage (chalk writing with a dark halo).
 *   mode 'title'   -> a full-frame board, 1080 wide and as tall as its element (1080..1920): lay out from W and H.
 *   mode 'card'    -> a 1000x1000 board for diagrams; `clear: true` leaves it see-through for footage.
 * Returns {svg, defs, under, root, id, W, H, ink, k, sq, soft, lift, rough, tick}: `under` is behind `root`;
 * `soft` is a filter url for chalk on footage, `lift` one for a card lifted off the board, `rough` the chalk edge alone.
 * On a board the whole of `root` already has the chalk edge.
 */
export function stage(el, {mode = 'card', clear = false, accent, field = 'noir', seed = 1} = {}) {
  const d3 = window.d3, id = `ck${++stages}`, overlay = mode === 'overlay', cw = el.clientWidth || 1080, ch = el.clientHeight || 1920;
  const W = mode === 'card' ? 1000 : 1080, H = mode === 'card' ? 1000 : overlay ? 1920 : Math.round(clamp(W * ch / cw, 1080, 1920));
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet').style('overflow', 'hidden');
  const defs = svg.append('defs'), under = svg.append('g'), root = svg.append('g'), see = overlay || clear;
  const lift = defs.append('filter').attr('id', `${id}-lift`).attr('x', '-40%').attr('y', '-40%').attr('width', '180%').attr('height', '180%');
  lift.append('feDropShadow').attr('dx', 0).attr('dy', 16).attr('stdDeviation', 20).attr('flood-color', '#06100B').attr('flood-opacity', .55);
  const st = {svg, defs, under, root, id, W, H, field: see ? 'noir' : field, ink: look(accent, see ? 'noir' : field), k: H / 1920, sq: H < 1500, n: 0, overlay, clear,
    soft: roughFilter(defs, `${id}-soft`, seed, .75), rough: roughFilter(defs, `${id}-rough`, seed), lift: `url(#${id}-lift)`, tick: () => {}};
  el.style.background = see ? 'transparent' : st.ink.bg;
  if (!see) { backdrop(under, st, 0, 0, W, H, field, {seed}); root.attr('filter', st.rough); }
  return st;
}
export const uid = st => `${st.id}-${++st.n}`;
/** A clip rectangle; returns the value for a clip-path attribute. */
export function clipBox(st, x, y, w, h, r = 0) { const id = uid(st); st.defs.append('clipPath').attr('id', id).append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r); return `url(#${id})`; }
/** A clip rectangle whose box is animated; returns {url, rect, set(x, y, w, h)}. */
export function clipLive(st) { const id = uid(st), rect = st.defs.append('clipPath').attr('id', id).append('rect'); return {url: `url(#${id})`, rect, set(x, y, w, h) { rect.attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', Math.max(0, h)); return this; }}; }
/** A linear gradient; returns the value for a fill. Angle 0 runs left to right, 90 bottom to top. Stops: colour or [colour, opacity]. */
export function gradient(st, stops, angle = 90) {
  const id = uid(st), a = angle * Math.PI / 180, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2;
  const g = st.defs.append('linearGradient').attr('id', id).attr('x1', .5 - dx).attr('y1', .5 + dy).attr('x2', .5 + dx).attr('y2', .5 - dy);
  stops.forEach((s, i) => { const [color, opacity = 1] = [].concat(s); g.append('stop').attr('offset', i / (stops.length - 1)).attr('stop-color', color).attr('stop-opacity', opacity); });
  return `url(#${id})`;
}
/** A soft round smudge (radial gradient fading to nothing); returns the value for a fill. */
export function glow(st, color, opacity = 1) {
  const id = uid(st), g = st.defs.append('radialGradient').attr('id', id);
  [[0, opacity], [.5, opacity * .5], [1, 0]].forEach(([o, a]) => g.append('stop').attr('offset', o).attr('stop-color', color).attr('stop-opacity', a));
  return `url(#${id})`;
}
/**
 * A board filling the box: the slate, eraser smudges (soft wide strokes, lighter and darker) and a little chalk dust.
 * It does not move: set(t) is there for the shared engine. `dim` 0..1 darkens it.
 */
export function backdrop(g, st, x, y, w, h, name = 'noir', {dim = 0, seed = 0} = {}) {
  const [base, lightC, darkC, dustC] = fields[name] ?? fields.noir, box = g.append('g').attr('clip-path', clipBox(st, x, y, w, h));
  box.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('fill', base);
  const count = Math.max(4, Math.round(w * h / 170000));
  for (let i = 0; i < count; i++) {
    const cx = x + hash(i, seed) * w, cy = y + hash(i, seed + 3) * h, rx = (.2 + hash(i, seed + 5) * .32) * w, ry = (.035 + hash(i, seed + 7) * .05) * h + 18, light = hash(i, seed + 9) > .4;
    box.append('ellipse').attr('cx', cx).attr('cy', cy).attr('rx', rx).attr('ry', ry).attr('fill', glow(st, light ? lightC : darkC, light ? .75 : .8)).attr('transform', `rotate(${(hash(i, seed + 11) - .5) * 30} ${cx} ${cy})`);
  }
  const dust = uid(st), f = st.defs.append('filter').attr('id', dust).attr('x', 0).attr('y', 0).attr('width', '100%').attr('height', '100%'), rgb = [1, 3, 5].map(i => (parseInt(dustC.slice(i, i + 2), 16) / 255).toFixed(2));
  f.append('feTurbulence').attr('type', 'fractalNoise').attr('baseFrequency', '.75').attr('numOctaves', 2).attr('seed', 3 + seed);
  f.append('feColorMatrix').attr('type', 'matrix').attr('values', `0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  0 0 0 1.4 -.78`);
  box.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('filter', `url(#${dust})`).attr('opacity', LIGHT.includes(name) ? .25 : .5);
  if (dim) box.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('fill', '#06100B').attr('opacity', dim);
  return {g: box, set() { return this; }};
}
/**
 * The theme's frame device without footage: a small slate hung on the board, with a chalk line round it.
 * Returns {g, set(t, q)}: q 0..1 puts it up (ease it yourself).
 */
export function plate(g, st, x, y, w, h, name = st.field, {seed = 4} = {}) {
  const outer = g.append('g').attr('transform', `translate(${x + w / 2} ${y + h / 2})`), inner = outer.append('g'), light = LIGHT.includes(name);
  inner.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', 6).attr('fill', '#0B1611').attr('filter', st.lift);
  backdrop(inner, st, -w / 2, -h / 2, w, h, name, {seed});
  inner.append('rect').attr('x', -w / 2 + 3).attr('y', -h / 2 + 3).attr('width', Math.max(0, w - 6)).attr('height', Math.max(0, h - 6)).attr('rx', 5).attr('fill', 'none').attr('stroke', light ? C.ink : C.white).attr('stroke-width', 5).attr('opacity', .8);
  return {g: inner, x, y, w, h, set(t, q = 1) { inner.attr('opacity', easeInOut(span(q, 0, .5))).attr('transform', `scale(${.9 + .1 * clamp(q)})`); return this; }};
}

// ---------------------------------------------------------------- text: measuring, fitting, splitting
const ctx = document.createElement('canvas').getContext('2d'), caps = {};
const face = (o = {}) => ({...type[o.role ?? 'wide'], ...Object.fromEntries(Object.entries(o).filter(([k, v]) => v != null && k !== 'role'))});
const css = (size, f) => `${f.weight} ${size * (f.scale ?? 1)}px "${f.font}"`;
const track = (size, f) => f.spacing * size * (f.scale ?? 1);
/** Width of a string in px. `o` = {role, font, weight, spacing}. */
export function measure(str, size, o) { const f = face(o); ctx.font = css(100, f); return (ctx.measureText(str).width + track(100, f) * [...String(str)].length) * size / 100; }
/** Height of a capital letter at this size. */
export function capH(size, o) { const key = css(100, face(o)); if (!caps[key]) { ctx.font = key; caps[key] = ctx.measureText('H').actualBoundingBoxAscent || 72; } return caps[key] * size / 100; }
/** The largest size (up to max) at which every line fits the width. */
export const fit = (lines, width, max, o) => Math.min(max, ...[].concat(lines).map(l => 100 * width / Math.max(1, measure(l, 100, o))));
/** Break a sentence into lines no wider than `width` at this size. */
export function wrap(str, size, width, o) {
  const lines = []; let line = '';
  for (const w of String(str).split(/\s+/).filter(Boolean)) { const next = line ? line + ' ' + w : w; if (line && measure(next, size, o) > width) { lines.push(line); line = w; } else line = next; }
  if (line) lines.push(line); return lines;
}
/** The largest size (max down to min) at which the sentence wraps inside a width x height box: {size, lines, pitch}. */
export function flow(str, width, height, max, min = 26, o, leading = 1.7) {
  for (let size = max; ; size -= 2) { const lines = wrap(str, size, width, o), pitch = capH(size, o) * leading; if (size <= min || (lines.length * pitch <= height && lines.every(l => measure(l, size, o) <= width))) return {size, lines: balance(str, size, width, lines, o), pitch}; }
}
/** Even out a wrapped block so the last line is not a lone word: the narrowest wrap that keeps the same number of lines. */
function balance(str, size, width, lines, o) {
  if (lines.length < 2) return lines;
  let best = lines;
  for (let w = width * .96; w > width * .45; w -= width * .04) { const next = wrap(str, size, w, o); if (next.length !== lines.length || next.some(l => measure(l, size, o) > width)) break; best = next; }
  return best;
}
/** Plain writing; '\n' starts a new line. role: wide | tall | num | label | text | bold. */
export function txt(g, x, y, str, {size = 30, color = C.white, role = 'text', anchor = 'start', leading = 1.4, ...rest} = {}) {
  const f = face({role, ...rest}), n = g.append('text').attr('x', x).attr('y', y).attr('fill', color).attr('text-anchor', anchor).style('font', css(size, f)).style('letter-spacing', `${f.spacing}em`);
  if (anchor === 'middle') n.attr('dx', track(size, f) / 2); else if (anchor === 'end') n.attr('dx', track(size, f));
  String(str ?? '').split('\n').forEach((line, i) => n.append('tspan').attr('x', x).attr('dy', i ? `${leading}em` : 0).text(line));
  return n;
}
/** Small print is drawn this much larger than the sizes pieces ask for: tiny on a cinema screen is unreadable on a phone. */
export const SMALL = 1.4;
/** Small print: handwritten capitals, a little spread out. */
export const label = (g, x, y, str, {size = 22, color = C.white, anchor = 'start', ...rest} = {}) => txt(g, x, y, up(flat(str)), {size: size * SMALL, color, anchor, role: 'label', ...rest});
/**
 * A line of writing split into separately animated units: by 'letter', 'word' or 'all'.
 * Returns [{g, text, cx, y, w, cap, size, i, n, str, mid}] (mid = x of the middle of the whole line);
 * move a unit with pose(), or use reveal() below.
 */
export function glyphs(g, str, x, y, size, {by = 'letter', anchor = 'start', color = C.white, ...rest} = {}) {
  const o = {role: 'wide', ...rest}, f = face(o), pad = track(size, f), total = measure(str, size, o) - pad, x0 = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x, cap = capH(size, o);
  const parts = by === 'letter' ? [...str].map((c, i) => [c, i]) : by === 'word' ? [...str.matchAll(/\S+/g)].map(m => [m[0], m.index]) : [[str, 0]];
  return parts.filter(([c]) => c.trim()).map(([c, at], i, all) => {
    const w = measure(c, size, o) - pad, cx = x0 + measure(str.slice(0, at), size, o) + w / 2, inner = g.append('g').attr('transform', `translate(${cx} ${y})`).append('g');
    const text = inner.append('text').attr('text-anchor', 'middle').attr('fill', color).style('font', css(size, f)).style('letter-spacing', by === 'letter' ? null : `${f.spacing}em`).text(c);
    if (by !== 'letter') text.attr('dx', pad / 2);
    return {g: inner, text, cx, y, w, cap, size, i, n: all.length, str: c, mid: x0 + total / 2};
  });
}
/** Move, scale (about the middle of the cap height), fade and soften one unit from glyphs(). `blur` is in px. */
export function pose(u, {x = 0, y = 0, sx = 1, sy = sx, o = 1, blur = 0} = {}) {
  u.g.attr('transform', `translate(${x} ${y - u.cap / 2}) scale(${sx} ${sy}) translate(0 ${u.cap / 2})`).attr('opacity', o).style('filter', blur > .3 && o > 0 ? `blur(${blur.toFixed(2)}px)` : null);
}
/**
 * THE signature motion: a word is written, letter by letter, left to right; each letter lands a touch low and
 * dusty and sharpens at once.
 *   mode 'type' and 'scatter'   one letter after another (chalk never jumps about: both write in order)
 *   mode 'settle'               all together (small print, second lines)
 * `start` seconds, `step` between letters, `len` each letter's arrival; `x` 0..1 is the piece leaving (rubbed out).
 * Returns the time at which the last letter has landed.
 */
export function reveal(units, t, {mode = 'type', start = 0, step = .06, len = .26, x = 0} = {}) {
  const n = units.length, total = mode === 'settle' ? len * 2.2 : (n - 1) * step + len;
  units.forEach((u, i) => {
    const q = mode === 'settle' ? span(t, start, len * 1.6) : span(t, start + i * step, len), e = glide(q);
    pose(u, {y: (1 - e) * u.cap * .12, o: easeInOut(span(q, 0, .6)) * (1 - x), blur: ((1 - e) * .05 + x * .1) * u.size});
  });
  return start + total;
}
/** How long reveal() takes for a string, so pieces can cue what follows. */
export const revealTime = (str, {mode = 'type', step = .06, len = .26} = {}) => mode === 'settle' ? len * 2.2 : (Math.max(1, [...String(str).replace(/\s/g, '')].length) - 1) * step + len;

// ---------------------------------------------------------------- shapes
/** A chalk line (never thinner than a stick of chalk draws). */
export const stroke = (g, d, color = C.white, width = 2) => g.append('path').attr('d', d).attr('fill', 'none').attr('stroke', color).attr('stroke-width', Math.max(4, width * 1.7)).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
/** A horizontal chalk line that draws from its middle outwards. Returns {node, set(q)}. */
export function rule(g, x, y, w, color = C.white, width = 2) {
  const hgt = Math.max(4, width * 1.8), n = g.append('rect').attr('y', y - hgt / 2).attr('height', hgt).attr('rx', hgt / 2).attr('fill', color);
  return {node: n, set(q) { q = clamp(q); n.attr('x', x + w / 2 * (1 - q)).attr('width', w * q); return this; }};
}
/** A small cross centred on (x, y). */
export const cross = (g, x, y, r = 12, color = C.white, width = 2) => stroke(g, `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`, color, width);
/** Corner ticks of a box (an open frame: four L shapes of length l). */
export const ticks = (x, y, w, h, l = 36) => `M${x} ${y + l}V${y}H${x + l}M${x + w - l} ${y}H${x + w}V${y + l}M${x + w} ${y + h - l}V${y + h}H${x + w - l}M${x + l} ${y + h}H${x}V${y + h - l}`;
/** The one accent mark: a dab of yellow chalk. */
export const dot = (g, x, y, r = 7, color = C.poppy) => g.append('circle').attr('cx', x).attr('cy', y).attr('r', r * 1.15).attr('fill', color);
/** A chalk ring. */
export const ring = (g, x, y, r, color = C.white, width = 2) => g.append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', 'none').attr('stroke', color).attr('stroke-width', Math.max(4, width * 1.7));
/** A tick mark inside an s x s box whose top-left is (x, y). */
export const tickPath = (x, y, s) => `M${x + s * .18} ${y + s * .54}L${x + s * .42} ${y + s * .78}L${x + s * .84} ${y + s * .24}`;
/** A sheet of paper (a note taped to the board), optionally lifted off it with st.lift. */
export function sheet(g, x, y, w, h, {fill = C.bone, lift = null, opacity = 1} = {}) {
  return g.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', 4).attr('fill', fill).attr('fill-opacity', opacity).attr('filter', lift);
}
/** The line of small print along the bottom of a board, centred: parts joined by thin bars. Returns {node, set(t, start, x)}. */
export function credit(g, st, parts, y, {size = 20, color = C.white, opacity = .82} = {}) {
  const str = [].concat(parts).filter(Boolean).map(s => up(flat(s))).join('   |   '), s = Math.min(size, fit(str, st.W - 160, size, {role: 'label'}));
  const n = label(g, st.W / 2, y, str, {size: s, color, anchor: 'middle'});
  return {node: n, set(t, start = .5, x = 0) { n.attr('opacity', fade(t, start, .6) * opacity * (1 - x)); return this; }};
}
/** Small print in the corners of a board (up to four: top-left, top-right, bottom-left, bottom-right). Returns {set(t, start)}. */
export function cornerLabels(st, labels = [], {m = 70, size = 20, color = st.ink.head, top = 96} = {}) {
  const {root, W, H} = st, nodes = [];
  labels.slice(0, 4).forEach((text, i) => { if (!text) return; const right = i % 2 === 1, low = i > 1; nodes.push(label(root, right ? W - m : m, low ? H - top + 22 : top, text, {size, color, anchor: right ? 'end' : 'start'})); });
  return {nodes, set(t, start = .5) { nodes.forEach((n, i) => n.attr('opacity', fade(t, start + i * .1, .6) * .82)); }};
}
/** A band of repeated writing for marquees. set(offset) scrolls it (px, either sign). y is the baseline. */
export function strip(g, st, str, y, size, {color = C.white, outline = 0, gap = size * .7, ...rest} = {}) {
  const o = {role: 'wide', ...rest}, f = face(o), unit = String(str), w = measure(unit, size, o) + gap, n = Math.ceil(st.W / w) + 3, group = g.append('g');
  for (let i = -1; i < n; i++) group.append('text').attr('x', i * w).attr('y', y).attr('fill', outline ? 'none' : color).attr('stroke', outline ? color : null).attr('stroke-width', outline ? Math.max(3, outline) : null).style('font', css(size, f)).style('letter-spacing', `${f.spacing}em`).text(unit);
  return {g: group, width: w, set(offset) { group.attr('transform', `translate(${-(((offset % w) + w) % w)} 0)`); }};
}
/**
 * Shared diagram board (1000x1000): small print top-left, a written title, one chalk line under it.
 * `field` picks the board ('bone', the freshly wiped one, by default); `clear: true` draws chalk straight on footage.
 * Content area is roughly y 250..900, x 90..910. Call st.header(t) from seek.
 */
export function card(el, props = {}) {
  const st = stage(el, {mode: 'card', clear: props.clear, accent: props.accent, field: props.field ?? 'bone'}), {root, ink} = st;
  if (props.clear) st.under.append('rect').attr('x', 20).attr('y', 20).attr('width', 960).attr('height', 960).attr('rx', 10).attr('fill', '#0B1611').attr('opacity', .5);
  const g = props.clear ? root.append('g').attr('filter', st.soft) : root; st.body = g;
  const title = up(flat(props.title)), size = fit(title, 820, 40, {role: 'wide'});
  st.kicker = label(g, 90, 108, props.unit ?? '', {size: 19, color: ink.dim});
  st.title = txt(g, 90, 108 + 34 + capH(size), title, {size, role: 'wide', color: ink.head});
  st.rule = rule(g, 90, 214, 820, ink.line, 1.5); st.mark = dot(g, 903, 101, 7, ink.accent);
  st.header = t => { st.kicker.attr('opacity', fade(t, 0, .5)); st.title.attr('opacity', fade(t, .1, .5)); st.rule.set(glide(span(t, .15, .9))); st.rule.node.attr('opacity', .6); st.mark.attr('opacity', fade(t, .5, .4)); };
  return st;
}

// ---------------------------------------------------------------- the word
/**
 * One word in one of the theme's two voices, ready to be written: face 'wide' (fat capitals) or 'tall' (quick handwriting).
 * (x, y) is the baseline anchor. Returns {units, time, set(t, start, x)}; `time` is how long the writing takes.
 */
export function word(g, str, x, y, size, {face = 'wide', anchor = 'middle', color = C.white, step, len, role} = {}) {
  const tall = face === 'tall', s = up(flat(str)), units = glyphs(g, s, x, y, size, {anchor, color, role: role ?? (tall ? 'tall' : 'wide')});
  const o = {mode: 'type', step: step ?? .045, len: len ?? .22};
  return {units, time: revealTime(s, o), set(t, start = 0, x = 0) { return reveal(units, t, {...o, start, x}); }};
}
/** The largest size for word(): fits `width`, at most `max`. */
export const wordFit = (lines, width, max, face = 'wide') => fit([].concat(lines).map(l => up(flat(l))), width, max, {role: face === 'tall' ? 'tall' : 'wide'});
/** Scale a group about a point (for the hold drift). */
export const about = (g, x, y, s) => g.attr('transform', `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`);
/** A block of words written one after another (sentences). Returns {units, set(t, start, x), time}. */
export function phrase(g, lines, x, top, size, pitch, {role = 'bold', color = C.white, step = .06, len = .3, anchor = 'middle'} = {}) {
  const o = {role}, cap = capH(size, o), units = lines.flatMap((line, i) => glyphs(g, line, x, top + cap + i * pitch, size, {by: 'word', anchor, color, role}).map(u => ({...u, line: i})));
  units.forEach((u, i) => u.k = i);
  return {units, cap, time: (units.length - 1) * step + len, set(t, start = 0, x = 0) { units.forEach(u => { const q = span(t, start + u.k * step, len); pose(u, {y: (1 - glide(q)) * cap * .15, o: easeInOut(q) * (1 - x), blur: (1 - glide(q)) * size * .05}); }); }};
}

// ================================================================ the theme's own chalk helpers (plain DOM)
/** A chalk colour by name ('white' | 'yellow' | 'sky' | 'pink'), or any CSS colour. */
export const chalk = c => ({white: C.chalk, yellow: C.yellow, sky: C.sky, blue: C.sky, pink: C.pink})[c] ?? c ?? C.chalk;
const NS = 'http://www.w3.org/2000/svg';
export function node(parent, tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n); return n;
}
/**
 * A 1080x1920 SVG stage of plain DOM nodes. `board: true` paints the slate (for a full-screen cutaway); false leaves it
 * see-through. Returns {svg, defs, root, id, rough, shadow}: `rough` is a filter url that gives strokes and letters a
 * chalk edge, `shadow` one for paper lifted off the board.
 */
export function chalkStage(el, {board = true, seed = 1} = {}) {
  const id = `cb${++stages}`, svg = node(el, 'svg', {viewBox: '0 0 1080 1920', preserveAspectRatio: 'xMidYMid slice'}), defs = node(svg, 'defs');
  Object.assign(svg.style, {width: '100%', height: '100%', display: 'block'}); el.style.background = 'transparent';
  const f = node(defs, 'filter', {id: `${id}-rough`, x: '-5%', y: '-20%', width: '110%', height: '140%'});
  node(f, 'feTurbulence', {type: 'fractalNoise', baseFrequency: '.9', numOctaves: 2, seed: 7 + seed, result: 'n'});
  node(f, 'feDisplacementMap', {in: 'SourceGraphic', in2: 'n', scale: 3.2, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd'});
  node(f, 'feColorMatrix', {in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.75', result: 'holes'});
  node(f, 'feComposite', {in: 'd', in2: 'holes', operator: 'in'});
  const sh = node(defs, 'filter', {id: `${id}-shadow`, x: '-20%', y: '-20%', width: '140%', height: '150%'});
  node(sh, 'feDropShadow', {dx: 0, dy: 14, stdDeviation: 16, 'flood-color': '#06100B', 'flood-opacity': .55});
  const root = node(svg, 'g');
  const st = {svg, defs, root, id, n: 0, rough: `url(#${id}-rough)`, shadow: `url(#${id}-shadow)`};
  if (board) slate(root, st, 0, 0, 1080, 1920, {seed});
  return st;
}

/** The slate surface in a box: flat green, eraser smudges, a little dust. `frame` adds a wooden edge (for a small slate). */
export function slate(g, st, x, y, w, h, {seed = 1, frame = 0, r = 0} = {}) {
  const c = node(g, 'g');
  if (frame) node(c, 'rect', {x: x - frame, y: y - frame, width: w + frame * 2, height: h + frame * 2, rx: r + frame * .6, fill: '#8A6642', stroke: '#5E4329', 'stroke-width': 3, filter: st.shadow});
  node(c, 'rect', {x, y, width: w, height: h, rx: r, fill: C.slate});
  const clip = uid(st); node(node(st.defs, 'clipPath', {id: clip}), 'rect', {x, y, width: w, height: h, rx: r});
  const in_ = node(c, 'g', {'clip-path': `url(#${clip})`});
  const blur = uid(st); node(node(st.defs, 'filter', {id: blur, x: '-50%', y: '-50%', width: '200%', height: '200%'}), 'feGaussianBlur', {stdDeviation: Math.max(18, Math.min(w, h) * .05)});
  const count = Math.max(4, Math.round(w * h / 160000));
  for (let i = 0; i < count; i++) {            // eraser smudges: wide soft strokes, lighter and darker
    const cx = x + hash(i, seed) * w, cy = y + hash(i, seed + 3) * h, rx = (.18 + hash(i, seed + 5) * .3) * w, ry = (.03 + hash(i, seed + 7) * .05) * h + 20, light = hash(i, seed + 9) > .4;
    node(in_, 'ellipse', {cx, cy, rx, ry, fill: light ? C.slateLight : C.slateDeep, opacity: light ? .5 : .55, filter: `url(#${blur})`, transform: `rotate(${(hash(i, seed + 11) - .5) * 30} ${cx} ${cy})`});
  }
  const dust = uid(st), d = node(st.defs, 'filter', {id: dust, x: 0, y: 0, width: '100%', height: '100%'});
  node(d, 'feTurbulence', {type: 'fractalNoise', baseFrequency: '.75', numOctaves: 2, seed: 3 + seed});
  node(d, 'feColorMatrix', {type: 'matrix', values: '0 0 0 0 .96  0 0 0 0 .95  0 0 0 0 .9  0 0 0 1.4 -.78'});
  node(in_, 'rect', {x, y, width: w, height: h, filter: `url(#${dust})`, opacity: .5});
  return c;
}

/** Chalk writing. Returns the <text> node. size in px; weight 700 unless given. */
export function write(g, st, x, y, str, {size = 90, color = 'white', anchor = 'start', font = F.hand, weight = 700, rotate = 0, spacing} = {}) {
  return node(g, 'text', {x, y, 'text-anchor': anchor, fill: chalk(color), filter: st.rough, 'font-family': `"${font}"`, 'font-size': size, 'font-weight': font === F.loud ? 400 : weight,
    'letter-spacing': spacing, 'dominant-baseline': 'central', transform: rotate ? `rotate(${rotate} ${x} ${y})` : null}, String(str ?? ''));
}
/** Width of a string in chalk writing (write()). */
export function chalkMeasure(str, size, {font = F.hand, weight = 700} = {}) { ctx.font = `${font === F.loud ? 400 : weight} ${size}px "${font}"`; return ctx.measureText(String(str ?? '')).width; }

/** A reveal for writing: a clip that opens left to right over [x0, x1]. Returns {url, set(q)} with q 0..1. */
export function wipe(st, x0, x1, y0, y1) {
  const id = uid(st), rect = node(node(st.defs, 'clipPath', {id}), 'rect', {x: x0 - 12, y: y0, width: 0, height: y1 - y0});
  return {url: `url(#${id})`, set(q) { rect.setAttribute('width', Math.max(0, (x1 - x0 + 24) * clamp(q))); }};
}

/** A chalk stroke along `d` that draws itself: returns {path, set(q)}. */
export function chalkStroke(g, st, d, {color = 'white', width = 8, opacity = 1} = {}) {
  const path = node(g, 'path', {d, fill: 'none', stroke: chalk(color), 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: st.rough, opacity});
  const len = path.getTotalLength ? path.getTotalLength() : 1000;
  path.setAttribute('stroke-dasharray', `${len} ${len}`);
  return {path, len, set(q) { path.setAttribute('stroke-dashoffset', len * (1 - clamp(q))); path.style.display = q > 0 ? '' : 'none'; }};
}
/** Path of a hand-drawn loop round a box (one and a bit turns, ends not meeting). */
export function loop(cx, cy, rx, ry, seed = 1) {
  const pts = [], n = 40, a0 = -2.3 + hash(1, seed) * .4;
  for (let i = 0; i <= n; i++) { const a = a0 + i / n * 1.12 * Math.PI * 2, k = 1 + (hash(i, seed) - .5) * .05 + i / n * .06; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return smooth(pts);
}
/** Path of a slightly wavy hand-drawn line from (x0, y) to (x1, y). */
export function wavy(x0, y0, x1, y1, seed = 1, amp = 5) {
  const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 60)), pts = [];
  for (let i = 0; i <= n; i++) pts.push([mix(x0, x1, i / n), mix(y0, y1, i / n) + (hash(i, seed) - .5) * 2 * amp]);
  return smooth(pts);
}
/** Path of a tick with its corner at (x, y), about `s` px wide. */
export const tick = (x, y, s) => `M${x - s * .5} ${y - s * .05}L${x - s * .15} ${y + s * .35}L${x + s * .55} ${y - s * .5}`;
/** Catmull-Rom through points, as an SVG path. */
export function smooth(pts) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** One chalk mushroom, standing on (x, y), cap about 2·s wide. Path data for chalkStroke(). */
export function mushroomPath(x, y, s, lean = 0) {
  const X = (u, v) => `${(x + (u + lean * -v) * s).toFixed(1)} ${(y - v * s).toFixed(1)}`;
  return `M${X(-1, 1.05)}C${X(-1, 2.3)} ${X(1, 2.3)} ${X(1, 1.05)}Q${X(0, .82)} ${X(-1, 1.05)}`
    + `M${X(-.3, .95)}C${X(-.2, .5)} ${X(-.36, .2)} ${X(-.42, 0)}L${X(.42, 0)}C${X(.36, .2)} ${X(.2, .5)} ${X(.3, .95)}`
    + `M${X(-.45, 1.5)}a${(s * .14).toFixed(1)} ${(s * .12).toFixed(1)} 0 1 0 .1 0M${X(.3, 1.7)}a${(s * .11).toFixed(1)} ${(s * .1).toFixed(1)} 0 1 0 .1 0M${X(.5, 1.3)}a${(s * .08).toFixed(1)} ${(s * .07).toFixed(1)} 0 1 0 .1 0`;
}
/** Faint chalk mushrooms doodled in the corners of a full board. Static. */
export function mushrooms(g, st, seed = 1, opacity = .3) {
  const spots = [[92, 1846, 44, .08], [176, 1856, 26, -.1], [984, 1846, 40, -.08], [906, 1858, 24, .1], [986, 178, 34, .06], [96, 172, 30, -.06]];
  const layer = node(g, 'g', {opacity});
  for (const [i, [x, y, s, lean]] of spots.entries()) chalkStroke(layer, st, mushroomPath(x + (hash(i, seed) - .5) * 14, y, s * (.92 + hash(i, seed + 3) * .16), lean), {color: i % 3 === 2 ? 'yellow' : 'white', width: 5}).set(1);
  return layer;
}

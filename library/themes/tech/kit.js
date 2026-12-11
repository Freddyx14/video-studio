// Tech theme drawing kit. Every piece in this theme draws with this file; if two pieces disagree
// about what the theme looks like, the fix belongs here. Colours, fonts, radii, glow and easing come from
// theme.json (the only place a hex lives: `colors`, `fonts`, `radius`, `glow`, `ease`).
//
// THE STYLE (original work in the genre of polished dark-glass product UI)
//   Frame    Deep blue-black ground with a faint lit vignette. Cards are FROSTED GLASS: large rounded corners, a soft
//            vertical sheen, a hairline edge that is brighter on top, a deep soft shadow. Pictures are rounded panels.
//   Colour   ONE brand colour (the accent) and its tints; never mix hues in one image. Glows and edges are feathered. Accents appear as gradient bars,
//            glowing rounded cells and thin glowing rules, never as flat fills. Type is white / dim grey.
//   Type     Heavy geometric sans (Montserrat) for the big word and big TABULAR NUMERALS with a small dim unit;
//            Inter Tight tracked capitals for labels; Space Mono for figures and timecodes.
//   Glow     Anything that "switches on" fades in with a soft bloom (global filters glow / glowSoft / lift).
//   Motion   EASED, never linear and never a hard snap: arrivals glide out (snap = out-quint), pops and cards use a
//            spring (back-out with a small overshoot that settles), letters rise from a short offset while they fade,
//            everything staggers. Exits ease in (drop / fade), they do not cut.
//
// EXPORTS (every animated value is set from t inside seek(t): no timers, Math.random or Date.now)
//   C, F, FRAME, SAFE, STEP, RADIUS, GLOW   colours (roles in theme.json), fonts, the 1080x1920 frame, the app safe zone,
//                          the 0.2 s beat step, corner radii {card, chip, cell, bar, panel}, glow {blur, strength, soft}.
//   SERIES, serie(i)       accent colours for data series in order (hex strings).
//   clamp, span, mix       from the shared kit. span(t, start, length) -> 0..1.
//   snap, glide, spring, settle, punch, io, easeIn, lin
//                          out-quint (the arrival), out-quart, back-out spring (= punch), damped spring that settles 0->1
//                          with a tiny overshoot, cubic in-out, cubic in, clamp.
//   stagger(t, at, i, step, len, ease)   0..1 progress of item i in a staggered build.
//   beat, onBeat, hash, order, tone, TONES, toneOf, up, oneLine, pad, comma, typed, count   as before.
//   fieldOf(name)          title-card ground {bg, fg}: charcoal (default), black, graphite, bone (dark ink type).
//   fx(name)               'url(#...)' of a global filter: glow, glowSoft, lift, drop, blur.
//   stage(el, {mode, field, clear, grain})   mode 'overlay' = transparent 1080x1920 for footage; 'tall' = title card 1080 wide;
//                          'card' = 1000x1000. Returns st = {svg, defs, W, H, k, sq, root, back, front, url(name), uid(prefix), fg, tick(t)}.
//   grad(st, name, stops, {x1, y1, x2, y2})  a linear gradient def -> 'url(#...)'. accentGrad(st, i) = a series colour gradient.
//   glass(st, parent, {x, y, w, h, r, tint, edge, shadow, alpha})   a frosted rounded card -> {g, body, set({x, y, w, h, opacity, scale, r})}.
//   chip(st, parent, str, {x, y, size, tone, dot, align, glow})     a rounded glass pill with tracked text and a glowing dot -> {g, w, h, set(q)}.
//   bar(st, parent, {x, y, w, h, stops, segments, color, glow})     a rounded gradient bar -> {set(q, head)}.
//   cells(st, parent, {x, y, cols, rows, size, gap, color, lit})    a grid of rounded cells -> {set(q, ripple)} lights them in a ripple.
//   panel, strips, mosaic, slot, punchCard   rounded picture panels (radius, hairline edge, soft shadow).
//   measure, capH, fit, wrap, word, words, label, mono, rule   text. word(): letters rise, fade and settle (spring) and leave by sinking;
//                          rule(): round-capped glowing line that draws.
//   presence, leave, faceAt, frameTag, veil, corners   footage and card helpers.
import {clamp, span, mix} from '/library/_shared/kit.js';
import TOKENS from './theme.json' with {type: 'json'};
export {clamp, span, mix};

// ---------------------------------------------------------------- theme
export const C = {...TOKENS.colors, ghost: 'rgba(245,246,250,.26)'};
export const F = {...TOKENS.fonts};
export const RADIUS = {...TOKENS.radius};
export const GLOW = {...TOKENS.glow};
export const SERIES = TOKENS.series.map(r => C[r] ?? r);
export const serie = i => SERIES[((i % SERIES.length) + SERIES.length) % SERIES.length];
export const FRAME = {width: 1080, height: 1920};
export const SAFE = {left: 70, top: 250, right: 1010, bottom: 1440};
export const STEP = .2;

const toneAlias = {cyan: 'accent', blue: 'accent', magenta: 'rose', pink: 'rose', purple: 'violet', green: 'mint', lime: 'mint', teal: 'mint', cream: 'bone', paper: 'bone', yellow: 'amber', gold: 'amber', orange: 'signal', red: 'signal', coral: 'signal', hot: 'signal', grey: 'dim', gray: 'dim', black: 'ink', dark: 'coal'};
/** A colour of this theme for a colour name from any theme; CSS colours pass through. */
export const tone = c => C[c] ?? C[toneAlias[c]] ?? (/^(#|rgb|hsl)/.test(c ?? '') ? c : C.white);
export const up = s => String(s ?? '').toUpperCase();
export const oneLine = s => String(s ?? '').replace(/\s*\n\s*/g, ' ');
export const pad = (n, width = 2) => String(Math.floor(n)).padStart(width, '0');
export const comma = n => Math.round(n).toLocaleString('en-US');
export const typed = (value, q) => String(value ?? '').slice(0, Math.round(String(value ?? '').length * clamp(q)));
export function count(value, q, decimals = null) {
  const s = String(value ?? ''), m = s.match(/-?[\d,]*\.?\d+/); if (!m) return s;
  const n = parseFloat(m[0].replace(/,/g, '')), d = decimals ?? (m[0].split('.')[1]?.length ?? 0), v = n * clamp(q);
  const txt = m[0].includes(',') ? v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}) : v.toFixed(d);
  return s.slice(0, m.index) + txt + s.slice(m.index + m[0].length);
}

/** Panel fills when there is no picture: dark frosted glass with only a faint tint of the named colour (no saturated boxes). */
const glassTone = (hex, at = [.4, .25]) => ({stops: [mixHex(hex, '#2a2c37', .86), mixHex(hex, '#1d1f27', .9), '#15161c', '#0e0f13'], at});
export const TONES = {   // one brand colour only: every name is the accent (or a neutral), varied just by where the light falls
  ember: glassTone(C.accent), teal: glassTone(C.accent, [.7, .25]), bone: glassTone('#d4d2d0'), rose: glassTone(C.accent, [.6, .3]),
  steel: glassTone(C.accent, [.3, .25]), ink: glassTone('#3a3d4d', [.5, .3]), olive: glassTone(C.accent, [.65, .35]),
  cobalt: glassTone(C.accent), violet: glassTone(C.accent, [.45, .25]), sand: glassTone(C.accent, [.55, .3]),
};
const toneNames = Object.keys(TONES);
const toneAlias2 = {amber: 'ember', orange: 'ember', red: 'rose', magenta: 'rose', pink: 'rose', cyan: 'teal', mint: 'teal', blue: 'cobalt', accent: 'cobalt', sky: 'steel', cream: 'bone', paper: 'bone', white: 'bone', black: 'ink', dark: 'ink', slate: 'steel', lime: 'olive', green: 'olive', gold: 'sand', yellow: 'sand', purple: 'violet'};
export const toneOf = name => TONES[name] ? name : toneAlias2[name] ?? (typeof name === 'number' ? toneNames[name % toneNames.length] : 'ink');

/** Title-card grounds: bg and the type colour on it. */
export const fields = {
  charcoal: {bg: C.bg, fg: C.white},
  black: {bg: '#0a0b0e', fg: C.white},
  graphite: {bg: C.graphite, fg: C.white},
  bone: {bg: C.bone, fg: '#15161b'},
};
const fieldAlias = {teal: 'charcoal', slate: 'charcoal', dark: 'charcoal', void: 'black', deep: 'black', ink: 'black', noir: 'black', white: 'bone', paper: 'bone', cream: 'bone', mist: 'bone', grey: 'graphite', gray: 'graphite', steel: 'graphite'};
export const fieldOf = name => fields[name] ?? fields[fieldAlias[name]] ?? fields.charcoal;

// ---------------------------------------------------------------- numbers, easing and the beat
export const lin = x => clamp(x);
/** out-quint: the theme's arrival. Fast start, long soft landing. */
export const snap = x => { x = clamp(x); return 1 - Math.pow(1 - x, 5); };
export const glide = x => { x = clamp(x); return 1 - Math.pow(1 - x, 4); };
/** back-out: overshoots a little and settles. */
export const spring = x => { x = clamp(x); const c = TOKENS.ease.spring; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const punch = spring;
/** damped spring 0 -> 1 with a gentle overshoot (about 6%) that rings out. */
export const settle = x => { x = clamp(x); return x >= 1 ? 1 : 1 - Math.exp(-8 * x) * Math.cos(9 * x); };
export const io = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeIn = x => Math.pow(clamp(x), 3);
/** progress 0..1 of item i of a staggered build starting at `at`, each item `len` long, `step` apart. */
export const stagger = (t, at, i, step = .06, len = .5, ease = snap) => ease(span(t, at + i * step, len));
export const beat = (t, step = STEP) => Math.floor(t / step + 1e-6);
export const onBeat = (t, at, step = STEP) => span(t, at * step, step);
export const hash = (n, seed = 0) => { const x = Math.sin(n * 127.1 + seed * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
/** rank[i] = when letter/panel i goes (0 first). 'scatter' is a seeded shuffle that never starts and ends adjacent. */
export function order(n, seed = 1, mode = 'scatter') {
  const idx = [...Array(n).keys()];
  let seq;
  if (mode === 'left') seq = idx;
  else if (mode === 'right') seq = idx.slice().reverse();
  else if (mode === 'centre' || mode === 'center') seq = idx.slice().sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2) || a - b);
  else if (mode === 'edges') seq = idx.slice().sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2) || a - b);
  else seq = idx.slice().sort((a, b) => hash(a + 1, seed) - hash(b + 1, seed));
  const rank = Array(n); seq.forEach((i, r) => { rank[i] = r; }); return rank;
}

// ---------------------------------------------------------------- textures and global filters
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let grainCache = null;
export const grainURL = () => grainCache ??= (() => { const c = document.createElement('canvas'), s = 256; c.width = c.height = s; const x = c.getContext('2d'), r = mulberry(1977), d = x.createImageData(s, s); for (let i = 0; i < s * s; i++) { const v = r() < .5 ? 0 : 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = r() * 28; } x.putImageData(d, 0, 0); return c.toDataURL('image/png'); })();

const SVGNS = 'http://www.w3.org/2000/svg';
/** One hidden svg holding the theme's filters, so any selection (even one with no stage at hand) can glow. */
function ensureFx() {
  if (document.getElementById('md-fx')) return;
  const mk = (p, tag, a = {}) => { const e = document.createElementNS(SVGNS, tag); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('id', 'md-fx'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  const defs = mk(svg, 'defs'), reg = {filterUnits: 'userSpaceOnUse', x: -400, y: -400, width: 1900, height: 2800, 'color-interpolation-filters': 'sRGB'};
  const bloom = (id, b1, b2, k) => {
    const f = mk(defs, 'filter', {id, ...reg});
    mk(f, 'feGaussianBlur', {in: 'SourceGraphic', stdDeviation: b1, result: 'b1'}); mk(f, 'feGaussianBlur', {in: 'SourceGraphic', stdDeviation: b2, result: 'b2'});
    const ct = mk(f, 'feComponentTransfer', {in: 'b2', result: 'b2k'}); mk(ct, 'feFuncA', {type: 'linear', slope: k});
    const m = mk(f, 'feMerge'); mk(m, 'feMergeNode', {in: 'b2k'}); mk(m, 'feMergeNode', {in: 'b1'}); mk(m, 'feMergeNode', {in: 'SourceGraphic'});
  };
  bloom('md-fx-glow', GLOW.blur * .5, GLOW.blur * 1.6, GLOW.strength);
  bloom('md-fx-glowSoft', GLOW.blur, GLOW.soft, GLOW.strength * .8);
  const lift = mk(defs, 'filter', {id: 'md-fx-lift', ...reg});
  mk(lift, 'feDropShadow', {dx: 0, dy: 4, stdDeviation: 14, 'flood-color': '#000', 'flood-opacity': .5});
  const drop = mk(defs, 'filter', {id: 'md-fx-drop', ...reg});
  mk(drop, 'feDropShadow', {dx: 0, dy: 22, stdDeviation: 26, 'flood-color': '#000', 'flood-opacity': .55});
  const blur = mk(defs, 'filter', {id: 'md-fx-blur', ...reg}); mk(blur, 'feGaussianBlur', {stdDeviation: 28});
  const blurBig = mk(defs, 'filter', {id: 'md-fx-blurBig', ...reg}); mk(blurBig, 'feGaussianBlur', {stdDeviation: 120});
  (document.body ?? document.documentElement).appendChild(svg);
}
/** 'url(#...)' for a global filter: glow, glowSoft, lift, drop, blur. */
export const fx = name => { ensureFx(); return `url(#md-fx-${name})`; };

// ---------------------------------------------------------------- stage
let stages = 0;
export function stage(el, {mode = 'tall', field = 'charcoal', clear = false, grain = true} = {}) {
  ensureFx();
  const d3 = window.d3, id = `md${++stages}`, overlay = mode === 'overlay', cw = el.clientWidth || 1080, ch = el.clientHeight || 1920;
  const [W, H] = overlay ? [1080, 1920] : mode === 'card' ? [1000, 1000] : [1080, Math.round(clamp(1080 * ch / cw, 1080, 1920))];
  const f = fieldOf(field), bare = overlay || clear;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet').style('overflow', 'hidden');
  el.style.background = bare ? 'transparent' : f.bg;
  const defs = svg.append('defs'), FXN = ['glow', 'glowSoft', 'lift', 'drop', 'blur', 'blurBig'], url = name => FXN.includes(name) ? fx(name) : `url(#${id}-${name})`;
  let uids = 0; const uid = (p = 'u') => `${id}-${p}${++uids}`;
  defs.append('pattern').attr('id', `${id}-grain`).attr('width', 256).attr('height', 256).attr('patternUnits', 'userSpaceOnUse').append('image').attr('href', grainURL()).attr('width', 256).attr('height', 256);
  // Theme rule: no gradient fills. Tone fills and glass are flat (the id stays so call sites work); depth comes from one feathered corner glow.
  const flat = (gid, c, o = 1) => { const g = defs.append('linearGradient').attr('id', gid); [0, 1].forEach(s => g.append('stop').attr('offset', s).attr('stop-color', c).attr('stop-opacity', o)); };
  for (const [name, T] of Object.entries(TONES)) flat(`${id}-tone-${name}`, T.stops[1]);
  flat(`${id}-glassfill`, '#ffffff', .055);
  const ge = defs.append('linearGradient').attr('id', `${id}-glassedge`).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  [[0, .14], [1, .14]].forEach(([o, a]) => ge.append('stop').attr('offset', o).attr('stop-color', '#fff').attr('stop-opacity', a));
  const back = svg.append('g'), root = svg.append('g'), front = svg.append('g');
  const st = {svg, defs, back, root, front, id, W, H, k: H / 1920, sq: H < 1500, mode, field: f, fg: bare ? C.white : f.fg, url, uid, tick: () => {}};
  if (!bare) {
    const light = f.fg !== C.white;
    back.append('rect').attr('width', W).attr('height', H).attr('fill', f.bg);
    if (!light) {   // one very soft accent light bleeding in from the bottom-right corner (no visible shape: heavily feathered)
      back.append('ellipse').attr('cx', W * 1.05).attr('cy', H * 1.04).attr('rx', W * .85).attr('ry', H * .26).attr('fill', C.accent).attr('opacity', .2).attr('filter', fx('blurBig'));
    }
  }
  if (!bare && grain) {
    const gr = front.append('rect').attr('x', -256).attr('y', -256).attr('width', W + 512).attr('height', H + 512).attr('fill', url('grain')).attr('opacity', .35).style('mix-blend-mode', 'overlay');
    st.tick = t => { const s = Math.floor(t * 12); gr.attr('transform', `translate(${Math.round(hash(s, 1) * 256)} ${Math.round(hash(s, 2) * 256)})`); };
  }
  return st;
}
export const g = parent => (parent.root ?? parent).append('g');

/** A linear gradient def (user: true = x1..y2 are frame pixels, required for a line's stroke). stops: [colour, ...] or [[offset, colour, opacity?]]. Returns 'url(#id)'. */
export function grad(st, name, stops) {
  const s = stops[0]; return tone(Array.isArray(s) ? s[1] : s);   // flat colour (theme rule: no linear gradients); kept so call sites stay valid
}
export function mixHex(a, b, q) {
  const p = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }, A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * q).toString(16).padStart(2, '0')).join('');
}
/** A series colour (flat). */
export const accentGrad = (st, i = 0) => SERIES[((i % SERIES.length) + SERIES.length) % SERIES.length];

// ---------------------------------------------------------------- glass, chips, bars, cells
/** A frosted glass card. set({x, y, w, h, opacity, scale, r}) moves it; scale grows it about its centre. */
export function glass(st, parent, {x = 0, y = 0, w = 400, h = 200, r = RADIUS.card, tint = null, edge = true, shadow = true, alpha = 1} = {}) {
  const gg = (parent.root ?? parent).append('g'), halo = shadow ? gg.append('rect').attr('fill', C.accent).attr('filter', fx('blur')) : null, sh = shadow ? gg.append('rect').attr('fill', '#000').attr('filter', fx('drop')) : null;
  const under = gg.append('rect').attr('fill', C.ink).attr('fill-opacity', .72 * alpha);
  const tintR = tint ? gg.append('rect').attr('fill', tone(tint)).attr('fill-opacity', .12) : null;
  const body = gg.append('rect').attr('fill', st.url('glassfill'));
  const ed = edge ? gg.append('rect').attr('fill', 'none').attr('stroke', st.url('glassedge')).attr('stroke-width', 2) : null;
  const box = {x, y, w, h, r, opacity: 1, scale: 1};
  const self = {g: gg, body, box, set(o = {}) {
    Object.assign(box, o); const s = box.scale, W = box.w * s, H = box.h * s, X = box.x + (box.w - W) / 2, Y = box.y + (box.h - H) / 2, R = Math.max(0, Math.min(box.r, W / 2, H / 2));
    for (const n of [sh, under, tintR, body, ed]) n?.attr('x', X).attr('y', Y).attr('width', Math.max(0, W)).attr('height', Math.max(0, H)).attr('rx', R);
    sh?.attr('opacity', .6);
    halo?.attr('x', X - 8).attr('y', Y - 8).attr('width', Math.max(0, W + 16)).attr('height', Math.max(0, H + 16)).attr('rx', R + 8).attr('opacity', .07);   // feathered brand glow round the card
    gg.attr('opacity', box.opacity);
    return self;
  }};
  return self.set();
}

/** A visual unit: a glass card AND everything drawn in it move as one object. Add content to `.g` in frame pixels; set(q, out)
 *  springs the whole group in (q 0..1, from a small offset `from`) and eases it out (out 0..1): shade, text and marks share one transform and one opacity. */
export function unit(st, parent, {x = 0, y = 0, w = 400, h = 200, r = RADIUS.card, from = [0, 24], tint = null, alpha = 1, shadow = true} = {}) {
  const g = (parent.root ?? parent).append('g'), cx = x + w / 2, cy = y + h / 2;
  const gl = glass(st, g, {x, y, w, h, r, tint, alpha, shadow});
  const self = {g, glass: gl, x, y, w, h, cx, cy, set(q = 1, out = 0) {
    const a = spring(clamp(q)), o = snap(clamp(out)), s = Math.max(.001, a * (1 - o * .35));
    g.attr('opacity', glide(clamp(q) * 3) * (1 - glide(o))).attr('transform', `translate(${(cx + from[0] * (1 - Math.min(1, a))).toFixed(2)} ${(cy + from[1] * (1 - Math.min(1, a))).toFixed(2)}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`);
    return self;
  }};
  return self.set(0);
}

/** An image holder: draws `image` (a url) cropped to a rounded rect inside `parent` (put it inside a unit so it moves with its card), with a
 *  hairline edge and a soft dark wash so type on top stays readable. Without an image it shows sample still number `sample` (the piece awaits sampleShots() in its mount first); with neither it draws nothing and returns null. */
export function photo(st, parent, {x = 0, y = 0, w = 400, h = 300, r = RADIUS.panel, image = null, wash = .28, sample = null} = {}) {
  if (!image && sample === null) return null;
  image = image || PRESENTER[Math.abs(Math.round(sample)) % PRESENTER.length];
  const g = (parent.root ?? parent).append('g'), cid = st.uid('ph');
  st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r);
  g.append('image').attr('href', image).attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('preserveAspectRatio', 'xMidYMid slice').attr('clip-path', `url(#${cid})`);
  g.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', C.ink).attr('opacity', wash);
  g.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', 'none').attr('stroke', '#fff').attr('stroke-opacity', .14).attr('stroke-width', 2);
  return g;
}

/** A rounded glass pill with tracked text and an optional glowing dot. set(q): springs in. */
export function chip(st, parent, str, {x = 0, y = 0, size = 26, tone: tn = 'white', dot = null, align = 'start', glow = true, weight = 700, track = .16, padX = 26, mono: isMono = false} = {}) {
  str = up(str);
  const f = isMono ? {font: F.mono, weight: 700, track: .04} : {font: F.sans, weight, track}, tw = measure(str, size, f), dw = dot ? size * .9 : 0, w = tw + padX * 2 + dw, h = size * 2.05;
  const x0 = align === 'end' ? x - w : align === 'middle' ? x - w / 2 : x;
  const gg = (parent.root ?? parent).append('g'), gl = glass(st, gg, {x: x0, y, w, h, r: h / 2, shadow: false});
  if (dot) gg.append('circle').attr('cx', x0 + padX + size * .3).attr('cy', y + h / 2).attr('r', size * .22).attr('fill', tone(dot)).attr('filter', glow ? fx('glow') : null);
  label(gg, x0 + padX + dw, y + h / 2 + size * .36, str, {size, weight: f.weight, track: f.track, font: f.font, color: tn});
  return {g: gg, w, h, x: x0, y, glass: gl, set(q = 1) { gg.attr('opacity', clamp(q * 2.2)).attr('transform', `translate(0 ${((1 - snap(q)) * 16).toFixed(1)})`); return this; }};
}

/** A rounded gradient bar (a progress / share bar). set(q, head): fill share q (0..1) with a glowing head, head 0..1 brightness. */
export function bar(st, parent, {x = 0, y = 0, w = 600, h = 28, stops = null, segments = null, color = null, glow = true, track = true} = {}) {
  const gg = (parent.root ?? parent).append('g'), r = Math.min(RADIUS.bar, h / 2);
  if (track) gg.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', '#fff').attr('fill-opacity', .07);
  const cid = st.uid('barclip'), shape = st.defs.append('clipPath').attr('id', cid);
  shape.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r);
  const rid = st.uid('barrev'), rev = st.defs.append('clipPath').attr('id', rid).append('rect').attr('x', x).attr('y', y - 30).attr('height', h + 60).attr('width', 0);
  const outer = gg.append('g').attr('clip-path', `url(#${cid})`), fillG = outer.append('g').attr('clip-path', `url(#${rid})`);
  if (segments) {
    const total = segments.reduce((a, s) => a + s.value, 0); let cx = x;
    segments.forEach((s, i) => { const sw = w * s.value / total; fillG.append('rect').attr('x', cx).attr('y', y).attr('width', Math.max(0, sw - 4)).attr('height', h).attr('rx', 3).attr('fill', s.color ?? accentGrad(st, i)); cx += sw; });
  } else fillG.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('fill', stops ? grad(st, 'bs', stops) : color ? tone(color) : accentGrad(st, 0));
  const head = gg.append('circle').attr('cy', y + h / 2).attr('r', h * .6).attr('fill', '#fff').attr('opacity', 0).attr('filter', fx('glow'));
  if (glow) gg.attr('filter', fx('glow'));
  const self = {g: gg, set(q = 1, hd = 1) { q = clamp(q); rev.attr('width', w * q); head.attr('cx', x + Math.max(r, w * q - r * .5)).attr('opacity', q > .005 && q < .995 ? .8 * hd : 0); return self; }};
  return self.set(0);
}

/** A grid of rounded cells that light in a ripple. set(q, ripple): q 0..1 share of the grid lit, `ripple` cells of soft edge. */
export function cells(st, parent, {x = 0, y = 0, cols = 10, rows = 5, size = 52, gap = 12, color = 'mint', lit = null} = {}) {
  const gg = (parent.root ?? parent).append('g'), base = gg.append('g'), glowG = gg.append('g').attr('filter', fx('glow')), col = tone(color), items = [], rx = Math.min(RADIUS.cell, size * .3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = x + i * (size + gap), cy = y + j * (size + gap);
    base.append('rect').attr('x', cx).attr('y', cy).attr('width', size).attr('height', size).attr('rx', rx).attr('fill', '#fff').attr('fill-opacity', .07);
    items.push(glowG.append('rect').attr('x', cx).attr('y', cy).attr('width', size).attr('height', size).attr('rx', rx).attr('fill', col).attr('opacity', 0));
  }
  const n = items.length, litN = lit ?? n, self = {g: gg, n, set(q = 1, ripple = 4) {
    const k = clamp(q) * (litN + ripple);
    items.forEach((it, i) => { const a = clamp((k - i) / ripple); it.attr('opacity', i < litN ? Math.min(1, settle(a)) : 0); });
    return self;
  }};
  return self.set(0);
}

// ---------------------------------------------------------------- picture panels
export function panel(st, parent, {x = 0, y = 0, w = st.W, h = st.H, tone: tn = 'ink', image = null, focus = [.5, .4], grain = true, r = RADIUS.panel, edge = true, shadow = true} = {}) {
  const cid = st.uid('clip'), clip = st.defs.append('clipPath').attr('id', cid), cr = clip.append('rect');
  const outer = (parent.root ?? parent).append('g'), sh = shadow ? outer.append('rect').attr('fill', '#000').attr('filter', fx('drop')) : null;
  const gg = outer.append('g').attr('clip-path', `url(#${cid})`), inner = gg.append('g');
  let pic;
  if (image) pic = inner.append('image').attr('href', image).attr('preserveAspectRatio', `x${focus[0] < .34 ? 'Min' : focus[0] > .66 ? 'Max' : 'Mid'}Y${focus[1] < .34 ? 'Min' : focus[1] > .66 ? 'Max' : 'Mid'} slice`);
  else pic = inner.append('rect').attr('fill', st.url('tone-' + toneOf(tn)));
  const gr = grain && !image ? inner.append('rect').attr('fill', st.url('grain')).attr('opacity', .45).style('mix-blend-mode', 'overlay') : null;
  const ed = edge ? outer.append('rect').attr('fill', 'none').attr('stroke', st.url('glassedge')).attr('stroke-width', 2) : null;
  const home = {x, y, w, h}, box = {x, y, w, h, dx: 0, dy: 0, zoom: 1, opacity: 1, r};
  const self = {g: outer, inner, box, home, set(o = {}) {
    Object.assign(box, o); const {x, y, w, h, dx, dy, zoom} = box, R = Math.max(0, Math.min(box.r, w / 2, h / 2));
    for (const n of [cr, sh, ed]) n?.attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', Math.max(0, h)).attr('rx', R);
    sh?.attr('opacity', .5);
    // The picture covers the panel's home box, moved by dx/dy and scaled by zoom about its centre.
    const pw = home.w * zoom, ph = home.h * zoom, px = home.x + dx - (pw - home.w) / 2, py = home.y + dy - (ph - home.h) / 2;
    for (const n of [pic, gr]) n?.attr('x', px).attr('y', py).attr('width', pw).attr('height', ph);
    outer.attr('opacity', box.opacity);
    return self;
  }};
  return self.set();
}

/** n vertical rounded strips with staggered edges, gliding in from alternate ends with a long soft landing. */
export function strips(st, parent, {n = 3, tones = ['ember', 'ink', 'bone'], images = [], gap = 14, stagger: stg = null, from = 'alternate', top = 0, bottom = null, step = STEP * .4, x = 0, width = null} = {}) {
  const W = width ?? st.W, H = (bottom ?? st.H) - top, sw = (W - gap * (n - 1)) / n, sg = stg ?? H * .055;
  const rects = Array.from({length: n}, (_, i) => { const off = i % 2 ? sg : (i === 0 ? 0 : -sg * .5); return {x: x + i * (sw + gap), y: top + off + (i % 2 ? 0 : sg * .3), w: sw, h: H - sg * 1.2}; });
  const panels = rects.map((r, i) => panel(st, parent, {...r, tone: tones[i % tones.length], image: images[i] ?? null}));
  const dir = i => from === 'up' ? -1 : from === 'down' ? 1 : (i % 2 ? -1 : 1);
  return {panels, rects, seek(t, at = 0, out = null) {
    panels.forEach((p, i) => {
      const r = rects[i], a = snap(span(t, at + i * step, STEP * 3.2)), b = out == null ? 0 : easeIn(span(t, out + i * step * .6, STEP * 2)), d = dir(i);
      const yy = r.y + (1 - a) * d * st.H * 1.05 - b * d * st.H * 1.05;
      p.set({y: yy, dy: yy - r.y - (1 - a) * d * st.H * .2, opacity: a > 0 && b < 1 ? clamp(a * 4) * (1 - b) : 0});
    });
  }};
}

/** A 2x2 grid of rounded pictures; cells swell in with a spring, one by one. */
export function mosaic(st, parent, {tones = ['steel', 'ember', 'rose', 'teal'], images = [], gap = 16, top = 0, bottom = null, step = STEP * .5, x = 0, width = null} = {}) {
  const H = (bottom ?? st.H) - top, cw = ((width ?? st.W) - gap) / 2, chh = (H - gap) / 2;
  const rects = [0, 1, 2, 3].map(i => ({x: x + (i % 2) * (cw + gap), y: top + Math.floor(i / 2) * (chh + gap), w: cw, h: chh}));
  const panels = rects.map((r, i) => panel(st, parent, {...r, tone: tones[i % tones.length], image: images[i] ?? null}));
  const rank = [0, 3, 1, 2];
  return {panels, rects, seek(t, at = 0, out = null) {
    panels.forEach((p, i) => {
      const r = rects[i], a = spring(span(t, at + rank[i] * step, STEP * 3)), b = out == null ? 0 : snap(span(t, out + rank[i] * step * .6, STEP * 1.6)), s = Math.max(0, a) * (1 - b * .15), w = r.w * s, h = r.h * s;
      p.set({x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h, zoom: 1.1 - .1 * Math.min(1, a), opacity: clamp(a * 3) * (1 - b)});
    });
  }};
}

/** A narrow rounded slot that widens to its full width, springing a little past and settling. */
export function slot(st, parent, {tone: tn = 'ember', image = null, x = null, w0 = 90, w1 = null, y = null, h = null} = {}) {
  const W1 = w1 ?? st.W * .62, H = h ?? st.H * .62, cx = x ?? st.W / 2, Y = y ?? (st.H - H) / 2;
  const p = panel(st, parent, {x: cx - W1 / 2, y: Y, w: W1, h: H, tone: tn, image});
  return {panel: p, seek(t, at = 0, len = STEP * 3.4, out = null) {
    const a = span(t, at, STEP * 1.4), b = settle(span(t, at + STEP, len)), c = out == null ? 0 : snap(span(t, out, STEP * 2));
    const w = Math.max(0, (w0 + (W1 - w0) * b) * (1 - c)), hh = H * glide(a);
    p.set({x: cx - w / 2, w, y: Y + (H - hh) / 2, h: hh, zoom: 1.25 - .25 * Math.min(1, b), opacity: a > 0 && w > .5 ? 1 : 0});
  }};
}

/** A centred rounded card swelling from `from` (share of full frame) to full frame with a spring. */
export function punchCard(st, parent, {tone: tn = 'teal', image = null, from = .6, ramp = STEP * 3} = {}) {
  const p = panel(st, parent, {tone: tn, image});
  return {panel: p, seek(t, at = 0, punchAt = null) {
    const shown = t >= at, pa = punchAt ?? at + STEP * 3, a = spring(span(t, pa, ramp)), s = from + (1 - from) * a, a0 = glide(span(t, at, STEP * 2.5));
    const w = st.W * s, h = st.H * s;
    p.set({x: (st.W - w) / 2, y: (st.H - h) / 2, w, h, zoom: s * (1 + (1 - s) * .35), r: RADIUS.panel * (1 - Math.min(1, a) * .6), opacity: shown ? a0 : 0});
  }};
}

// ---------------------------------------------------------------- text
const ctx = document.createElement('canvas').getContext('2d'), caps = {};
const fontCss = (size, {font = F.head, weight = 800} = {}) => `${weight} ${size}px ${font}`;
const bareW = (str, o) => { ctx.font = fontCss(100, o); return ctx.measureText(str).width; };
export function measure(str, size, o = {}) { str = String(str ?? ''); return (bareW(str, o) + (o.track ?? .06) * 100 * Math.max(0, [...str].length - 1)) * size / 100; }
export function capH(size, o = {}) { const key = fontCss(100, o); if (!caps[key]) { ctx.font = key; caps[key] = ctx.measureText('H').actualBoundingBoxAscent || 70; } return caps[key] * size / 100; }
export const fit = (lines, width, max, o = {}) => Math.min(max, ...[].concat(lines).map(l => 100 * width / Math.max(1, measure(l, 100, o))));
export function wrap(str, size, width, o = {}) {
  const lines = []; let line = '';
  for (const w of String(str ?? '').split(/\s+/).filter(Boolean)) { const next = line ? line + ' ' + w : w; if (line && measure(next, size, o) > width) { lines.push(line); line = w; } else line = next; }
  if (line) lines.push(line); return lines;
}

/**
 * THE BIG WORD: letters that rise and fade in one at a time, in a scattered order, with a soft bloom, and leave by
 * sinking and fading. Each letter eases (spring settle) from a short offset, passing through a translucent ghost.
 * glow: true adds the soft bloom (on footage `lift: st` adds a soft shadow instead).
 */
export function word(parent, str, x, y, size, {font = F.head, weight = 800, track = .06, anchor = 'middle', color = C.white, seed = 3, order: mode = 'scatter', outOrder = null, ghost = .3, stroke = false, lift = false, glow = true} = {}) {
  str = String(str ?? ''); const chars = [...str], o = {font, weight, track: 0};
  const pre = chars.map((_, i) => bareW(chars.slice(0, i).join(''), o) * size / 100 + track * size * i);
  const w = measure(str, size, {font, weight, track}), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const root = (parent.root ?? parent).append('g');
  if (lift) root.attr('filter', fx('lift')); else if (glow) root.attr('filter', fx('glow'));
  const nodes = chars.map((ch, i) => root.append('text').attr('x', x0 + pre[i]).attr('y', y).style('font', fontCss(size, {font, weight})).attr('fill', color).attr('opacity', 0).text(ch === ' ' ? ' ' : ch));
  const n = chars.length, rIn = order(n, seed, mode), rOut = order(n, seed + 17, outOrder ?? mode);
  /** a 0..1 build progress, b 0..1 leave progress. */
  const paint = (i, a, b = 0) => {
    const nd = nodes[i];
    if (a <= 0 || b >= 1) return nd.attr('opacity', 0);
    const rise = (1 - settle(a)) * size * .26, sink = easeIn(b) * size * .2, op = glide(a * 1.6) * (1 - glide(b));
    nd.attr('opacity', op).attr('fill-opacity', ghost + (1 - ghost) * glide(a * 1.25)).attr('transform', `translate(0 ${(rise + sink).toFixed(2)})`);
  };
  /** state 0 hidden, 1 ghost, 2 solid (for pieces that drive letters by hand). */
  const set = (i, s, drop = 0) => paint(i, s <= 0 ? 0 : s >= 2 ? 1 : .35, drop);
  const self = {nodes, root, w, cap: capH(size, {font, weight}), x0, str, set,
    /** at: first letter appears; step: s between letters; hold: ghost time (a letter takes 2.6x hold to settle); out: when the exit starts. */
    seek(t, {at = 0, step = .055, hold = .09, out = null, outStep = null} = {}) {
      const os = outStep ?? step, len = hold * 2.6;
      for (let i = 0; i < n; i++) {
        const tin = at + rIn[i] * step, tout = out == null ? Infinity : out + rOut[i] * os;
        paint(i, span(t, tin, len), t >= tout ? span(t, tout, len * .8) : 0);
      }
      return self;
    },
    /** Seconds until every letter is settled. */
    inLen: (step = .055, hold = .09) => (n - 1) * step + hold * 2.6,
  };
  return self.seek(-1);
}

export function words(parent, lines, x, cy, size, o = {}, leading = 1.12) {
  const cap = capH(size, o), pitch = cap * (1 + (leading - 1) * 3.2) , top = cy - ((lines.length - 1) * pitch + cap) / 2;
  const rows = lines.map((l, i) => word(parent, l, x, top + cap + i * pitch, size, {...o, seed: (o.seed ?? 3) + i * 5}));
  return {rows, top, bottom: top + (lines.length - 1) * pitch + cap, pitch, cap,
    seek: (t, opts = {}, gap = .18) => rows.forEach((r, i) => r.seek(t, {...opts, at: (opts.at ?? 0) + i * gap, out: opts.out == null ? null : opts.out + i * gap * .5}))};
}

export function label(parent, x, y, str, {size = 26, anchor = 'start', weight = 600, track = .24, color = C.white, opacity = 1, font = F.sans, leading = 1.45, lift = false, glow = false} = {}) {
  const node = (parent.root ?? parent).append('text').attr('x', x).attr('y', y).attr('fill', tone(color)).attr('text-anchor', anchor).attr('opacity', opacity)
    .style('font', fontCss(size, {font, weight})).style('letter-spacing', `${track}em`);
  if (lift) node.attr('filter', fx('lift')); else if (glow) node.attr('filter', fx('glow'));
  // text-anchor 'end'/'middle' with letter-spacing leaves a trailing gap; nudge by half/one track.
  const nudge = anchor === 'end' ? track * size : anchor === 'middle' ? track * size / 2 : 0;
  String(str ?? '').split('\n').forEach((line, i) => node.append('tspan').attr('x', x + nudge).attr('dy', i ? `${leading}em` : 0).text(line));
  return node;
}
export const mono = (parent, x, y, str, o = {}) => label(parent, x, y, str, {font: F.mono, weight: 700, track: .04, size: 26, ...o});

/** A round-capped line that draws, with a soft glow. color may be a gradient url. */
export function rule(parent, x0, y0, x1, y1, {width = 3, color = C.white, glow = true} = {}) {
  const ln = (parent.root ?? parent).append('line').attr('stroke', /^url/.test(color) ? color : tone(color)).attr('stroke-width', width).attr('stroke-linecap', 'round');
  if (glow) ln.attr('filter', fx('glow'));
  const self = {node: ln, range(a, b) { a = clamp(a); b = clamp(b); ln.attr('x1', mix(x0, x1, a)).attr('y1', mix(y0, y1, a)).attr('x2', mix(x0, x1, b)).attr('y2', mix(y0, y1, b)).attr('opacity', b - a > .001 ? 1 : 0); return self; }, draw(q) { return self.range(0, q); }};
  return self.draw(0);
}

// ---------------------------------------------------------------- footage helpers
export const presence = (t, life, fade = .12) => clamp(t / fade) * (life ? 1 - span(t, life - fade, fade) : 1);
export const leave = (t, life, len = .4) => life ? span(t, life - len, len) : 0;
export function faceAt(props, t) {
  if (props.locate) return props.locate(t + (props.origin ?? 0));
  const track = props.track; if (!track?.length) return props.box ?? {x: .3, y: .3, w: .4, h: .22};
  let i = track.findIndex(s => s[0] > t); if (i < 0) i = track.length - 1;
  const a = track[Math.max(0, i - 1)], b = track[i], q = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0])) : 0;
  return {x: mix(a[1], b[1], q), y: mix(a[2], b[2], q), w: mix(a[3], b[3], q), h: mix(a[4], b[4], q)};
}
/** The small centred format tag at the foot of a title card. */
export function frameTag(parent, st, {text = '9:16', y = null} = {}) {
  return label(parent, st.W / 2, y ?? st.H - Math.max(46, st.H * .035), up(text), {size: 20 + 4 * st.k, anchor: 'middle', track: .3, color: st.fg, opacity: .75});
}
/** A dark veil over pictures so white type reads (a 0..1). */
export const veil = (st, parent, a = .3, color = C.ink) => (parent.root ?? parent).append('rect').attr('width', st.W).attr('height', st.H).attr('fill', color).attr('opacity', a);
/** Small labels in the corners of a title card ([tl, tr, bl, br]); returns seek(t, at, out): each fades in with a short rise. */
export function corners(st, parent, labels = [], {size = null, inset = 64, color = null} = {}) {
  const {W, H} = st, s = size ?? 19 + 5 * st.k, top = inset + s;
  const nodes = (labels || []).slice(0, 4).map((l, i) => l ? label(parent, i % 2 ? W - inset : inset, i > 1 ? H - inset - (String(l).split('\n').length - 1) * s * 1.45 : top, up(l), {size: s, anchor: i % 2 ? 'end' : 'start', track: .26, color: color ?? st.fg, opacity: 0}) : null);
  return (t, at = .3, out = null) => nodes.forEach((n, i) => {
    if (!n) return; const a = glide(span(t, at + i * STEP * .5, .5)), b = out == null ? 0 : glide(span(t, out + i * STEP * .25, .4));
    n.attr('opacity', .8 * a * (1 - b)).attr('transform', `translate(0 ${((1 - a) * 12 + b * 8).toFixed(1)})`);
  });
}

// ---------------------------------------------------------------- title cards: layout board and presenter
/** The sample presenter: six stills of the clip the dashboard already plays (library/_shared/sample/clip.mp4). */
export const PRESENTER = [
  '/library/_shared/sample/presenter-1.jpg',
  '/library/_shared/sample/presenter-2.jpg',
  '/library/_shared/sample/presenter-3.jpg',
  '/library/_shared/sample/presenter-4.jpg',
  '/library/_shared/sample/presenter-5.jpg',
  '/library/_shared/sample/presenter-6.jpg'];
/** The sample stills, decoded once, on first use. A piece that shows one through photo() or a 3D picture() awaits
 *  sampleShots() in its mount, so its picture is never blank on the first frame; a piece without a picture never waits. */
export let SHOTS = [];
let shotsReady = null;
export const sampleShots = () => shotsReady ??= Promise.all(PRESENTER.map(async src => { const i = new Image(); i.src = src; await i.decode().catch(() => {}); return i; })).then(list => { SHOTS = list; });

/** A group laid out in 1080x1920 frame pixels (inside SAFE, centred on y 845); on a shorter stage it scales to fit. */
export function board(st) {
  const gg = st.root.append('g');
  if (st.H < 1900) { const s = Math.min(1, st.H / 1340); gg.attr('transform', `translate(${(st.W / 2) * (1 - s)} ${st.H / 2 - 845 * s}) scale(${s})`); }
  return gg;
}

/** A rounded picture of a person: `image` when given, else the sample presenter (`sample`: which still) with the face placed
 *  `focus` of the way down the still and enlarged `close` times. Put it inside a unit so it moves with its card.
 *  zoom(z): slow push on the face. Await it: the picture is cut to the frame and loaded before the first frame. */
export async function portrait(st, parent, {x, y, w, h, r = RADIUS.panel, image = null, sample = 0, focus = .5, close = 1, shade = 0}) {
  const still = new Image(); still.src = image || PRESENTER[sample % PRESENTER.length]; await still.decode().catch(() => {});
  const c = document.createElement('canvas'), cw = c.width = Math.round(w), ch = c.height = Math.round(h), nw = still.naturalWidth || cw, nh = still.naturalHeight || ch;
  const s = Math.max(cw / nw, ch / nh) * close, dw = nw * s, dh = nh * s, fy = image ? .5 : focus;
  const dy = Math.min(0, Math.max(ch - dh, ch * .5 - fy * dh));
  if (still.naturalWidth) c.getContext('2d').drawImage(still, (cw - dw) / 2, dy, dw, dh);
  const gg = (parent.root ?? parent).append('g'), cid = st.uid('pt');
  st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r);
  const clip = gg.append('g').attr('clip-path', `url(#${cid})`), pic = clip.append('image').attr('x', x).attr('y', y).attr('width', w).attr('height', h);
  const url = c.toDataURL('image/jpeg', .92), ready = new Image(); ready.src = url; await ready.decode().catch(() => {});
  pic.attr('href', url);
  if (shade) clip.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('fill', C.ink).attr('opacity', shade);
  gg.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', 'none').attr('stroke', C.white).attr('stroke-opacity', .16).attr('stroke-width', 2);
  const cx = x + w / 2, cy = y + h / 2;
  return {g: gg, zoom(z) { pic.attr('transform', `translate(${cx} ${cy}) scale(${z.toFixed(4)}) translate(${-cx} ${-cy})`); }};
}

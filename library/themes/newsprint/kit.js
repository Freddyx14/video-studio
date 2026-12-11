// Newsprint theme drawing kit ("signal press"). Every piece in this theme draws with this file.
//
// THE STYLE  Warm paper with grain, near-black ink, ONE signal red. Heavy grotesque headlines (HEAD) whose single *key* word
//            is a red italic serif. Mono "// section" header strip with a blinking red dot and a live metric. White objects with
//            big round corners and soft shadows, taped halftone prints, red marker strokes and circles (rule, scribble), red
//            rubber stamps (rubber). Everything arrives with an elastic overshoot (POP) and leaves by whipping off left.
//   Avoid    Magazine furniture (mastheads, drop caps, folios, hairline grids, Didone numerals), masked rises, plain fades.
//   Extra exports: HEAD, halftone, tape, scribble, rubber, POP, RISE, SPEEDUP.
//
// EXPORTS (every animated value is set from t inside seek(t): no timers, Math.random or Date.now)
//   C, F, FRAME, SAFE, M            colours, fonts {head, italic, serif (Didone), sans, mono}, frame, app safe zone, margin (72).
//   clamp, span, mix                from the shared kit. span(t, start, length) -> 0..1.
//   glide(x), smooth(x), easeIn(x), ease(x)   quart-out (the theme's arrival), cubic in-out, cubic in, cubic out.
//   hash(n, seed)                   seeded 0..1.
//   tone(name), fieldOf(name)       a colour / a ground {bg, fg, accent, sub, rule} of this theme for any name
//                                   (other themes' names map onto these). Grounds: paper, stone, ink, wine, maroon, blush.
//   up, pad, comma, typed(str, q), count(value, q, decimals), runs(str)   string helpers; runs splits "*italic*" marks.
//   stage(el, {mode, field, clear})  mode 'overlay' = transparent 1080x1920; 'tall' = title card 1080 wide and
//                                   1080..1920 tall; 'card' = 1000x1000. Returns st = {svg, defs, root, W, H, k, sq,
//                                   fg, accent, sub, ruleC, field, url(name), uid(prefix), bare}.
//   g(parent)                       a new <g>.
//   measure(str, size, o), capH(size, o), fit(lines, width, max, o), wrap(str, size, width, o)   text metrics;
//                                   o = {font, weight, track}; strings may carry *italic* marks.
//   text(parent, x, y, str, o)      plain text; o = {font, size, weight, track, anchor, color, opacity}.
//   label(parent, x, y, str, o)     small tracked capitals in the grotesque ('\n' = new line).
//   folio(parent, x, y, str, o)     mono figures.
//   line(st, parent, str, x, y, size, o)   THE HEADLINE LINE: one line of serif (with *italic accent* runs) that
//                                   rises from behind its baseline; .set(a, b) a = in 0..1, b = out 0..1; .w, .x0.
//   lines(st, parent, arr, x, y, size, o)  several lines, top-aligned at y; .seek(t, at, out, gap), .bottom, .pitch.
//   letters(parent, str, x, y, size, o)    letter-by-letter fade-up; .seek(t, {at, step, dur, out}), .w.
//   rule(parent, x0, y0, x1, y1, o) a hairline that draws: .draw(q) / .range(a, b).
//   card(st, parent, {x, y, w, h, field, radius, shadow, border})   a paper card with a hairline edge; returns
//                                   {g, body, f (its ground), set({a, b, dy})}: glides up into place (a), leaves down (b).
//   picture(st, parent, {x, y, w, h, image, tone, radius})   a framed picture (image URL, or a tint of the footage).
//   soft(node, q)                   opacity and a small blur from q (a focus pull).
//   presence(t, life, fade), leave(t, life, len), faceAt(props, t), loadImages(urls, w, h).
//   veil(st, parent, {top, bottom, color, strength})   a soft paper (or ink) gradient at the top and/or bottom of footage.
//   furniture(st, parent, {left, right, y, color})     a rule with a tracked label each end (running head / foot).
import {sampleArt} from './art.js';
import {clamp, span as _span, mix} from '/library/_shared/kit.js';
/** Every keyframe in this theme runs SPEEDUP times faster than written (10% in the second trial): span(t, start, length) -> 0..1 over length / SPEEDUP seconds. */
export const SPEEDUP = 1.1;
export const span = (t, start, length) => _span(t, start, length / SPEEDUP);
export {clamp, mix};

// ---------------------------------------------------------------- theme
import TOKENS from './theme.json' with {type: 'json'};
export const C = {...TOKENS.colors};
export const F = {...TOKENS.fonts};
export const FRAME = {width: 1080, height: 1920};
export const SAFE = {left: 60, top: 220, right: 1020, bottom: 1460};
export const M = 72;

const toneAlias = {white: 'paper', cream: 'paper', bone: 'paper', frost: 'paper', black: 'ink', dark: 'ink', noir: 'ink', coal: 'ink', red: 'crimson', poppy: 'crimson', signal: 'crimson', hot: 'crimson', magenta: 'wine', accent: 'wine',
  pink: 'blush', peach: 'blush', amber: 'blush', yellow: 'blush', sun: 'blush', gold: 'blush', orange: 'clay', cyan: 'stone', cobalt: 'wine', blue: 'wine', grey: 'rule', gray: 'rule', dim: 'mute', brown: 'umber'};
/** A colour of this theme for a colour name from any theme; CSS colours pass through. */
export const tone = c => C[c] ?? C[toneAlias[c]] ?? (/^(#|rgb|hsl)/.test(c ?? '') ? c : C.ink);
/** Grounds: background, type colour, accent, secondary text and hairline on it. */
export const fields = {
  paper: {name: 'paper', bg: C.paper, fg: C.ink, accent: C.crimson, sub: C.mute, rule: C.ink, dark: false},
  stone: {name: 'stone', bg: C.stone, fg: C.ink, accent: C.crimson, sub: C.umber, rule: C.ink, dark: false},
  blush: {name: 'blush', bg: C.blush, fg: C.ink, accent: C.crimson, sub: C.umber, rule: C.ink, dark: false},
  ink: {name: 'ink', bg: C.ink, fg: C.paper, accent: C.blush, sub: C.fog, rule: C.paper, dark: true},
  wine: {name: 'wine', bg: C.wine, fg: C.paper, accent: C.blush, sub: C.stone, rule: C.paper, dark: true},
  maroon: {name: 'maroon', bg: C.maroon, fg: C.paper, accent: C.blush, sub: C.stone, rule: C.paper, dark: true},
};
const fieldAlias = {white: 'paper', bone: 'paper', cream: 'paper', mist: 'paper', light: 'paper', frost: 'paper', grey: 'stone', gray: 'stone', graphite: 'ink', charcoal: 'ink', black: 'ink', noir: 'ink', dark: 'ink', void: 'ink', deep: 'ink', teal: 'ink', slate: 'ink',
  red: 'wine', poppy: 'wine', cobalt: 'wine', crimson: 'wine', dusk: 'wine', sun: 'blush', peach: 'blush', clay: 'blush'};
export const fieldOf = name => fields[name] ?? fields[fieldAlias[name]] ?? fields.paper;

export const up = s => String(s ?? '').toUpperCase();
export const pad = (n, width = 2) => String(Math.floor(n)).padStart(width, '0');
export const comma = n => Math.round(n).toLocaleString('en-US');
export const typed = (value, q) => String(value ?? '').slice(0, Math.round(String(value ?? '').length * clamp(q)));
export function count(value, q, decimals = null) {
  const s = String(value ?? ''), m = s.match(/-?[\d,]*\.?\d+/); if (!m) return s;
  const n = parseFloat(m[0].replace(/,/g, '')), d = decimals ?? (m[0].split('.')[1]?.length ?? 0), v = n * clamp(q);
  const txt = m[0].includes(',') ? v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}) : v.toFixed(d);
  return s.slice(0, m.index) + txt + s.slice(m.index + m[0].length);
}
/** "Claude edited *this*" -> [{text: 'Claude edited ', italic: false}, {text: 'this', italic: true}] */
export const runs = str => String(str ?? '').split('*').map((text, i) => ({text, italic: i % 2 === 1})).filter(r => r.text);
const plain = str => String(str ?? '').replace(/\*/g, '');

// ---------------------------------------------------------------- easing
export const glide = x => 1 - Math.pow(1 - clamp(x), 4);
export const ease = x => 1 - Math.pow(1 - clamp(x), 3);
export const smooth = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeIn = x => Math.pow(clamp(x), 3);
export const hash = (n, seed = 0) => { const x = Math.sin(n * 127.1 + seed * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- stage
let stages = 0;
export function stage(el, {mode = 'tall', field = 'paper', clear = false} = {}) {
  const d3 = window.d3, id = `ed${++stages}`, overlay = mode === 'overlay', cw = el.clientWidth || 1080, ch = el.clientHeight || 1920;
  const [W, H] = overlay ? [1080, 1920] : mode === 'card' ? [1000, 1000] : [1080, Math.round(clamp(1080 * ch / cw, 1080, 1920))];
  const f = fieldOf(field), bare = overlay || clear;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet').style('overflow', 'hidden');
  el.style.background = bare ? 'transparent' : f.bg;
  const defs = svg.append('defs'), url = name => `url(#${id}-${name})`;
  let uids = 0; const uid = (p = 'u') => `${id}-${p}${++uids}`;
  // lift: the soft shadow under a card. Tinted with the ink (aubergine), never black.
  const lift = defs.append('filter').attr('id', `${id}-lift`).attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '150%');
  lift.append('feDropShadow').attr('dx', 0).attr('dy', 14).attr('stdDeviation', 22).attr('flood-color', C.ink).attr('flood-opacity', .24);
  // halo: a paper glow that keeps ink type readable straight on footage; shade does the same for paper type.
  for (const [name, col, op] of [['halo', C.paper, .9], ['shade', C.ink, .6]]) {
    const h = defs.append('filter').attr('id', `${id}-${name}`).attr('x', '-20%').attr('y', '-40%').attr('width', '140%').attr('height', '180%');
    h.append('feDropShadow').attr('dx', 0).attr('dy', 0).attr('stdDeviation', 14).attr('flood-color', col).attr('flood-opacity', op);
  }
  const root = svg.append('g');
  if (!bare) { root.append('rect').attr('width', W).attr('height', H).attr('fill', f.bg); let dd = ''; for (let i = 0; i < W * H / 900; i++) dd += `M${(hash(i, 1) * W).toFixed(0)} ${(hash(i, 2) * H).toFixed(0)}h.1`; root.append('path').attr('d', dd).attr('stroke', f.fg).attr('stroke-width', 2.4).attr('stroke-linecap', 'round').attr('opacity', .11); }
  return {svg, defs, root, id, W, H, k: H / 1920, sq: H < 1500, mode, field: f, bare, fg: f.fg, accent: f.accent, sub: f.sub, ruleC: f.rule, url, uid};
}
export const g = parent => (parent.root ?? parent).append('g');

// ---------------------------------------------------------------- text metrics
const ctx = document.createElement('canvas').getContext('2d'), caps = {};
const css = (size, {font = F.head, weight = 400} = {}) => `${weight} ${size}px ${font}`;
const bareW = (str, o) => { ctx.font = css(100, o); return ctx.measureText(str).width; };
const runW = (r, size, o) => (bareW(r.text, r.italic ? {...o, font: o.italicFont ?? F.italic} : o) + (o.track ?? 0) * 100 * [...r.text].length) * size / 100;
export function measure(str, size, o = {}) { const h = headOf(o); return o.font ? runs(str).reduce((w, r) => w + runW(r, size, h), 0) : runs(str).reduce((w, r) => w + runW2(r, size, h), 0); }
export function capH(size, o = {}) { const key = css(100, headOf(o)); if (!caps[key]) { ctx.font = key; caps[key] = ctx.measureText('H').actualBoundingBoxAscent || 68; } return caps[key] * size / 100; }
export const fit = (lns, width, max, o = {}) => Math.min(max, ...[].concat(lns).map(l => 100 * width / Math.max(1, measure(l, 100, o))));
/** Wrap to width; *italic* marks may span several words and survive the wrap. */
export function wrap(str, size, width, o = {}) {
  const out = []; let cur = [], it = false;
  const words = String(str ?? '').split(/\s+/).filter(Boolean).map(w => { const starts = w.startsWith('*'), ends = w.endsWith('*') && w.length > 1, on = it || starts; if (starts && !ends) it = true; else if (ends && !starts) it = false; else if (starts && ends) it = false; const bare = w.replace(/\*/g, ''); return on ? `*${bare}*` : bare; });
  const join = ws => ws.join(' ').replace(/\* \*/g, ' ');
  for (const w of words) { const next = [...cur, w]; if (cur.length && measure(join(next), size, o) > width) { out.push(join(cur)); cur = [w]; } else cur = next; }
  if (cur.length) out.push(join(cur)); return out;
}

// ---------------------------------------------------------------- text
export function text(parent, x, y, str, {font = F.head, size = 60, weight = 400, track = 0, anchor = 'start', color = C.ink, opacity = 1} = {}) {
  const nudge = anchor === 'end' ? track * size : anchor === 'middle' ? track * size / 2 : 0;
  return (parent.root ?? parent).append('text').attr('x', x + nudge).attr('y', y).attr('fill', tone(color)).attr('text-anchor', anchor).attr('opacity', opacity)
    .style('font', css(size, {font, weight})).style('letter-spacing', track ? `${track}em` : null).text(str ?? '');
}
export function label(parent, x, y, str, {size = 28, anchor = 'start', weight = 600, track = .2, color = C.ink, opacity = 1, font = F.sans, leading = 1.4, caps = true} = {}) {
  const node = text(parent, x, y, '', {font, size, weight, track, anchor, color, opacity}), nx = +node.attr('x');
  String(str ?? '').split('\n').forEach((ln, i) => node.append('tspan').attr('x', nx).attr('dy', i ? `${leading}em` : 0).text(caps ? up(ln) : ln));
  return node;
}
export const folio = (parent, x, y, str, o = {}) => label(parent, x, y, str, {font: F.mono, weight: 500, track: .06, size: 28, ...o});

// ---------------------------------------------------------------- the headline voice
/** The theme's headline: a heavy grotesque, with the ONE key word (*marked*) in a red italic serif. measure/fit/wrap default to this. */
export const HEAD = {font: F.grot, weight: 800, italicFont: F.italic, track: -.025};
const headOf = o => o.font ? o : {...HEAD, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null))};
const runStyle = (r, o) => r.italic ? {font: o.italicFont ?? F.italic, weight: 400, track: 0} : {font: o.font, weight: o.weight ?? 400, track: o.track ?? 0};
const ITALIC_UP = 1.12;   // the serif italic is set a little larger so it sits level with the grotesque
const runSize = (r, size) => r.italic ? size * ITALIC_UP : size;
const runW2 = (r, size, o) => { const s = runStyle(r, o), z = runSize(r, size); return (bareW(r.text, s) + s.track * 100 * [...r.text].length) * z / 100; };

/** One headline line: each word springs in on its own (big, tilted, past its size, back), the key word in red italic serif.
 *  .set(a, b): a = arrival 0..1, b = exit 0..1 (words whip off to the left). */
export function line(st, parent, str, x, y, size, {font, italicFont = F.italic, weight, track, anchor = 'start', color = null, accent = null, shadow = null} = {}) {
  const o = headOf({font, weight, track, italicFont}); if (font) Object.assign(o, {weight: weight ?? 400, track: track ?? 0});
  const rs = runs(str), words = [];
  for (const r of rs) for (const part of r.text.split(/(\s+)/)) if (part) words.push({text: part, italic: r.italic});
  const w = words.reduce((s, r) => s + runW2(r, size, o), 0), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const outer = (parent.root ?? parent).append('g'); if (shadow) outer.attr('filter', st.url(shadow));
  let cx = x0; const nodes = [];
  for (const r of words) {
    const ww = runW2(r, size, o);
    if (r.text.trim()) { const s = runStyle(r, o), n = outer.append('g'); text(n, cx, y, r.text, {font: s.font, size: runSize(r, size), weight: s.weight, track: s.track, color: r.italic ? (accent ?? st.accent) : (color ?? st.fg)}); nodes.push({n, mx: cx + ww / 2, my: y - size * .34, key: r.italic}); }
    cx += ww;
  }
  const self = {g: outer, w, x0, size, set(a = 1, b = 0) {
    const N = Math.max(1, nodes.length);
    nodes.forEach((d, i) => {
      const q = clamp(a * (1 + (N - 1) * .22) - i * .22), e = POP(q), s = .45 + .55 * e, rot = (1 - e) * (i % 2 ? 9 : -9), out = easeIn(clamp(b * 1.4 - i * .1));
      d.n.attr('transform', `translate(${(d.mx - out * 700).toFixed(1)} ${(d.my + (1 - e) * size * .5).toFixed(1)}) rotate(${(rot - out * 8).toFixed(2)}) scale(${Math.max(0, s).toFixed(4)}) translate(${-d.mx} ${-d.my})`).attr('opacity', (clamp(q * 5) * (1 - out)).toFixed(3));
    });
    outer.attr('opacity', a <= 0 || b >= 1 ? 0 : 1); return self; }};
  return self.set(0);
}
/** Several headline lines, top at y. seek(t, at, out, gap). */
export function lines(st, parent, arr, x, y, size, o = {}) {
  const cap = capH(size, o), pitch = size * Math.max(1.08, o.leading ?? 1.12), rows = [].concat(arr).map((s, i) => line(st, parent, s, x, y + cap + i * pitch, size, o));
  return {rows, cap, pitch, top: y, bottom: y + cap + (rows.length - 1) * pitch + size * .24, w: Math.max(0, ...rows.map(r => r.w)),
    seek(t, at = 0, out = null, gap = .12, dur = .5) { rows.forEach((r, i) => r.set(span(t, at + i * gap, dur), out == null ? 0 : span(t, out + i * .03, .25))); }};
}
/** Letter by letter: each letter drops in from above and bounces. */
export function letters(parent, str, x, y, size, {font, weight, track, anchor = 'middle', color = C.ink, rise = .5} = {}) {
  const o = font ? {font, weight: weight ?? 400, track: track ?? 0} : {...HEAD, ...(weight ? {weight} : {})};
  const chars = [...String(str ?? '')], pre = chars.map((_, i) => bareW(chars.slice(0, i).join(''), o) * size / 100 + o.track * size * i);
  const w = bareW(chars.join(''), o) * size / 100 + o.track * size * Math.max(0, chars.length - 1), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const root = (parent.root ?? parent).append('g');
  const nodes = chars.map((ch, i) => text(root, x0 + pre[i], y, ch, {font: o.font, size, weight: o.weight, color}).attr('opacity', 0));
  const self = {root, nodes, w, x0, seek(t, {at = 0, step = .04, dur = .4, out = null, outStep = .015} = {}) {
    nodes.forEach((n, i) => { const q = span(t, at + i * step, dur), e = POP(q), b = out == null ? 0 : easeIn(span(t, out + i * outStep, .2)); n.attr('opacity', (clamp(q * 5) * (1 - b)).toFixed(3)).attr('transform', `translate(0 ${(-(1 - e) * size * rise + b * size * .8).toFixed(1)})`); });
    return self; }, inLen: (step = .04, dur = .4) => (chars.length - 1) * step + dur};
  return self;
}
/** A marker stroke: red-pen thick when asked for the accent, a plain round-capped line otherwise. Draws with a small overshoot. */
export function rule(parent, x0, y0, x1, y1, {width = 2, color = C.ink, opacity = 1, wobble = null} = {}) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len, hot = [C.crimson, C.wine].includes(tone(color)), amp = wobble ?? (hot ? Math.min(7, 2 + width * .4) : 0), W = hot ? width * 1.35 : width;
  const ln = (parent.root ?? parent).append('path').attr('fill', 'none').attr('stroke', tone(color)).attr('stroke-width', W).attr('stroke-opacity', opacity).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const at = u => { const k = Math.sin(u * Math.PI * 3.1 + x0 * .01) * amp * Math.sin(u * Math.PI); return `${(mix(x0, x1, u) + nx * k).toFixed(1)} ${(mix(y0, y1, u) + ny * k).toFixed(1)}`; };
  const self = {node: ln, range(a, b) { a = clamp(a); b = clamp(b); if (b - a <= .001) { ln.attr('opacity', 0); return self; } const n = amp ? Math.max(2, Math.ceil(24 * (b - a))) : 1; ln.attr('d', 'M' + Array.from({length: n + 1}, (_, i) => at(a + (b - a) * i / n)).join('L')).attr('opacity', 1); return self; }, draw(q) { return self.range(0, q); }};
  return self.draw(0);
}

// ---------------------------------------------------------------- surfaces
/** A white object card: big round corners, soft shadow, no hairline. set({a, b}): springs up from small with a tilt; whips off left. */
export function card(st, parent, {x, y, w, h, field = 'paper', radius = 28, shadow = true, border = false, opacity = 1} = {}) {
  const f = fieldOf(field), r = Math.max(radius, 22), outer = (parent.root ?? parent).append('g'), body = outer.append('g');
  const bg = body.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', f.name === 'paper' ? C.card : f.bg).attr('fill-opacity', opacity);
  if (shadow) bg.attr('filter', st.url('lift'));
  if (border) body.append('rect').attr('x', x + 1.5).attr('y', y + 1.5).attr('width', w - 3).attr('height', h - 3).attr('rx', r).attr('fill', 'none').attr('stroke', f.fg).attr('stroke-width', 3);
  const mx = x + w / 2, my = y + h / 2, tilt = hash(x + y, w) > .5 ? 1 : -1;
  const self = {g: outer, body, f: f.name === 'paper' ? {...f, bg: C.card} : f, x, y, w, h, set({a = 1, b = 0, dy = 120} = {}) {
    const e = POP(a), q = easeIn(b), s = .6 + .4 * e;
    body.attr('transform', `translate(${(mx - q * 900).toFixed(1)} ${(my + (1 - e) * dy).toFixed(1)}) rotate(${((1 - e) * 8 * tilt - q * 9).toFixed(2)}) scale(${Math.max(0, s).toFixed(4)}) translate(${-mx} ${-my})`);
    outer.attr('opacity', (clamp(a * 4) * (1 - q)).toFixed(3)); return self; }};
  return self;
}
/** Tints for pictures with no image: [ground, dot] of a halftone print. */
export const TINTS = {wall: [C.paper, C.ink], shade: [C.fog, C.ink], wine: [C.crimson, C.wine], plaid: [C.ink, C.crimson], skin: [C.blush, C.crimson], hair: [C.stone, C.umber], ink: [C.night, C.mute]};
const tintNames = Object.keys(TINTS);
export const tintOf = n => TINTS[n] ? n : typeof n === 'number' ? tintNames[n % tintNames.length] : 'wall';
/** A halftone dot field (ground + a grid of dots growing toward the lower right) as an SVG pattern-filled group. */
export function halftone(st, parent, {x = 0, y = 0, w = 300, h = 400, color = C.ink, cell = 22, opacity = 1, seed = 0} = {}) {
  let d = ''; for (let j = 0; j * cell < h; j++) for (let i = 0; i * cell < w; i++) { const px = x + i * cell + cell / 2 + (j % 2 ? cell / 2 : 0), py = y + j * cell + cell / 2, u = clamp((i * cell / w + j * cell / h) / 2 + (hash(i * 7 + j, seed) - .5) * .12), r = cell * .1 + cell * .38 * u; if (px + r <= x + w + cell / 2) d += `M${(px - r).toFixed(1)} ${py.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0z`; }
  return (parent.root ?? parent).append('path').attr('d', d).attr('fill', tone(color)).attr('opacity', opacity);
}
/** A strip of translucent tape holding a print, centred at x, y. */
export function tape(parent, x, y, {w = 150, h = 44, rot = -5, color = C.blush, opacity = .8} = {}) {
  return (parent.root ?? parent).append('rect').attr('x', x - w / 2).attr('y', y - h / 2).attr('width', w).attr('height', h).attr('transform', `rotate(${rot} ${x} ${y})`).attr('fill', tone(color)).attr('opacity', opacity);
}
/** A taped photo print: white border, an image or a halftone, one tape strip. set({x, y, w, h, opacity, zoom}). */
export function picture(st, parent, {x = 0, y = 0, w = 300, h = 400, image = null, tint = 'wall', radius = 4, border = true, taped = true} = {}) {
  const cid = st.uid('pic'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('rx', radius), outer = (parent.root ?? parent).append('g');
  const frame = border ? outer.append('rect').attr('rx', radius + 4).attr('fill', C.card).attr('filter', st.url('lift')) : null, inner = outer.append('g').attr('clip-path', `url(#${cid})`);
  const [bgc, dotc] = TINTS[tintOf(tint)];
  let pic = null, bg = null, dots = null;
  pic = inner.append('image').attr('href', image || sampleArt(TINTS[tintOf(tint)], {w, h, seed: (st.pictures = (st.pictures ?? -1) + 1), ink: C.ink, light: C.paper ?? C.surface ?? C.cream ?? C.white})).attr('preserveAspectRatio', 'xMidYMid slice');
  const strip = taped && border ? outer.append('g') : null; let built = '';
  const box = {x, y, w, h, opacity: 1, zoom: 1};
  const self = {g: outer, box, set(o = {}) { Object.assign(box, o); const {x, y, w, h, zoom} = box, W = Math.max(0, w), H = Math.max(0, h), p = Math.min(14, W * .04);
    cr.attr('x', x).attr('y', y).attr('width', W).attr('height', H);
    frame?.attr('x', x - p).attr('y', y - p).attr('width', W + p * 2).attr('height', H + p * 3.2);
    pic?.attr('x', x - W * (zoom - 1) / 2).attr('y', y - H * (zoom - 1) / 2).attr('width', W * zoom).attr('height', H * zoom);
    bg?.attr('x', x).attr('y', y).attr('width', W).attr('height', H);
    const key = `${x | 0},${y | 0},${W | 0},${H | 0}`; if (dots && key !== built) { built = key; dots.selectAll('*').remove(); if (W > 8 && H > 8) halftone(st, dots, {x, y, w: W, h: H, color: dotc, cell: Math.max(14, W / 18)}); }
    if (strip) { strip.selectAll('*').remove(); if (W > 40) tape(strip, x + W / 2, y - p, {w: Math.min(170, W * .45), h: Math.min(44, W * .12)}); }
    outer.attr('opacity', box.opacity); return self; }};
  return self.set();
}
/** A red hand-drawn circle around (cx, cy). Returns {node, draw(q)}. */
export function scribble(parent, cx, cy, rx, ry, {color = C.crimson, width = 8, turns = 1.12} = {}) {
  const n = 60, pts = Array.from({length: n + 1}, (_, i) => { const a = -2.6 + i / n * Math.PI * 2 * turns, k = 1 + (i / n - .5) * .09; return `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`; });
  const node = (parent.root ?? parent).append('path').attr('fill', 'none').attr('stroke', tone(color)).attr('stroke-width', width).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const self = {node, draw(q) { const k = Math.round(clamp(q) * n); node.attr('d', k ? 'M' + pts.slice(0, k + 1).join('L') : '').attr('opacity', k ? 1 : 0); return self; }};
  return self.draw(0);
}
/** A rubber stamp centred on x, y: slams down from big, double red border. set(q) q = 0..1. */
export function rubber(parent, x, y, str, {size = 64, color = C.crimson, rot = -6} = {}) {
  const outer = (parent.root ?? parent).append('g'), s = up(str), w = measure(s, size, {font: F.grot, weight: 900, track: .02}) + size * .8, h = size * 1.55;
  for (const [i, sw] of [[0, 6], [11, 2.5]]) outer.append('rect').attr('x', -w / 2 + i).attr('y', -h / 2 + i).attr('width', w - 2 * i).attr('height', h - 2 * i).attr('rx', 10 - i / 2).attr('fill', 'none').attr('stroke', tone(color)).attr('stroke-width', sw);
  text(outer, 0, size * .34, s, {font: F.grot, weight: 900, size, anchor: 'middle', color, track: .02});
  const self = {g: outer, w, h, set(q) { const k = 1 + (1 - ease(q)) * 1.3; outer.attr('transform', `translate(${x} ${y}) rotate(${rot + (1 - ease(q)) * 14}) scale(${k.toFixed(3)})`).attr('opacity', (clamp(q * 4) * .96).toFixed(3)); return self; }};
  return self.set(0);
}
/** A focus pull: opacity and a small blur from q. */
export const soft = (node, q, blur = 14) => { q = clamp(q); node.attr('opacity', q.toFixed(3)).style('filter', q < .995 ? `blur(${((1 - q) * blur).toFixed(1)}px)` : null); return node; };

// ---------------------------------------------------------------- footage helpers
export const presence = (t, life, fade = .22) => ease(clamp(t / fade)) * (life ? 1 - ease(span(t, life - fade, fade)) : 1);
export const leave = (t, life, len = .3) => life ? span(t, life - len, len) : 0;
export function faceAt(props, t) {
  if (props.locate) return props.locate(t + (props.origin ?? 0));
  const track = props.track; if (!track?.length) return props.box ?? {x: .3, y: .3, w: .4, h: .22};
  let i = track.findIndex(s => s[0] > t); if (i < 0) i = track.length - 1;
  const a = track[Math.max(0, i - 1)], b = track[i], q = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0])) : 0;
  return {x: mix(a[1], b[1], q), y: mix(a[2], b[2], q), w: mix(a[3], b[3], q), h: mix(a[4], b[4], q)};
}
/** Decode pictures before a piece mounts, so seek(t) stays pure: resolves to data URLs (null where one fails). */
export const loadImages = (urls = [], w = 360, h = 640) => Promise.all(urls.map(url => !url ? null : new Promise(done => {
  const img = new Image(); img.onerror = () => done(null);
  img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    c.getContext('2d').drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh); done(c.toDataURL('image/jpeg', .9)); };
  img.src = url;
})));
/** Subtle grid squares over a ground (graph paper on the field): thin lines every `cell` px, a touch lighter than the ground. */
export function gridLines(parent, {cell = 72, color = C.paper, opacity = .07, width = 1.5, w = 1080, h = 1920} = {}) {
  const g = (parent.root ?? parent).append('g').attr('stroke', tone(color)).attr('stroke-opacity', opacity).attr('stroke-width', width).attr('shape-rendering', 'crispEdges');
  const x0 = (w / 2) % cell, y0 = (h / 2) % cell;
  for (let x = x0; x <= w; x += cell) g.append('line').attr('x1', x).attr('x2', x).attr('y1', 0).attr('y2', h);
  for (let y = y0; y <= h; y += cell) g.append('line').attr('y1', y).attr('y2', y).attr('x1', 0).attr('x2', w);
  return g;
}
/** A soft gradient of paper (or ink) at the top and/or bottom of footage, so type has a quiet ground. top/bottom: share of the frame. */
export function veil(st, parent, {top = .3, bottom = 0, color = 'paper', strength = .85} = {}) {
  const col = tone(color), grp = (parent.root ?? parent).append('g');
  for (const [share, dir] of [[top, 0], [bottom, 1]]) {
    if (!share) continue; const id = st.uid('veil'), gr = st.defs.append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', dir ? 1 : 0).attr('y2', dir ? 0 : 1);
    [[0, strength], [.55, strength * .55], [1, 0]].forEach(([o, a]) => gr.append('stop').attr('offset', o).attr('stop-color', col).attr('stop-opacity', a));
    grp.append('rect').attr('x', 0).attr('y', dir ? st.H * (1 - share) : 0).attr('width', st.W).attr('height', st.H * share).attr('fill', `url(#${id})`);
  }
  return grp;
}
/** The reel's header strip: "// left" in mono at the left, a blinking red dot and a live red metric at the right, a hairline under (above = true). */
export function furniture(st, parent, {left = '', right = '', y = 150, color = null, size = 26, x0 = M, x1 = null, above = true} = {}) {
  const col = color ?? st.fg, X1 = x1 ?? st.W - M, grp = (parent.root ?? parent).append('g'), ty = above ? y - size * .75 : y + size * 1.5;
  const rl = rule(grp, x0, y, X1, y, {width: 2, color: col, opacity: .3});
  const a = left ? folio(grp, x0, ty, `// ${String(left).toLowerCase()}`, {size, color: col, caps: false, weight: 700}) : null;
  const str = up(right), b = right ? folio(grp, X1, ty, str, {size, color: C.crimson, anchor: 'end', weight: 700}) : null;
  const dot = right ? grp.append('circle').attr('cx', X1 - measure(str, size, {font: F.mono, weight: 700, track: .06}) - size * .8).attr('cy', ty - size * .33).attr('r', size * .26).attr('fill', C.crimson) : null;
  return (qi = 1, qo = 0) => { rl.range(ease(qo), glide(qi)); const o = ease(clamp(qi * 2 - .6)) * (1 - ease(qo)); a?.attr('opacity', o).attr('transform', `translate(${((1 - POP(qi)) * -60).toFixed(1)} 0)`); b?.attr('opacity', o); dot?.attr('opacity', o * (qi < 1 || Math.floor(qi * 8) % 2 ? 1 : .9)); };
}

// ---------------------------------------------------------------- springs
/** Springs: POP overshoots (back-out), RISE is expo-out. Use with span(T, t0, len). */
export const POP = (x, s = 1.7) => { x = clamp(x); if (x <= 0) return 0; if (x >= 1) return 1; return 1 - Math.exp(-5.5 * x) * Math.cos(x * Math.PI * 3.3); }; // elastic: damped spring, about 18% overshoot then two small rebounds
export const RISE = x => { x = clamp(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };

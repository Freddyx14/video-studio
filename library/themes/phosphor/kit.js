// Phosphor theme drawing kit ("night terminal"). Every piece in this theme draws with this file.
//
// THE STYLE  Near-black with a dot grid and scanlines, off-white type, ONE acid lime. Heavy Archivo headlines typed behind a
//            block cursor, the single *key* word in glowing lime mono capitals. "> section" status bar. Dark terminal panels
//            with thin outlines and lime corner brackets that open from a bright line (CRT on) and collapse to leave. Wireframe
//            monitor feeds, segmented bars, signal traces (rule), [ STATUS ] chips (chip). Things flicker on, decode, count up.
//   Avoid    Magazine furniture (mastheads, drop caps, folios, serif or Didone type), paper, soft shadows, elastic bounce, fades.
//   Extra exports: HEAD, brackets, scanlines, chip, POP, RISE.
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
import {clamp, span, mix} from '/library/_shared/kit.js';
export {clamp, span, mix};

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
  const glow = defs.append('filter').attr('id', `${id}-glow`).attr('x', '-30%').attr('y', '-60%').attr('width', '160%').attr('height', '220%');
  glow.append('feDropShadow').attr('dx', 0).attr('dy', 0).attr('stdDeviation', 10).attr('flood-color', C.crimson).attr('flood-opacity', .75);
  const root = svg.append('g');
  if (!bare) { root.append('rect').attr('width', W).attr('height', H).attr('fill', f.bg); let dd = ''; for (let y = 24; y < H; y += 48) for (let x = 24; x < W; x += 48) dd += `M${x} ${y}h.1`; root.append('path').attr('d', dd).attr('stroke', f.dark ? C.rule : C.umber).attr('stroke-width', 3).attr('stroke-linecap', 'round').attr('opacity', .6); scanlines(root, {w: W, h: H, color: f.fg, opacity: .035}); }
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
/** The terminal's headline: heavy Archivo, with the ONE key word (*marked*) in glowing acid-lime mono capitals. measure/fit/wrap default to this. */
export const HEAD = {font: F.grot, weight: 800, italicFont: F.mono, track: -.015};
const headOf = o => o.font ? o : {...HEAD, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null))};
const KEY = .9;   // the mono key word is set a little smaller
const runStyle = (r, o) => r.italic ? {font: o.italicFont ?? F.mono, weight: 700, track: -.02} : {font: o.font, weight: o.weight ?? 400, track: o.track ?? 0};
const runText = r => r.italic ? up(r.text) : r.text;
const runSize = (r, size) => r.italic ? size * KEY : size;
const runW2 = (r, size, o) => { const s = runStyle(r, o); return (bareW(runText(r), s) + s.track * 100 * [...r.text].length) * runSize(r, size) / 100; };

/** One headline line, TYPED: characters switch on left to right behind a lime block cursor, with a one-flicker settle.
 *  .set(a, b): a = typed share 0..1, b = exit 0..1 (a CRT collapse to a bright line). */
export function line(st, parent, str, x, y, size, {font, italicFont = F.mono, weight, track, anchor = 'start', color = null, accent = null, shadow = null} = {}) {
  const o = headOf({font, weight, track, italicFont}); if (font) Object.assign(o, {weight: weight ?? 400, track: track ?? 0});
  const rs = runs(str), w = rs.reduce((s, r) => s + runW2(r, size, o), 0), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const outer = (parent.root ?? parent).append('g'); if (shadow) outer.attr('filter', st.url(shadow));
  const inner = outer.append('g'); let cx = x0; const parts = [];
  for (const r of rs) {
    const s = runStyle(r, o), full = runText(r), col = r.italic ? tone(accent ?? st.accent) : tone(color ?? st.fg);
    const n = text(inner, cx, y, '', {font: s.font, size: runSize(r, size), weight: s.weight, track: s.track, color: col}).attr('xml:space', 'preserve').style('white-space', 'pre');
    if (r.italic) n.attr('filter', st.url('glow'));
    parts.push({n, full, x: cx, s, z: runSize(r, size)}); cx += runW2(r, size, o);
  }
  const cur = inner.append('rect').attr('y', y - size * .74).attr('width', size * .34).attr('height', size * .84).attr('fill', tone(accent ?? st.accent));
  const total = parts.reduce((s, p) => s + [...p.full].length, 0), my = y - size * .34;
  const self = {g: outer, w, x0, size, set(a = 1, b = 0) {
    let left = Math.round(total * clamp(a * 1.08)), end = x0;
    for (const p of parts) { const chars = [...p.full], k = Math.max(0, Math.min(chars.length, left)); left -= chars.length; const shown = chars.slice(0, k).join(''); p.n.text(shown); if (k) end = p.x + (bareW(shown, p.s) + p.s.track * 100 * k) * p.z / 100; }
    cur.attr('x', end + size * .08).attr('opacity', a > 0 && a < 1 ? 1 : 0);
    const q = easeIn(b); inner.attr('transform', q > 0 ? `translate(0 ${my}) scale(1 ${(1 - q * .98).toFixed(4)}) translate(0 ${-my})` : null);
    const flick = a >= .93 && a < .97 ? .35 : 1; outer.attr('opacity', a <= 0 || b >= 1 ? 0 : flick); return self; }};
  return self.set(0);
}
/** Several headline lines typed one after another, top at y. seek(t, at, out, gap). */
export function lines(st, parent, arr, x, y, size, o = {}) {
  const cap = capH(size, o), pitch = size * Math.max(1.08, o.leading ?? 1.12), rows = [].concat(arr).map((s, i) => line(st, parent, s, x, y + cap + i * pitch, size, o));
  return {rows, cap, pitch, top: y, bottom: y + cap + (rows.length - 1) * pitch + size * .24, w: Math.max(0, ...rows.map(r => r.w)),
    seek(t, at = 0, out = null, gap = .16, dur = .45) { rows.forEach((r, i) => r.set(span(t, at + i * Math.max(gap, .14), dur), out == null ? 0 : span(t, out + i * .02, .22))); }};
}
/** Letter by letter: each cell flickers through block glyphs and locks on its letter, like a decoding readout. */
export function letters(parent, str, x, y, size, {font, weight, track, anchor = 'middle', color = C.ink} = {}) {
  const o = font ? {font, weight: weight ?? 400, track: track ?? 0} : {...HEAD, ...(weight ? {weight} : {})};
  const chars = [...String(str ?? '')], pre = chars.map((_, i) => bareW(chars.slice(0, i).join(''), o) * size / 100 + o.track * size * i);
  const w = bareW(chars.join(''), o) * size / 100 + o.track * size * Math.max(0, chars.length - 1), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const root = (parent.root ?? parent).append('g'), GLYPHS = '#%/<>=+*01';
  const nodes = chars.map((ch, i) => text(root, x0 + pre[i], y, ch, {font: o.font, size, weight: o.weight, color}).attr('opacity', 0));
  const self = {root, nodes, w, x0, seek(t, {at = 0, step = .035, dur = .25, out = null, outStep = .01} = {}) {
    nodes.forEach((n, i) => { const q = span(t, at + i * step, dur), b = out == null ? 0 : span(t, out + i * outStep, .12), lock = q >= .75 || chars[i] === ' ';
      n.text(lock ? chars[i] : GLYPHS[Math.floor(hash(i, Math.floor(t * 24)) * GLYPHS.length)]).attr('fill', lock ? tone(color) : C.crimson).attr('opacity', q <= 0 || b >= .5 ? 0 : 1); });
    return self; }, inLen: (step = .035, dur = .25) => (chars.length - 1) * step + dur};
  return self;
}
/** A signal trace: a line that draws with a bright head dot and a tick at its start; thick accent rules become segmented bars. */
export function rule(parent, x0, y0, x1, y1, {width = 2, color = C.ink, opacity = 1} = {}) {
  const col = tone(color), hot = [C.crimson, C.wine].includes(col), len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len, root = (parent.root ?? parent).append('g');
  const ln = root.append('line').attr('stroke', hot ? col : (col === C.ink ? C.rule : col)).attr('stroke-width', width).attr('stroke-opacity', opacity);
  if (hot && width >= 6) ln.attr('stroke-dasharray', `${width * 1.6} ${width * .6}`);
  const tick = root.append('line').attr('stroke', C.crimson).attr('stroke-width', 3), head = root.append('rect').attr('width', 10).attr('height', 10).attr('fill', C.crimson);
  const self = {node: ln, range(a, b) { a = clamp(a); b = clamp(b); const on = b - a > .001; const ax = mix(x0, x1, a), ay = mix(y0, y1, a), bx = mix(x0, x1, b), by = mix(y0, y1, b);
    ln.attr('x1', ax).attr('y1', ay).attr('x2', bx).attr('y2', by);
    tick.attr('x1', ax - nx * 9).attr('y1', ay - ny * 9).attr('x2', ax + nx * 9).attr('y2', ay + ny * 9);
    head.attr('x', bx - 5).attr('y', by - 5).attr('opacity', b < .999 || a > .001 ? 1 : .55);
    root.attr('opacity', on ? 1 : 0); return self; }, draw(q) { return self.range(0, q); }};
  return self.draw(0);
}

// ---------------------------------------------------------------- surfaces
/** Four lime corner brackets around a box. Returns {g, set(x, y, w, h)}. */
export function brackets(parent, x, y, w, h, {len = 34, color = C.crimson, width = 5, gap = 0} = {}) {
  const p = (parent.root ?? parent).append('path').attr('fill', 'none').attr('stroke', tone(color)).attr('stroke-width', width);
  const self = {g: p, set(x, y, w, h) { const a = x - gap, b = y - gap, c = x + w + gap, d = y + h + gap, l = Math.min(len, w / 2, h / 2); p.attr('d', `M${a} ${b + l}V${b}H${a + l}M${c - l} ${b}H${c}V${b + l}M${c} ${d - l}V${d}H${c - l}M${a + l} ${d}H${a}V${d - l}`); return self; }};
  return self.set(x, y, w, h);
}
/** A terminal window panel: dark fill, thin outline, lime corner brackets, a row of three title squares. set({a, b}): opens from a bright line (CRT on) with a flicker; collapses to a line to leave. */
export function card(st, parent, {x, y, w, h, field = 'paper', radius = 2, shadow = false, border = true, opacity = .96, chrome = true} = {}) {
  const f = fieldOf(field), bgc = f.name === 'paper' ? C.card : f.bg, outer = (parent.root ?? parent).append('g'), shell = outer.append('g'), body = shell;
  const bg = shell.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', radius).attr('fill', bgc).attr('fill-opacity', opacity);
  if (shadow) bg.attr('filter', st.url('lift'));
  if (border) { shell.append('rect').attr('x', x + 1).attr('y', y + 1).attr('width', w - 2).attr('height', h - 2).attr('rx', radius).attr('fill', 'none').attr('stroke', f.dark === false && f.name !== 'paper' ? f.fg : C.rule).attr('stroke-width', 2);
    brackets(shell, x, y, w, h, {gap: 7}); }
  if (chrome && w > 200 && h > 100) for (let i = 0; i < 3; i++) shell.append('rect').attr('x', x + w - 66 + i * 18).attr('y', y + 12).attr('width', 10).attr('height', 10).attr('fill', i === 2 ? C.crimson : C.rule);
  const my = y + h / 2;
  const self = {g: outer, body, f: f.name === 'paper' ? {...f, bg: bgc} : f, x, y, w, h, set({a = 1, b = 0} = {}) {
    const o = glide(clamp(a * 1.25)), q = easeIn(b), sy = Math.max(.012, o * (1 - q)), sx = .15 + .85 * glide(clamp(a * 2.5));
    shell.attr('transform', `translate(${x + w / 2} ${my}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-(x + w / 2)} ${-my})`);
    const flick = a > .6 && a < .72 ? .4 : 1; outer.attr('opacity', a <= 0 || b >= 1 ? 0 : flick); return self; }};
  return self;
}
/** Tints for pictures with no image: [ground, line] of a wireframe feed. */
export const TINTS = {wall: [C.stone, C.rule], shade: [C.night2, C.mute], wine: [C.blush, C.crimson], plaid: [C.night, C.wine], skin: [C.stone, C.umber], hair: [C.night2, C.rule], ink: [C.night, C.mute]};
const tintNames = Object.keys(TINTS);
export const tintOf = n => TINTS[n] ? n : typeof n === 'number' ? tintNames[n % tintNames.length] : 'wall';
/** Horizontal scanlines over a box. */
export function scanlines(parent, {x = 0, y = 0, w = 1080, h = 1920, step = 6, color = C.ink, opacity = .05} = {}) {
  let d = ''; for (let j = y; j < y + h; j += step) d += `M${x} ${j}H${x + w}`;
  return (parent.root ?? parent).append('path').attr('d', d).attr('stroke', tone(color)).attr('stroke-width', 1.5).attr('opacity', opacity).attr('fill', 'none');
}
/** A monitor feed: an image (scanlined) or a wireframe terrain, inside corner brackets with a crosshair. set({x, y, w, h, opacity, zoom}). */
export function picture(st, parent, {x = 0, y = 0, w = 300, h = 400, image = null, tint = 'wall', radius = 0, border = true, seed = 3} = {}) {
  const cid = st.uid('pic'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('rx', radius), outer = (parent.root ?? parent).append('g'), inner = outer.append('g').attr('clip-path', `url(#${cid})`);
  const [bgc, ln] = TINTS[tintOf(tint)];
  const bg = inner.append('rect').attr('fill', bgc), pic = image ? inner.append('image').attr('href', image).attr('preserveAspectRatio', 'xMidYMid slice') : null;
  const art = inner.append('g'), edge = border ? outer.append('rect').attr('fill', 'none').attr('stroke', C.rule).attr('stroke-width', 2) : null, br = border ? brackets(outer, x, y, w, h, {gap: 6, len: 28}) : null; let built = '';
  const box = {x, y, w, h, opacity: 1, zoom: 1};
  const self = {g: outer, box, set(o = {}) { Object.assign(box, o); const {x, y, w, h, zoom} = box, W = Math.max(0, w), H = Math.max(0, h);
    cr.attr('x', x).attr('y', y).attr('width', W).attr('height', H); bg.attr('x', x).attr('y', y).attr('width', W).attr('height', H);
    pic?.attr('x', x - W * (zoom - 1) / 2).attr('y', y - H * (zoom - 1) / 2).attr('width', W * zoom).attr('height', H * zoom);
    const key = `${x | 0},${y | 0},${W | 0},${H | 0}`; if (key !== built) { built = key; art.selectAll('*').remove(); if (W > 20 && H > 20) {
      if (!image) { const n = 7; for (let j = 0; j < n; j++) { const base = y + H * (.38 + j * .095); let d = ''; for (let i = 0; i <= 12; i++) d += `${i ? 'L' : 'M'}${(x + W * i / 12).toFixed(1)} ${(base - hash(i * 5 + j, seed + tintNames.indexOf(tintOf(tint))) * H * .16 * Math.sin(Math.PI * i / 12)).toFixed(1)}`; art.append('path').attr('d', d).attr('fill', 'none').attr('stroke', ln).attr('stroke-width', 2.5); }
        const cx = x + W * .5, cy = y + H * .24, r = Math.min(W, H) * .09; art.append('circle').attr('cx', cx).attr('cy', cy).attr('r', r).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 2.5); art.append('path').attr('d', `M${cx - r * 1.6} ${cy}H${cx + r * 1.6}M${cx} ${cy - r * 1.6}V${cy + r * 1.6}`).attr('stroke', C.crimson).attr('stroke-width', 1.5); }
      scanlines(art, {x, y, w: W, h: H, opacity: .07}); } }
    edge?.attr('x', x).attr('y', y).attr('width', W).attr('height', H); br?.set(x, y, W, H); outer.attr('opacity', box.opacity); return self; }};
  return self.set();
}
/** A status chip centred on x, y: outlined mono word that locks on with a flicker. set(q) q = 0..1. */
export function chip(st, parent, x, y, str, {size = 44, color = C.crimson, filled = false} = {}) {
  const outer = (parent.root ?? parent).append('g'), s = `[ ${up(str)} ]`, w = measure(s, size, {font: F.mono, weight: 700, track: .04}) + size, h = size * 1.7;
  outer.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('fill', filled ? tone(color) : C.night).attr('stroke', tone(color)).attr('stroke-width', 3);
  text(outer, 0, size * .35, s, {font: F.mono, weight: 700, size, anchor: 'middle', color: filled ? C.night : color, track: .04});
  const self = {g: outer, w, h, set(q) { const e = glide(q); outer.attr('transform', `translate(${x} ${y}) scale(${(1 + (1 - e) * .35).toFixed(3)} ${Math.max(.05, e).toFixed(3)})`).attr('opacity', q <= 0 ? 0 : q > .45 && q < .62 ? .25 : 1); return self; }};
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
/** A terminal status bar: "> left_" at the left, "[ RIGHT ]" in lime at the right, a signal trace between (above = true: the text sits over it). */
export function furniture(st, parent, {left = '', right = '', y = 150, color = null, size = 26, x0 = M, x1 = null, above = true} = {}) {
  const col = color ?? st.fg, X1 = x1 ?? st.W - M, grp = (parent.root ?? parent).append('g'), ty = above ? y - size * .75 : y + size * 1.5;
  const rl = rule(grp, x0, y, X1, y, {width: 2, color: C.rule});
  const ls = left ? `> ${String(left).toLowerCase().replace(/\s+/g, '_')}` : '', a = left ? folio(grp, x0, ty, '', {size, color: col, caps: false, weight: 700}) : null;
  const b = right ? folio(grp, X1, ty, `[ ${up(right)} ]`, {size, color: C.crimson, anchor: 'end', weight: 700}) : null;
  return (qi = 1, qo = 0) => { rl.range(ease(qo), glide(qi)); const o = 1 - ease(qo); a?.text(typed(ls, qi) + (qi < 1 ? '█' : '')).attr('opacity', qi > 0 ? o : 0); b?.attr('opacity', qi < .45 ? 0 : qi < .6 ? .3 * o : o); };
}

// ---------------------------------------------------------------- springs
/** Springs: POP overshoots (back-out), RISE is expo-out. Use with span(T, t0, len). */
export const POP = (x, s = 1.0) => { x = clamp(x); if (x <= 0) return 0; const c3 = s + 1; return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
export const RISE = x => { x = clamp(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };

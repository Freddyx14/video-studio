// The terminal data window shared by the phosphor diagrams (not a piece: the underscore keeps it out of piece ids).
// A 1000x1000 HUD screen: it opens from a bright line (CRT on) inside lime corner brackets, types a "> command_" line,
// types the title in heavy grotesque with the *key* word in glowing lime mono, draws its instrument in the body (meters,
// scopes, radars, ring gauges, logs, matrices) and signs off with a "// source" comment and a blinking status cell.
// A faint scan band keeps sweeping while it is on screen. With `clear: true` the window is a dark glass panel over
// footage. The screen is always dark, whatever `field` a storyboard names. All motion is set from seek(t).
import {C, F, stage, lines, rule, text, fit, wrap, measure, tone, brackets, typed, hash, span, glide, ease, clamp} from '../../kit.js';
export * from '../../kit.js';

export const X0 = 68, X1 = 932;

/** Arrival of a mark (quart-out) and of a label (cubic out). */
export const grow = (t, at, dur = .5) => glide(span(t, at, dur));
export const fade = (t, at, dur = .3) => ease(span(t, at, dur));
/** Flicker-on: 0 before `at`, then a few hard blinks, then 1. */
export const flick = (t, at, dur = .24) => { const q = span(t, at, dur); return q <= 0 ? 0 : q >= 1 ? 1 : q < .3 ? .9 : q < .5 ? .15 : q < .68 ? 1 : q < .82 ? .4 : 1; };
/** A square blink (on/off), for cursors and status cells. */
export const blink = (t, hz = 2) => (Math.floor(t * hz * 2) % 2 ? .15 : 1);
export const fmt = (v, p = {}) => `${p.prefix ?? ''}${Number(v).toLocaleString('en-US', {minimumFractionDigits: p.decimals ?? 0, maximumFractionDigits: p.decimals ?? 0})}${p.suffix ?? ''}`;
export const decimalsOf = (values, p = {}) => p.decimals ?? Math.min(2, Math.max(0, ...values.map(v => (String(v).split('.')[1] ?? '').length)));

/** Mono text, as written. */
export const mono = (parent, x, y, str, {size = 30, color = C.ink, anchor = 'start', weight = 500, track = 0, opacity = 1} = {}) =>
  text(parent, x, y, str, {font: F.mono, size, color, anchor, weight, track, opacity}).attr('xml:space', 'preserve').style('white-space', 'pre');
export const monoW = (str, size, weight = 500) => measure(String(str ?? ''), 100, {font: F.mono, weight}) * size / 100;
export const monoFit = (str, width, max, min = 24, weight = 500) => Math.max(min, Math.min(max, 100 * width / Math.max(1, measure(String(str ?? ''), 100, {font: F.mono, weight}))));
/** A string cut (with "..") to what fits `width` in mono at `size`. */
export function cut(str, width, size, weight = 500) { let s = String(str ?? ''); if (monoW(s, size, weight) <= width + .5) return s; while (s.length > 2 && monoW(s + '..', size, weight) > width) s = s.slice(0, -1); return s.trimEnd() + '..'; }
export const GLYPHS = '#%/<>=+*01$&';
/** A decoding readout: characters lock left to right as q goes 0..1, the rest flicker through glyphs. */
export const decode = (str, q, t, seed = 1) => [...String(str)].map((c, i, a) => c === ' ' || i < Math.floor(q * a.length + 1e-6) ? c : q <= 0 ? ' ' : GLYPHS[Math.floor(hash(i + seed * 17, Math.floor(t * 24)) * GLYPHS.length)]).join('');
/** Type a string into a mono node from `at`, with a block cursor while typing. */
export function typeIn(node, str, t, at, dur = .4) { const q = span(t, at, dur); node.text(q <= 0 ? '' : typed(str, q) + (q < 1 ? '█' : '')); return q; }

export const box = (parent, x, y, w, h, color, opacity = 1) => (parent.root ?? parent).append('rect').attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', Math.max(0, h)).attr('fill', color).attr('opacity', opacity);
export const frame = (parent, x, y, w, h, color = C.rule, width = 2) => (parent.root ?? parent).append('rect').attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', Math.max(0, h)).attr('fill', 'none').attr('stroke', color).attr('stroke-width', width);
export const dot = (parent, x, y, r, color) => (parent.root ?? parent).append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', color);
export const ring = (parent, x, y, r, color = C.rule, width = 2) => (parent.root ?? parent).append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', 'none').attr('stroke', color).attr('stroke-width', width);
export const stroke = (parent, d, color = C.rule, width = 2) => (parent.root ?? parent).append('path').attr('d', d).attr('fill', 'none').attr('stroke', color).attr('stroke-width', width);

/** A segmented meter. set(v 0..1, {color}) lights whole cells; the newest lit cell burns white while it moves. */
export function meter(parent, x, y, w, h, n, {gap = 5, vertical = false, color = C.crimson, off = C.fog} = {}) {
  const g = (parent.root ?? parent).append('g'), len = vertical ? h : w, c = (len - gap * (n - 1)) / n;
  const cells = Array.from({length: n}, (_, i) => box(g, vertical ? x : x + i * (c + gap), vertical ? y + h - (i + 1) * c - i * gap : y, vertical ? w : c, vertical ? c : h, off));
  return {g, cells, n, set(v, {color: col = color, moving = false} = {}) { const lit = v <= 0 ? 0 : Math.max(1, Math.round(clamp(v) * n)); cells.forEach((r, i) => r.attr('fill', i >= lit ? off : moving && i === lit - 1 ? C.ink : col)); return lit; }};
}
/** Radial tick marks. set(fn) -> fn(i, share) returns {color, opacity, out} per tick. */
export function ticks(parent, cx, cy, r0, r1, n, {width = 4, color = C.fog} = {}) {
  const g = (parent.root ?? parent).append('g'), at = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
  const seg = (i, out = 0) => { const a = (i + .5) / n * Math.PI * 2, p = at(a, r0), q = at(a, r1 + out); return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; };
  const nodes = Array.from({length: n}, (_, i) => stroke(g, seg(i), color, width));
  return {g, nodes, set(fn) { nodes.forEach((p, i) => { const s = fn(i, (i + .5) / n); p.attr('stroke', s.color ?? color).attr('opacity', s.opacity ?? 1).attr('d', seg(i, s.out ?? 0)); }); }};
}
/** A reticle that locks on a box: brackets close in from outside with a flicker. set(q) 0..1. */
export function reticle(parent, x, y, w, h, {color = C.crimson, width = 5, from = 46, len = 26} = {}) {
  const b = brackets(parent, x, y, w, h, {color, width, len});
  const self = {g: b.g, set(q) { const e = glide(q), d = (1 - e) * from; b.set(x - d, y - d, w + d * 2, h + d * 2); b.g.attr('opacity', q <= 0 ? 0 : q > .45 && q < .62 ? .2 : 1); return self; }};
  return self.set(0);
}

/** The window's command and source line for a chart that can read the project: real data says so, missing data is plainly illustrative. */
export function sourced(props, defaults, real, {unit, note = 'Counted from this video'} = {}) {
  if (real) return {...props, unit: props.unit === defaults.unit ? unit : props.unit, note: props.note === defaults.note ? note : props.note};
  return props.use === 'project' ? {...props, unit: defaults.unit, note: 'Illustrative data · no project given'} : props;
}

/**
 * The window. Returns {st, root, body (draw here), ink {fg, accent, sub, mute, faint, line, bg}, x0, x1, w, y0, y1,
 * T (when the instrument may start), seek(t)}. Call seek(t) first in the piece's seek.
 */
export function card(el, props = {}, {titleSize = 76} = {}) {
  const clear = Boolean(props.clear), field = ['stone', 'blush'].includes(props.field) ? props.field : 'paper', st = stage(el, {mode: 'card', field, clear});
  const ink = {fg: C.ink, accent: props.accent ? tone(props.accent) : C.crimson, sub: C.umber, mute: C.mute, faint: C.fog, line: C.rule, bg: clear ? C.night : st.field.bg};
  const screen = st.root.append('g');
  if (clear) box(screen, 24, 24, 952, 952, C.night, .9);
  const cid = st.uid('crt'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 24).attr('y', 24).attr('width', 952).attr('height', 952);
  const gid = st.uid('sweep'), gr = st.defs.append('linearGradient').attr('id', gid).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  [[0, 0], [1, .09]].forEach(([o, a]) => gr.append('stop').attr('offset', o).attr('stop-color', C.crimson).attr('stop-opacity', a));
  const band = box(screen.append('g').attr('clip-path', `url(#${cid})`), 24, 0, 952, 150, `url(#${gid})`);
  frame(screen, 24, 24, 952, 952, C.rule, 2); brackets(screen, 24, 24, 952, 952, {len: 48, width: 6});
  const W = X1 - X0, index = props.index === false ? '' : `[ ${props.index ?? '01'} ]`;
  const unit = props.unit ? String(props.unit).toLowerCase() : '', room = W - monoW(index, 28, 700) - 74, us = monoFit(unit, room, 30);
  if (unit) mono(screen, X0, 92, '>', {size: 30, weight: 700, color: ink.accent});
  const cmd = unit ? mono(screen, X0 + 36, 92, '', {size: us, color: ink.sub}) : null, shown = cut(unit, room, us);
  const page = index ? mono(screen, X1, 92, index, {size: 28, weight: 700, anchor: 'end', color: ink.accent}) : null;
  const top = rule(screen, X0, 118, X1, 118, {width: 2, color: C.rule});
  let size = Math.min(titleSize, fit(props.title ?? '', W - 30, titleSize)), arr = [props.title ?? ''];
  if (size < titleSize * .72) { size = titleSize * .74; arr = wrap(props.title, size, W - 30).slice(0, 2); size = Math.min(size, fit(arr, W - 30, size)); }
  const title = props.title ? lines(st, screen, arr, X0, 146, size, {color: ink.fg, accent: ink.accent}) : null;
  const noteText = props.note === false ? null : `// ${String(props.note ?? 'Illustrative data').toLowerCase()}`;
  const foot = noteText ? rule(screen, X0, 912, X1, 912, {width: 2, color: C.rule}) : null, ns = noteText ? monoFit(noteText, W - 50, 28) : 28;
  const note = noteText ? mono(screen, X0, 952, '', {size: ns, color: ink.mute}) : null, led = noteText ? box(screen, X1 - 18, 933, 18, 18, ink.accent, 0) : null;
  const body = screen.append('g');
  return {st, root: screen, body, ink, clear, x0: X0, x1: X1, w: W, y0: (title ? title.bottom : 126) + 22, y1: noteText ? 888 : 950, T: .26,
    seek(t) {
      const o = glide(span(t, 0, .26)), sy = Math.max(.008, o);
      screen.attr('transform', sy < 1 ? `translate(0 500) scale(1 ${sy.toFixed(4)}) translate(0 -500)` : null).attr('opacity', t <= 0 ? .6 : t > .15 && t < .19 ? .45 : 1);
      band.attr('y', ((t * 330) % 1250) - 160);
      if (cmd) typeIn(cmd, shown, t, .1, .35);
      page?.attr('opacity', flick(t, .2)); top.draw(grow(t, .06, .4)); foot?.draw(grow(t, .16, .45));
      title?.seek(t, .12, null, .14, .4);
      if (note) { typeIn(note, cut(noteText, W - 50, ns), t, .35, .4); led.attr('opacity', t > .75 ? blink(t, 1.2) : 0); }
    }};
}

// The object board shared by the newsprint diagrams (not a piece: the underscore keeps it out of piece ids).
// A 1000x1000 "signal press" board: a mono "// section" strip with a blinking red dot and a red index tab that
// springs in, the title in the heavy grotesque (ONE *key word* in red italic) building word by word, a body made of
// literal objects (tickets, receipts, notifications, stamps, toggles, app surfaces) and a mono source line.
// Everything arrives with the elastic POP, tilts, settles, and keeps breathing. With `clear: true` the board has no
// ground and the loose type wears the kit's halo. All motion is set from seek(t).
import {C, F, stage, lines, rule, text, fit, wrap, measure, tone, span, glide, ease, clamp, POP} from '../../kit.js';
export * from '../../kit.js';

export const X0 = 68, X1 = 932;

/** A value 0..1 on the quart glide (for things that fill, draw or count). */
export const grow = (t, at, dur = .5) => glide(span(t, at, dur));
export const fade = (t, at, dur = .25) => ease(span(t, at, dur));
/** The elastic arrival 0..1 (overshoots). */
export const pop = (t, at, dur = .42) => POP(span(t, at, dur));
/** A slow idle sway in -1..1, different for every seed. */
export const sway = (t, seed = 0, speed = 2.2) => Math.sin(t * speed + seed * 2.3);
/** Place a group: scale s and rotation r (deg) about (cx, cy), offset dx, dy, opacity o. */
export function put(node, cx, cy, {s = 1, r = 0, dx = 0, dy = 0, o = 1} = {}) {
  node.attr('transform', `translate(${(cx + dx).toFixed(1)} ${(cy + dy).toFixed(1)}) rotate(${r.toFixed(2)}) scale(${Math.max(0, s).toFixed(4)}) translate(${-cx} ${-cy})`).attr('opacity', clamp(o).toFixed(3));
  return node;
}
/** The standard entrance of an object centred at (cx, cy): springs up from small with a tilt that wobbles out. */
export function enter(node, t, at, cx, cy, {tilt = 7, dy = 60, dx = 0, from = .55, rest = 0, dur = .45, seed = 0} = {}) {
  const q = span(t, at, dur), e = POP(q);
  return put(node, cx, cy, {s: from + (1 - from) * e, r: rest + (1 - e) * (seed % 2 ? tilt : -tilt), dx: (1 - e) * dx, dy: (1 - e) * dy, o: q * 5});
}
export const fmt = (v, p = {}) => `${p.prefix ?? ''}${Number(v).toLocaleString('en-US', {minimumFractionDigits: p.decimals ?? 0, maximumFractionDigits: p.decimals ?? 0})}${p.suffix ?? ''}`;
export const decimalsOf = (values, p = {}) => p.decimals ?? Math.min(2, Math.max(0, ...values.map(v => (String(v).split('.')[1] ?? '').length)));

/** A heavy grotesque figure with tabular digits. */
export const num = (parent, x, y, str, {size = 100, weight = 900, anchor = 'start', color = C.ink, opacity = 1, track = -.02} = {}) =>
  text(parent, x, y, str, {font: F.grot, size, weight, track, anchor, color, opacity}).style('font-variant-numeric', 'lining-nums tabular-nums');
/** Mono figures and metrics, as written. */
export const fig = (parent, x, y, str, {size = 28, weight = 500, anchor = 'start', color = C.ink, opacity = 1, track = .02} = {}) =>
  text(parent, x, y, str, {font: F.mono, size, weight, track, anchor, color, opacity});
/** A name in the heavy grotesque, shrunk to `width` (not under 24 px), cut when it still does not fit. */
export function say(parent, x, y, str, width, {size = 40, weight = 800, anchor = 'start', color = C.ink, opacity = 1, min = 24} = {}) {
  let s = String(str ?? ''); const o = {font: F.grot, weight, track: -.01};
  const z = Math.max(min, Math.min(size, 100 * width / Math.max(1, measure(s, 100, o))));
  while (s.length > 3 && measure(s, z, o) > width) s = s.slice(0, -2).trimEnd() + '…';
  return text(parent, x, y, s, {...o, size: z, anchor, color, opacity});
}
export const rect = (parent, x, y, w, h, fill, r = 0, opacity = 1) => (parent.root ?? parent).append('rect').attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', Math.max(0, h)).attr('rx', r).attr('fill', fill).attr('opacity', opacity);
export const dot = (parent, x, y, r, fill) => (parent.root ?? parent).append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', fill);
export const path = (parent, d, {fill = 'none', stroke = null, width = 0, cap = 'round', dash = null, opacity = 1} = {}) =>
  (parent.root ?? parent).append('path').attr('d', d).attr('fill', fill).attr('stroke', stroke).attr('stroke-width', width).attr('stroke-linecap', cap).attr('stroke-linejoin', 'round').attr('stroke-dasharray', dash).attr('opacity', opacity);
/** An object with the soft shadow. */
export const slab = (st, parent, x, y, w, h, {fill = C.card, r = 28} = {}) => rect(parent, x, y, w, h, fill, r).attr('filter', st.url('lift'));
/** A ticket outline: rounded corners with a half-round notch in each side at height y + ny. */
export function ticketPath(x, y, w, h, {r = 14, n = 14, ny = h / 2} = {}) {
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + ny - n}A${n} ${n} 0 0 0 ${x + w} ${y + ny + n}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + ny + n}A${n} ${n} 0 0 0 ${x} ${y + ny - n}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}
/** A ticket with a notch in its top and bottom edge at x + nx (the tear line of a stub). */
export function stubPath(x, y, w, h, nx, {r = 16, n = 14} = {}) {
  return `M${x + r} ${y}H${x + nx - n}A${n} ${n} 0 0 0 ${x + nx + n} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + nx + n}A${n} ${n} 0 0 0 ${x + nx - n} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}
/** A till receipt: straight sides and a torn zigzag bottom. */
export function receiptPath(x, y, w, h, {tooth = 24, depth = 12} = {}) {
  const n = Math.max(2, Math.round(w / tooth)), s = w / n; let d = `M${x} ${y}H${x + w}V${y + h}`;
  for (let i = 0; i < n; i++) d += `l${-s / 2} ${depth}l${-s / 2} ${-depth}`;
  return d + 'Z';
}
/** A pill-shaped progress track with a fill: set(q 0..1). */
export function pill(parent, x, y, w, h, {color = C.crimson, track = C.stone} = {}) {
  rect(parent, x, y, w, h, track, h / 2);
  const bar = rect(parent, x, y, 0, h, color, h / 2);
  return {bar, set(q) { const v = w * clamp(q, 0, 1.08); bar.attr('width', v <= 0 ? 0 : Math.max(h, v)).attr('opacity', q > .001 ? 1 : 0); }};
}
/** A round-cornered chip with a mono word, centred on height y; x is its middle, start or end (anchor). */
export function chip(parent, x, y, str, {size = 26, fill = C.crimson, color = C.card, anchor = 'middle'} = {}) {
  const s = String(str ?? ''), w = measure(s, size, {font: F.mono, weight: 700, track: .04}) + size * 1.3, h = size * 1.75;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, g = (parent.root ?? parent).append('g');
  rect(g, x0, y - h / 2, w, h, fill, h / 2); fig(g, x0 + w / 2, y + size * .35, s, {size, weight: 700, anchor: 'middle', color, track: .04});
  return {g, w, h, x: x0, cx: x0 + w / 2, cy: y};
}
/** The words of a chart that can read the project: its own when it draws real data, illustrative when the project is missing. */
export function sourced(props, defaults, real, {unit, note = 'Counted from this video'} = {}) {
  if (real) return {...props, unit: props.unit === defaults.unit ? unit : props.unit, note: props.note === defaults.note ? note : props.note};
  return props.use === 'project' ? {...props, unit: defaults.unit, note: 'Illustrative data · no project given'} : props;
}

/**
 * The board. Returns {st, root, body (draw here), ink {fg, accent, hot, sub, bg, dark}, x0, x1, w, y0, y1 (body box),
 * T (when the body may start arriving), seek(t)}. Call seek(t) first in the piece's seek.
 */
export function card(el, props = {}, {titleSize = 80} = {}) {
  const clear = Boolean(props.clear), st = stage(el, {mode: 'card', field: props.field, clear}), f = st.field, root = st.root, W = X1 - X0;
  const ink = {fg: f.fg, accent: props.accent ? tone(props.accent) : f.accent, hot: props.accent ? tone(props.accent) : C.crimson, sub: clear ? f.fg : f.sub, bg: f.bg, dark: f.dark};
  const head = root.append('g'); if (clear) head.attr('filter', st.url(f.dark ? 'shade' : 'halo'));
  const index = props.index === false ? null : String(props.index ?? '01');
  const tab = index ? chip(head, X1, 78, `#${index}`, {anchor: 'end', size: 28, fill: ink.hot}) : null;
  let strip = null, live = null;
  if (props.unit) {
    const s = `// ${String(props.unit).toLowerCase()}`, room = W - (tab ? tab.w + 30 : 0) - 40, o = {font: F.mono, weight: 700, track: .02};
    const z = Math.max(24, Math.min(28, 100 * room / Math.max(1, measure(s, 100, o))));
    let str = s; while (str.length > 8 && measure(str, z, o) > room) str = str.slice(0, -2).trimEnd() + '…';
    live = dot(head, X0 + 9, 77, 9, ink.hot); strip = fig(head, X0 + 32, 87, str, {size: z, weight: 700, color: ink.fg});
  }
  const line = rule(head, X0, 116, X1, 116, {width: 3, color: ink.fg, opacity: .22});
  let size = Math.min(titleSize, fit(props.title ?? '', W, titleSize)), arr = [props.title ?? ''];
  if (props.title && size < titleSize * .82) { size = titleSize * .84; arr = wrap(props.title, size, W).slice(0, 2); size = Math.min(size, fit(arr, W, size)); }
  const title = props.title ? lines(st, head, arr, X0, 148, size, {color: ink.fg, accent: ink.accent}) : null;
  let note = null;
  if (props.note !== false) {
    note = root.append('g'); if (clear) note.attr('filter', st.url(f.dark ? 'shade' : 'halo'));
    const s = String(props.note ?? 'Illustrative data'), z = Math.max(24, Math.min(26, 100 * (W - 30) / Math.max(1, measure(s, 100, {font: F.mono, weight: 500, track: .02}))));
    rect(note, X0, 948, 14, 14, ink.hot, 3); fig(note, X0 + 30, 963, s, {size: z, color: ink.sub});
  }
  const body = root.append('g');
  return {st, root, body, ink, clear, x0: X0, x1: X1, w: W, y0: (title ? title.bottom : 130) + 28, y1: note ? 912 : 960, T: .16,
    seek(t) {
      line.draw(grow(t, 0, .4));
      strip?.attr('opacity', fade(t, .02)).attr('transform', `translate(${((1 - pop(t, .02)) * -70).toFixed(1)} 0)`);
      live?.attr('opacity', t < .3 || Math.floor(t * 2.4) % 2 === 0 ? 1 : .25).attr('r', 9 * pop(t, 0));
      if (tab) enter(tab.g, t, .12, tab.cx, tab.cy, {tilt: 22, rest: sway(t, 3, 2) * 2.5});
      title?.seek(t, .04, null, .1, .5);
      if (note) note.attr('opacity', fade(t, .3, .3)).attr('transform', `translate(${((1 - pop(t, .3)) * -50).toFixed(1)} 0)`);
    }};
}

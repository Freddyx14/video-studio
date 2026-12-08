import {C, M, stage, line, fit, measure, clamp, span, leave} from '../../kit.js';
import {pill, box, pop, underline, blink, wob} from './_np.js';

// A signal headline over footage: a red live pill, then each line slams in on its own cut-out paper slab, slightly
// askew, words springing one by one (the *marked* word in red italic serif), and a red marker swipes under the last.
// Props: kicker, lines, y (top), x, width, size (max), align (left|center), ground (paper|ink|none), folio,
// color (paper|ink: the type colour when ground is none), rule (false hides the marker swipe), shadow (soft drop shadow).
export const meta = {duration: 4, live: true};
export const defaults = {kicker: 'new signal', lines: ['One message,', 'a *finished* reel'], y: 250, x: M, width: 936, size: 140, align: 'left', ground: 'paper', folio: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), none = props.ground === 'none', dark = props.ground === 'ink' || (none && props.color === 'paper');
  if (props.shadow) st.root.style('filter', 'drop-shadow(0 3px 10px rgba(0,0,0,.55))');
  const x = props.x ?? M, w = props.width ?? 936, y = props.y ?? 250, mid = props.align === 'center', arr = [].concat(props.lines), pd = none ? 0 : 30;
  const size = fit(arr, w - pd * 2 - 26, props.size ?? 140), sh = size * 1.18, pitch = sh + 14, top = y + (props.kicker || props.folio ? 80 : 0);
  const rows = arr.map((s, i) => { const lw = measure(s, size), bw = lw + pd * 2, bx = mid ? x + (w - bw) / 2 : x + (i % 2 ? 26 : 0), by = top + i * pitch, g = st.root.append('g'), tilt = (i % 2 ? 1.1 : -1.3) * Math.min(1, 600 / bw);
    if (!none) box(st, g, bx, by, bw, sh, {fill: dark ? C.night : C.card, r: 22});
    const ln = line(st, g, s, bx + pd, by + sh * .74, size, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson, shadow: none ? (dark ? 'shade' : 'halo') : null});
    return {g, ln, cx: bx + bw / 2, cy: by + sh / 2, tilt, bx, bw, by}; });
  const last = rows.at(-1), swipe = props.rule === false || !last ? null : underline(st.root, last.bx + pd, Math.min(1000, last.bx + last.bw - pd), last.by + sh + 6, {width: 11});
  const kick = props.kicker ? pill(st, st.root, mid ? x + w / 2 : x, y, String(props.kicker).toLowerCase(), {size: 28, dot: true, anchor: mid ? 'middle' : 'start'}) : null;
  const fo = props.folio ? pill(st, st.root, x + w, y, String(props.folio), {size: 28, anchor: 'end', bg: C.night, fg: C.paper}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const q = leave(t, life, .32), sa = .2 + arr.length * .14;
    if (kick) { pop(kick.g, kick.cx, kick.cy, span(t, 0, .4), {out: q, tilt: -2 + wob(t, 0, .8), dx: -200, dy: 0}); kick.dot.attr('opacity', blink(t)); }
    if (fo) pop(fo.g, fo.cx, fo.cy, span(t, .15, .4), {out: q, tilt: 3 - wob(t, 2, .8)});
    rows.forEach((r, i) => { const at = .08 + i * .14; pop(r.g, r.cx, r.cy, span(t, at, .42), {out: clamp(q * 1.2 - i * .06), from: .5, rot: i % 2 ? 8 : -8, tilt: r.tilt + wob(t, i, .35), dy: 80}); r.ln.set(span(t, at + .06, .42)); });
    swipe?.draw(span(t, sa, .35) * (1 - clamp(q * 2)));
  }};
}

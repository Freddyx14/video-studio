import {C, stage, brackets, span, glide, leave} from '../../kit.js';
import {mono, shape, typeOn, flick, blink, clean} from './_hud.js';

// A viewfinder HUD: lime corner brackets fly in from outside and lock, tick rulers run along both sides with a
// scan marker travelling them, a cross mark sits top and bottom, and labels type into the corners.
// Props: inset, top, bottom, color, labels [tl, tr, bl, br], width.
export const meta = {duration: 5, live: true};
export const defaults = {inset: 44, top: 250, bottom: 1440, color: 'paper', labels: ['rec 01', 'auto', 'sys ok', 'edit'], width: 6};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), m = props.inset ?? 44, y0 = props.top ?? 250, y1 = props.bottom ?? 1440, x0 = m, x1 = 1080 - m, right = y1 > 1160 ? Math.min(x1 - 28, 945) : x1 - 28;
  const grp = st.root.append('g').style('filter', `drop-shadow(0 0 5px ${C.night})`);
  const br = brackets(grp, x0, y0, x1 - x0, y1 - y0, {len: 90, width: Math.max(4, props.width ?? 6)});
  let d = ''; const N = 48; for (let i = 0; i <= N; i++) { const yy = y0 + 120 + (y1 - y0 - 240) * i / N, l = i % 6 ? 10 : 22; d += `M${x0} ${yy.toFixed(1)}h${l}M${x1} ${yy.toFixed(1)}h${-l}`; }
  const cid = st.uid('rul'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', y0).attr('width', 1080);
  const ticks = shape(st.root.append('g').attr('clip-path', `url(#${cid})`), d, {stroke: C.ink, sw: 2}).attr('opacity', .65);
  const marks = [shape(grp, `M540 ${y0 - 14}v36M516 ${y0}h48`, {stroke: C.crimson, sw: 3}), shape(grp, `M540 ${y1 - 22}v36M516 ${y1}h48`, {stroke: C.crimson, sw: 3})];
  const run = [shape(grp, `M${x0 + 28} 0l18 -11v22z`, {fill: C.crimson}), shape(grp, `M${x1 - 28} 0l-18 -11v22z`, {fill: C.crimson})];
  const L = (props.labels ?? []).slice(0, 4), nodes = L.map((s, i) => !s ? null : {s: `${i === 0 ? '● ' : ''}${clean(s).toUpperCase()}`, n: mono(grp, i % 2 ? (i > 1 ? right : x1 - 28) : x0 + 28, i > 1 ? y1 - 28 : y0 + 52, '', {size: 28, anchor: i % 2 ? 'end' : 'start', color: i === 0 ? C.crimson : C.ink, weight: 700})});
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const a = glide(span(t, 0, .5)), q = leave(t, life, .3), o = -(1 - a) * m * .9 - q * m * .9;
    br.set(x0 + o, y0 + o, x1 - x0 - o * 2, y1 - y0 - o * 2); br.g.attr('opacity', flick(t, 0) * (1 - q));
    cr.attr('height', (y1 - y0) * glide(span(t, .1, .7)) * (1 - q)); ticks.attr('opacity', .65 * (1 - q));
    marks.forEach(k => k.attr('opacity', flick(t, .45) * (1 - q)));
    const yy = y0 + 120 + (y1 - y0 - 240) * (.5 - .5 * Math.cos(t * 1.3)); run.forEach(r => r.attr('transform', `translate(0 ${yy.toFixed(1)})`).attr('opacity', flick(t, .6) * (1 - q)));
    nodes.forEach((n, i) => n && typeOn(n.n, n.s, span(t, .35 + i * .1, .3)).attr('opacity', (i === 0 && t > 1 ? .55 + .45 * blink(t, 1) : 1) * (1 - q)));
  }};
}

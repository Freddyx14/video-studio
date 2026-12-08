import {C, stage, tape, hash, span, leave, clamp} from '../../kit.js';
import {pop, wob, mono, monoW, marker, strip, blink} from './_np.js';

// The footage taped down like a print: a wobbly marker line runs round the picture, four strips of tape slap onto the
// corners, and the corner labels are written on the tape. Runs for a whole section.
// Props: inset, top, bottom, color (paper|ink: the marker line), labels [tl, tr, bl, br], width.
export const meta = {duration: 5, live: true};
export const defaults = {inset: 44, top: 262, bottom: 1430, color: 'paper', labels: ['live', '', '', 'day 01'], width: 7};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), col = props.color === 'ink' ? C.ink : C.paper, m = props.inset ?? 44, y0 = props.top ?? 262, y1 = props.bottom ?? 1430, x0 = m, x1 = 1080 - m, xr = y1 > 1160 ? Math.min(x1, 1038) : x1;
  const side = (a, b, n, s) => Array.from({length: n}, (_, i) => { const u = i / n, k = (hash(i, s) - .5) * 10; return [+(a[0] + (b[0] - a[0]) * u + (a[1] === b[1] ? 0 : k)).toFixed(1), +(a[1] + (b[1] - a[1]) * u + (a[1] === b[1] ? k : 0)).toFixed(1)]; });
  const pts = [...side([x0, y0], [xr, y0], 8, 1), ...side([xr, y0], [xr, y1], 10, 2), ...side([xr, y1], [x0, y1], 8, 3), ...side([x0, y1], [x0, y0], 10, 4), [x0, y0], [x0 + 90, y0 - 6]];
  const grp = st.root.append('g'), ln = marker(grp.append('g').attr('filter', st.url(props.color === 'ink' ? 'halo' : 'shade')), pts, {color: col, width: props.width ?? 7});
  const L = props.labels ?? [], corners = [0, 1, 2, 3].map(i => {
    const right = i % 2, low = i > 1, s = strip(L[i] ?? ''), w = s ? monoW(s, 30, 700) + 96 : 150, h = 66;
    const cx = s ? (right ? (low ? 940 : 1050) - w / 2 : 30 + w / 2) : (right ? xr - 8 : x0 + 8), cy = low ? y1 : y0, rot = s ? (i === 1 || i === 2 ? 3 : -3) : (i === 1 || i === 2 ? 42 : -42), g = grp.append('g');
    tape(g, cx, cy, {w, h, rot: 0, color: C.blush, opacity: .95});
    let dot = null; if (s) { if (i === 0) dot = g.append('circle').attr('cx', cx - w / 2 + 30).attr('cy', cy).attr('r', 9).attr('fill', C.crimson); mono(g, cx + (i === 0 ? 12 : 0), cy + 10, s, {size: 30, weight: 700, color: C.ink, anchor: 'middle'}); }
    return {g, cx, cy, rot, dot};
  });
  const life = props.life ?? meta.duration;
  return {seek(t) { const q = leave(t, life, .3); ln.draw(span(t, 0, .8) * (1 - clamp(q * 1.2)));
    corners.forEach((c, i) => { pop(c.g, c.cx, c.cy, span(t, .1 + i * .1, .42), {out: q, from: 1.8, rot: i % 2 ? 20 : -20, dy: -30, tilt: c.rot + wob(t, i, .8), side: i % 2 ? 1 : -1}); c.dot?.attr('opacity', blink(t, 1)); }); }};
}

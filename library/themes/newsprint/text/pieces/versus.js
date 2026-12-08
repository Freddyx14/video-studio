import {C, F, M, stage, g, text, line, fit, capH, span, ease, POP} from '../../kit.js';
import {page, sc, outOf, box, spring, pill, surf} from './_local.js';

// A poll: two big option cards spring in from opposite sides, word A on top, word B (red italic) below, each with a
// note pill and radio dot; a round badge ('or' / 'vs') slams on the seam and the selection keeps hopping between them.
// Props: a, b, mark, aNote, bNote, labels (4), fields [upper, lower] card colours (paper, stone, blush, ink, wine).
export const meta = {duration: 4.5, live: true};
export const defaults = {a: 'Fast', b: 'Perfect', mark: 'or', aNote: 'Ships today', bNote: 'Ships someday', labels: ['pick one', 'poll open', '', ''], fields: ['paper', 'ink'], field: null};

export function mount(el, props = defaults) {
  const fa = surf(props.fields?.[0] ?? 'paper'); let fb = surf(props.fields?.[1] ?? 'ink'); if (fb.name === fa.name) fb = surf(fa.dark ? 'paper' : 'ink');
  const st = stage(el, {field: props.field ?? 'paper'}), {W, sq} = st, w = W - 2 * M, out = outOf(props), lift = st.url('lift'), pg = page(st, props.labels);
  const gap = sq ? 28 : 56, ch = (pg.h - (sq ? 110 : 200) - gap) / 2, mid = pg.mid + 6;
  const a = sc(props.a).replace(/\*/g, ''), b = `*${sc(props.b).replace(/\*/g, '')}*`, size = Math.min(fit([a, b], w - 130, 270), ch * .44);
  const make = (str, note, f, y, i) => {
    const grp = g(st), cy = y + ch / 2; box(grp, M, y, w, ch, {fill: f.bg, r: 52, shadow: lift});
    const ring = box(grp, M + 8, y + 8, w - 16, ch - 16, {fill: 'none', r: 45, stroke: f.dark ? C.card : C.crimson, sw: 9});
    const ln = line(st, grp, str, W / 2, cy + capH(size) / 2 + (i ? -20 : 22), size, {anchor: 'middle', color: f.fg, accent: f.accent});
    if (note) pill(grp, M + 48, i ? y + ch - 70 : y + 70, note, {size: 28, h: 62, anchor: 'start', fill: f.dark ? C.card : C.night, color: f.dark ? C.ink : C.card, maxW: w - 220});
    const rx = W - M - 70, ry = i ? y + ch - 70 : y + 70; grp.append('circle').attr('cx', rx).attr('cy', ry).attr('r', 28).attr('fill', 'none').attr('stroke', f.fg).attr('stroke-width', 5); const dot = grp.append('circle').attr('cx', rx).attr('cy', ry).attr('r', 0).attr('fill', f.accent);
    return {grp, ln, ring, dot, cy, go: spring(grp, {cx: W / 2, cy, at: i ? .4 : 0, dx: i ? 700 : -700, dy: 0, from: .8, rot: i ? 12 : -12, tilt: i ? 1.4 : -1.4, bob: 0})};
  };
  const A = make(a, props.aNote, fa, mid - gap / 2 - ch, 0), B = make(b, props.bNote, fb, mid + gap / 2, 1);
  const seal = g(st), r = sq ? 66 : 92, mk = sc(props.mark ?? '', false).toUpperCase();
  seal.append('circle').attr('r', r).attr('fill', C.crimson).attr('stroke', C.card).attr('stroke-width', 10).attr('filter', lift);
  const mo = {font: F.grot, weight: 900}, ms = Math.min(r * .95, fit(mk || ' ', r * 1.35, 200, mo)); text(seal, 0, ms * .35, mk, {...mo, size: ms, color: C.card, anchor: 'middle'});
  return {seek(t) {
    pg.seek(t, 0, out); A.go(t, out); B.go(t, out == null ? null : out + .05); A.ln.set(span(t, .12, .45), 0); B.ln.set(span(t, .55, .45), 0);
    const sel = t < 1.5 ? -1 : Math.floor((t - 1.5) / .75) % 2, since = t < 1.5 ? 0 : (t - 1.5) % .75;
    [A, B].forEach((c, i) => { const on = i === sel, k = on ? 1 + .025 * POP(span(since, 0, .4)) : 1; c.ring.attr('opacity', on ? 1 : 0); c.dot.attr('r', on ? 17 * POP(span(since, 0, .35)) : 0); if (t > 1.1 && (out == null || t < out)) c.grp.attr('transform', `translate(${W / 2} ${c.cy}) rotate(${((i ? 1.4 : -1.4) + Math.sin(t * 2 + i * 3) * .35).toFixed(2)}) scale(${k.toFixed(4)}) translate(${-W / 2} ${-c.cy})`); });
    const q = span(t, .95, .4), bq = out == null ? 0 : span(t, out, .25);
    seal.attr('transform', `translate(${W / 2 - bq * 1400} ${mid}) rotate(${(-6 + (1 - POP(q)) * 40 + Math.sin(t * 3) * 5).toFixed(2)}) scale(${(1 + (1 - ease(q)) * 1.6).toFixed(3)})`).attr('opacity', Math.min(1, q * 4) * (1 - bq));
  }};
}

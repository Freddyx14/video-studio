import {C, F, M, stage, g, text, line, chip, brackets, fit, pad, span, glide} from '../../kit.js';
import {page, sc, fade, outOf, typer, ticks, segments, crt, dim, lit} from './_local.js';

// A launch sequence: a segmented dial drains once per beat while each count switches on and collapses to a line, a row
// of cells keeps the place; on the last beat the dial lights whole, a reticle snaps in and the `go` word is typed in
// lime mono. Props: from, go, label, note, labels (4), field. The beats divide the piece's time evenly.
export const meta = {duration: 4};
export const defaults = {from: 3, go: 'Go', label: 'starting in', note: 'hold still', labels: ['sequence', 'armed', 'uplink', 't-minus'], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), n = Math.max(1, Math.min(9, Math.round(props.from ?? 3))), life = props.life ?? meta.duration, beat = life / (n + 1), out = outOf(props);
  const lh = props.label ? (sq ? 90 : 140) : 0, ch = sq ? 100 : 170, nh = props.note ? 60 : 0, R = Math.min(w / 2 - 30, (pg.h - 130 - lh - ch - nh) / 2), cx = W / 2, top = pg.mid - (lh + 2 * R + ch + nh) / 2, cy = top + lh + R;
  const lab = props.label ? chip(st, st.root, cx, top + 40, props.label, {size: sq ? 32 : 40, color: C.ink}) : null;
  const dial = g(st), tk = ticks(dial, cx, cy, R * .82, R, 60, {width: 11, ...lit(st)});
  const spin = dial.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R * .72).attr('fill', 'none').attr('stroke', C.mute).attr('stroke-width', 2).attr('stroke-dasharray', '40 22');
  const no = {font: F.grot, weight: 900}, S = R * 1.05, nums = Array.from({length: n}, (_, i) => line(st, dial, String(n - i), cx, cy + S * .36, S, {...no, anchor: 'middle'}));
  const gw = `*${sc(props.go ?? '').replace(/\*/g, '')}*`, gs = Math.min(R * .6, fit(gw, R * 1.1, 600)), go = line(st, dial, gw, cx, cy + gs * .32, gs, {anchor: 'middle'}), ret = brackets(dial, 0, 0, 10, 10, {len: 40, width: 7, color: st.accent});
  const sw = Math.min(w, n * 120), cl = cy + R + (sq ? 30 : 60), cells = segments(st.root, cx - sw / 2, cl, sw, 18, n, {gap: 14, ...lit(st)}), cw = (sw - 14 * (n - 1)) / n;
  const marks = Array.from({length: n}, (_, i) => text(st.root, cx - sw / 2 + i * (cw + 14) + cw / 2, cl + 58, pad(n - i), {font: F.mono, size: 28, anchor: 'middle', color: C.mute}));
  const note = props.note ? typer(st.root, cx, cl + (sq ? 100 : 128), `// ${props.note}`, {size: 28, color: dim(st), anchor: 'middle'}) : null;
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3), live = t >= n * beat, k = Math.min(n - 1, Math.floor(t / beat)), f = span(t, k * beat, beat * .92);
    pg.seek(t, 0, out); lab?.set(span(t, .1, .3)); if (q > 0) lab?.g.attr('opacity', fade(t, -1, out));
    crt(dial, cx, cy, q);
    tk.set(live ? glide(span(t, n * beat, .3)) : 1 - Math.floor(f * 60) / 60); spin.attr('transform', `rotate(${(t * (live ? 90 : 30)).toFixed(1)} ${cx} ${cy})`);
    nums.forEach((d, i) => d.set(span(t, i * beat + (i ? 0 : .12), .2), span(t, (i + 1) * beat - .16, .16)));
    go.set(span(t, n * beat, .3));
    const a = glide(span(t, n * beat, .35)), bw = R * 1.3 + (1 - a) * R * .7, bh = gs * 1.5 + (1 - a) * R * .9; ret.set(cx - bw / 2, cy - bh / 2, bw, bh); ret.g.attr('opacity', live ? 1 : 0);
    cells.set(live ? 1 : (k + 1) / n); cells.g.attr('opacity', fade(t, .15, out)); marks.forEach((m, i) => m.attr('fill', i === k && !live ? st.fg : i <= k ? st.accent : C.mute).attr('opacity', fade(t, .15 + i * .05, out)));
    note?.seek(t, .35, out);
  }};
}

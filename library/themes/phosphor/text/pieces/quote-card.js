import {C, F, M, stage, text, lines, card, fit, up, span, glide, ease, hash} from '../../kit.js';
import {page, sc, fitWrap, fade, outOf, typer, dim} from './_local.js';

// An incoming transmission: a voice waveform jumps in a scope window while the message is typed under it (one *marked*
// word in lime mono) beside a lime signal gutter; then the sender's record opens: from / meta.
// Props: quote, by, role, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {quote: 'Done beats *perfect* every single time', by: 'note to self', role: 'pinned since day one', labels: ['inbox', '1 new', 'channel open', 'rx'], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props);
  const sh = sq ? 150 : 270, gap = sq ? 40 : 76, rows = [['from', props.by], ['meta', props.role]].filter(r => r[1]), ah = rows.length ? rows.length * 54 + 44 : 0, lead = 1.18;
  const {size, lines: ls} = fitWrap(sc(props.quote), w - 54, sq ? 110 : 140, 8, {}, {maxH: pg.h - 110 - sh - 2 * gap - ah, leading: lead});
  const bh = ls.length * size * lead, top = pg.mid - (sh + gap + bh + gap + ah) / 2;
  const scope = card(st, st.root, {field: st.field.name, x: M, y: top, w, h: sh});
  const head = typer(scope.body, M + 30, top + 46, '[ RX ] incoming message', {size: 28, color: st.accent, weight: 700});
  const n = 56, bw = (w - 60) / n, cy = top + 44 + (sh - 44) / 2, amp = (sh - 104) / 2;
  const bars = Array.from({length: n}, (_, i) => scope.body.append('rect').attr('x', M + 30 + i * bw).attr('width', bw * .55).attr('fill', st.accent));
  const qy = top + sh + gap, gutter = st.root.append('path').attr('stroke', st.accent).attr('stroke-width', 8).attr('fill', 'none').attr('stroke-dasharray', '22 8');
  const hd = lines(st, st.root, ls, M + 54, qy, size, {leading: lead});
  const at = .55, gp = .34, end = at + ls.length * gp + .2, ry = qy + bh + gap;
  const rec = rows.length ? card(st, st.root, {field: st.field.name, x: M, y: ry, w, h: ah, chrome: false}) : null;
  const vo = {font: F.mono, weight: 500, track: .04};
  const rt = rows.map(([k, v], i) => { const y = ry + 58 + i * 54; return {k: text(rec.body, M + 34, y, `${k}:`, {font: F.mono, size: 28, color: C.mute}),
    v: typer(rec.body, M + 160, y, up(v), {size: Math.min(i ? 28 : 34, fit(up(v), w - 200, 34, vo)), color: i ? dim(st) : st.fg, track: .04})}; });
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3); pg.seek(t, 0, out); scope.set({a: span(t, .08, .4), b: q}); head.seek(t, .3);
    const live = ease(span(t, .35, .3)) * (1 - .72 * ease(span(t, end, .45))), tk = t * 11, k = Math.floor(tk), f = tk - k;
    bars.forEach((b, i) => { const v = hash(i, k) * (1 - f) + hash(i, k + 1) * f, env = .25 + .75 * Math.sin(Math.PI * (i + .5) / n), hh = 4 + 2 * amp * v * env * live + 8 * Math.max(0, Math.sin(t * 5 - i * .4)) * (1 - live);
      b.attr('y', cy - hh / 2).attr('height', hh); });
    gutter.attr('d', `M${M + 6} ${qy}V${qy + bh * glide(span(t, at, ls.length * gp + .2))}`).attr('opacity', fade(t, at, out));
    hd.seek(t, at, out, gp, .42);
    rec?.set({a: span(t, end, .35), b: q}); rt.forEach((r, i) => { r.k.attr('opacity', fade(t, end + .2 + i * .15)); r.v.seek(t, end + .3 + i * .2, null, 50); });
  }};
}

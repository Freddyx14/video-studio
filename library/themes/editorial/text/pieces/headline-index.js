import {F, C, M, stage, line, lines, label, rule, eyebrow, fit, capH, wrap, span, glide} from '../../kit.js';
import {page, scAll, fade, gone, outOf} from './_local.js';
await Promise.all(['400 20px "Playfair Display"', '500 20px "DM Mono"', '500 20px "Inter Tight"'].map(f => document.fonts.load(f).catch(() => {})));

// An index card: a huge mono numeral, a hairline, the Playfair headline (one *marked* word in foil italic), then two
// columns split by hairlines, each a mono label and a short line. Props: numeral, eyebrow, lines, columns [[label, text], [label, text]], field.
export const meta = {duration: 5.5, live: true};
export const defaults = {numeral: '03', eyebrow: 'The index', lines: ['Three things', 'worth *keeping*'], columns: [['Part one', 'What changes first, and why it matters'], ['Part two', 'What stays the same all along']], field: 'wine'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field ?? 'wine'}), {W, sq} = st, w = W - 2 * M, out = outOf(props), pg = page(st, []), arr = scAll(props.lines), n = arr.length, lead = 1.0;
  const po = {font: F.play, weight: 400}, mo = {font: F.mono, weight: 500}, num = String(props.numeral ?? ''), cols = (props.columns ?? []).slice(0, 2), cw = (W - 2 * M) / 2 - 56, TS = 28;
  const cl = cols.map(([lab, tx]) => wrap(String(tx ?? ''), TS, cw, {font: F.sans, weight: 500})), maxL = Math.max(1, ...cl.map(l => l.length)), colH = 28 + 20 + maxL * TS * 1.4 + 44;
  const fixed = 40 + 50 + 30 + 56 + 50 + colH + 30, avail = pg.h - fixed - 80;
  const ns = num ? Math.min(sq ? 300 : 400, avail * .32 / .72) : 0, nH = num ? capH(ns, mo) : 0;
  const size = Math.min(fit(arr, w, sq ? 120 : 150, po), (avail - nH) / (n * lead + .1)), bh = capH(size, po) + (n - 1) * size * lead + size * .24, total = fixed + nH + bh, top = pg.top + (pg.h - total) * .4;
  const eb = props.eyebrow ? eyebrow(st.root, M, top + 28, props.eyebrow, {size: 28, color: C.rose}) : null;
  const ny = top + 40 + 50 + nH, nl = num ? line(st, st.root, num, M - ns * .04, ny, ns, {...mo, color: C.rose}) : null, hy = ny + 30, rr = rule(st.root, M, hy, W - M, hy, {color: st.fg, width: 2});
  const hd = lines(st, st.root, arr, M, hy + 56, size, {...po, leading: lead}), cy = hd.bottom + 50, cb = cy + colH;
  const vs = [M, W / 2, W - M].map(x => rule(st.root, x, cy, x, cb, {color: C.line, width: 1.5})), hr = rule(st.root, M, cb, W - M, cb, {color: C.line, width: 1.5});
  const cn = cols.map(([lab], i) => { const x = i ? W / 2 + 28 : M + 28, g = st.root.append('g'); const a = label(g, x, cy + 20 + 28, lab, {font: F.mono, weight: 500, track: .06, size: 28, color: C.rose}), b = label(g, x, cy + 20 + 28 + 20 + TS, cl[i].join('\n'), {size: TS, weight: 500, track: 0, caps: false, color: st.fg, leading: 1.4}); return [a, b]; });
  const gap = .32, tN = .5, tR = tN + .7, tH = tR + .35, tC = tH + n * gap + .3;
  return {seek(t) {
    const q = gone(t, out);
    eb?.seek(span(t, .15, .6) * (1 - q));
    nl?.set(span(t, tN, .8), out == null ? 0 : span(t, out, .25));
    rr.range(q, glide(span(t, tR, .6)));
    hd.seek(t, tH, out, gap, .7);
    vs.forEach((v, i) => v.range(q, glide(span(t, tC + i * .15, .6)))); hr.range(q, glide(span(t, tC, .6)));
    cn.forEach(([a, b], i) => { a.attr('opacity', fade(t, tC + .4 + i * .3, out)); b.attr('opacity', fade(t, tC + .55 + i * .3, out)); });
  }};
}

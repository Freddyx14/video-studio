import {F, C, M, stage, line, lines, label, eyebrow, ornament, fit, capH, span, glide} from '../../kit.js';
import {page, scAll, fade, gone, outOf} from './_local.js';
await Promise.all(['500 20px "Fraunces"', '600 20px "Fraunces"', '400 20px "Fraunces Italic"'].map(f => document.fonts.load(f).catch(() => {})));

// A soft optical serif (Fraunces) card, left aligned: a big foil numeral, the headline under it (one *marked* word in
// soft italic foil), an ornament and a note. Props: numeral, eyebrow, lines, note, field.
export const meta = {duration: 5.5, live: true};
export const defaults = {numeral: '07', eyebrow: 'Chapter seven', lines: ['A softer way', 'to *begin*'], note: 'Small steps, in order', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field ?? 'ink'}), {W, sq} = st, w = W - 2 * M, out = outOf(props), pg = page(st, []), arr = scAll(props.lines), n = arr.length, lead = 1.04;
  const so = {font: F.soft, italicFont: F.softItalic, weight: 500}, no = {font: F.soft, weight: 600}, num = String(props.numeral ?? '');
  const fixed = 40 + 56 + 56 + 44 + 50 + 58 + 30, avail = pg.h - fixed - 100;
  const ns = num ? fit(num, w, sq ? 330 : 440, no) : 0, nH = num ? capH(ns, no) : 0;
  const size = Math.min(fit(arr, w, sq ? 130 : 170, so), (avail - nH) / (n * lead + .1)), bh = capH(size, so) + (n - 1) * size * lead + size * .24, total = fixed + nH + bh, top = pg.top + (pg.h - total) * .42;
  const eb = props.eyebrow ? eyebrow(st.root, M, top + 28, props.eyebrow, {size: 28, color: C.rose}) : null;
  const ny = top + 40 + 56 + nH, nl = num ? line(st, st.root, `*${num}*`, M, ny, ns, {font: F.soft, italicFont: F.soft, weight: 600}) : null;
  const hd = lines(st, st.root, arr, M, ny + 56, size, {...so, leading: lead}), oy = hd.bottom + 50;
  const orn = ornament(st.root, M, oy, 220, {color: st.accent}), note = props.note ? label(st.root, M, oy + 58, props.note, {size: 28, color: C.rose, weight: 500}) : null;
  const gap = .32, tN = .6, tH = tN + .9, tO = tH + n * gap + .3;
  return {seek(t) {
    const q = gone(t, out);
    eb?.seek(span(t, .15, .6) * (1 - q));
    nl?.set(span(t, tN, .8), out == null ? 0 : span(t, out, .25));
    hd.seek(t, tH, out, gap, .7);
    orn.draw(glide(span(t, tO, .6)) * (1 - q));
    note?.attr('opacity', fade(t, tO + .3, out));
  }};
}

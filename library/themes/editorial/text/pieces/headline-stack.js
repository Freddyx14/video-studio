import {F, C, M, stage, line, label, folio, eyebrow, ornament, fit, capH, span, glide} from '../../kit.js';
import {page, scAll, fade, gone, outOf} from './_local.js';

// Giant stacked words in alternating sizes, set flush right, the last word the foil italic payoff. Eyebrow at the left,
// ornament and note under the stack. Props: lines (one word per line), eyebrow, note, folio, field.
export const meta = {duration: 5.5, live: true};
export const defaults = {lines: ['Less', 'noise,', 'more', '*signal*'], eyebrow: 'The quiet issue', note: 'Four rules for a calmer feed', folio: 'No. 07', field: 'wine'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field ?? 'wine'}), {W, sq} = st, w = W - 2 * M, out = outOf(props), pg = page(st, []), arr = scAll(props.lines).slice(0, 5);
  if (!arr.some(s => s.includes('*'))) arr[arr.length - 1] = `*${arr[arr.length - 1]}*`;
  const bases = arr.map((s, i) => (i === arr.length - 1 ? 360 : i % 2 ? 210 : 320) * (sq ? .8 : 1)), GAP = 38;
  let sz = arr.map((s, i) => fit(s, w, bases[i]));
  const fixed = 40 + 70 + 56 + 50 + 30 + 60, hOf = k => sz.reduce((a, s, i) => a + capH(s * k) + (i ? GAP : 0), 0), k = Math.min(1, (pg.h - fixed) / hOf(1));
  sz = sz.map(s => s * k);
  const total = hOf(1) + fixed, top = pg.top + (pg.h - total) * .4;
  const eb = props.eyebrow ? eyebrow(st.root, M, top + 28, props.eyebrow, {size: 28, color: C.rose}) : null;
  let y = top + 40 + 70; const rows = arr.map((s, i) => { y += capH(sz[i]); const r = line(st, st.root, s, W - M, y, sz[i], {anchor: 'end', color: st.fg}); y += GAP; return r; });
  const oy = y - GAP + 56 + sz[sz.length - 1] * .3, orn = ornament(st.root, W - M, oy, 220, {color: st.accent, anchor: 'end'});
  const note = props.note ? label(st.root, W - M, oy + 56, props.note, {size: 28, color: C.rose, weight: 500, anchor: 'end'}) : null, fo = props.folio ? folio(st.root, M, oy + 56, props.folio, {size: 28, color: C.rose}) : null;
  const gap = .32, tE = .2, tR = .7, tO = tR + arr.length * gap + .3;
  return {seek(t) {
    const q = gone(t, out);
    eb?.seek(span(t, tE, .6) * (1 - q));
    rows.forEach((r, i) => r.set(span(t, tR + i * gap, .6), out == null ? 0 : span(t, out + i * .03, .25)));
    orn.draw(glide(span(t, tO, .6)) * (1 - q));
    note?.attr('opacity', fade(t, tO + .3, out)); fo?.attr('opacity', fade(t, tO + .3, out));
  }};
}

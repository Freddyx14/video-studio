import {C, F, stage, label, lines, ornament, span, glide} from '../../kit.js';
import {page, sc, fitWrap, fade, gone, outOf} from './_local.js';

// These faces are not in the theme's preloaded list: load them before the piece measures text.
await Promise.all([document.fonts.load('400 20px "Playfair Display"').catch(() => {})]);

// A centred pull quote: an ornament above, the quote in Playfair centred and rising line by line (one *marked* word in
// italic foil), an ornament below and the attribution in small tracked capitals. Props: quote, by, role, field.
export const meta = {duration: 6, live: true};
export const defaults = {quote: 'Done beats *perfect* every single time', by: 'Note to self', role: 'Pinned since day one', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W} = st, pg = page(st, []), out = outOf(props), sub = st.field.dark ? C.rose : C.umber, w = W - 2 * 88;
  const ah = (props.by ? 60 : 0) + (props.role ? 46 : 0), {size, lines: ls} = fitWrap(sc(props.quote), w, 112, 7, {font: F.play, italicFont: F.italic}, {maxH: pg.h - 330 - ah});
  const bh = 22 + 70 + ls.length * size * 1.1 + 70 + ah, top = pg.mid - bh / 2;
  const o1 = ornament(st.root, W / 2, top + 11, 260, {color: st.accent, anchor: 'middle'});
  const hd = lines(st, st.root, ls, W / 2, top + 22 + 70, size, {anchor: 'middle', font: F.play, italicFont: F.italic, leading: 1.1});
  const ry = hd.bottom + 70, o2 = ornament(st.root, W / 2, ry, 260, {color: st.accent, anchor: 'middle'});
  const by = props.by ? label(st.root, W / 2, ry + 76, props.by, {size: 28, color: st.fg, anchor: 'middle', track: .3}) : null;
  const role = props.role ? label(st.root, W / 2, ry + 76 + 46, props.role, {size: 28, color: sub, weight: 500, anchor: 'middle', track: .3}) : null;
  const t0 = 1.0, end = t0 + ls.length * .3;
  return {seek(t) {
    const o = gone(t, out);
    o1.draw(glide(span(t, .2, .7)) * (1 - o)); hd.seek(t, t0, out, .3, .6);
    o2.draw(glide(span(t, end + .1, .7)) * (1 - o)); by?.attr('opacity', fade(t, end + .6, out)); role?.attr('opacity', fade(t, end + .9, out));
  }};
}

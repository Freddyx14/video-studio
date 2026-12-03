import {C, F, stage, text, label, lines, rule, span, glide} from '../../kit.js';
import {page, sc, fitWrap, fade, gone, outOf} from './_local.js';

// These faces are not in the theme's preloaded list: load them before the piece measures text.
await Promise.all([document.fonts.load('400 20px "Fraunces"').catch(() => {}), document.fonts.load('600 20px "Fraunces"').catch(() => {}), document.fonts.load('400 20px "Fraunces Italic"').catch(() => {})]);

// A margin quote: a tall gold rule runs down the left, the opening quotation mark hangs in the margin outside the text
// block, the quote is Fraunces rising line by line (one *marked* word in italic Fraunces). Props: quote, by, role, field.
export const meta = {duration: 6, live: true};
export const defaults = {quote: 'Done beats *perfect* every single time', by: 'Note to self', role: 'Pinned since day one', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W} = st, pg = page(st, []), out = outOf(props), sub = st.field.dark ? C.rose : C.umber;
  const rx = 84, tx = rx + 96, w = W - 72 - tx, ah = (props.by ? 56 : 0) + (props.role ? 46 : 0), o = {font: F.soft, italicFont: F.softItalic};
  const {size, lines: ls} = fitWrap(sc(props.quote), w, 112, 8, o, {maxH: pg.h - 280 - ah});
  const bh = ls.length * size * 1.08 + 70 + ah, top = pg.mid - bh / 2;
  const hd = lines(st, st.root, ls, tx, top, size, {...o, leading: 1.08}), ry = hd.bottom + 50;
  const by = props.by ? label(st.root, tx, ry + 30, props.by, {size: 30, color: st.fg}) : null;
  const role = props.role ? label(st.root, tx, ry + 30 + 46, props.role, {size: 28, color: sub, weight: 500}) : null;
  const bottom = ry + 30 + (props.role ? 46 : 0) + 24, vr = rule(st.root, rx, top - 10, rx, bottom, {color: st.accent, width: 5});
  const qs = size * 1.5, qm = text(st.root, tx - 14, top + hd.cap + qs * .32, '“', {font: F.soft, weight: 600, size: qs, color: st.accent, anchor: 'end'});
  const t0 = 1.0;
  return {seek(t) {
    const q = glide(span(t, .15, 1.0)), n = gone(t, out);
    vr.range(n, q); qm.attr('opacity', fade(t, .6, out)).attr('transform', `translate(${((1 - glide(span(t, .6, .6))) * 24).toFixed(1)} 0)`);
    hd.seek(t, t0, out, .3, .6); by?.attr('opacity', fade(t, t0 + ls.length * .3 + .5, out)); role?.attr('opacity', fade(t, t0 + ls.length * .3 + .8, out));
  }};
}

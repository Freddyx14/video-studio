import {C, F, stage, label, lines, line, ornament, fit, wrap, foil, capH, span, glide} from '../../kit.js';
import {page, fade, gone, outOf} from './_local.js';

// These faces are not in the theme's preloaded list: load them before the piece measures text.
await Promise.all([document.fonts.load('400 20px "Instrument Serif Italic"').catch(() => {})]);

// A spotlight quote: the one *payoff* word enlarged huge in gold foil italic, the rest of the quote small above and below
// it. Mark the word with asterisks. Props: quote, by, field.
export const meta = {duration: 6, live: true};
export const defaults = {quote: 'Done beats *perfect* every single time', by: 'Note to self', field: 'wine'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W} = st, pg = page(st, []), out = outOf(props), w = W - 2 * 80, sm = {font: F.head};
  const m = String(props.quote).match(/^(.*?)\*([^*]+)\*(.*)$/s) ?? [0, '', String(props.quote), ''], pre = m[1].trim(), word = m[2].trim(), post = m[3].trim();
  const big = fit([`*${word}*`], w, 380, {font: F.italic, italicFont: F.italic}), bigH = big * 1.04;
  const ss = 72, fp = pre ? wrap(pre, ss, w, sm) : [], fq = post ? wrap(post, ss, w, sm) : [], lh = ss * 1.22;
  const bh = fp.length * lh + (fp.length ? 36 : 0) + bigH + (fq.length ? 36 : 0) + fq.length * lh + (props.by ? 120 : 0), top = pg.mid - bh / 2;
  let y = top;
  const a = lines(st, st.root, fp, W / 2, y, ss, {...sm, anchor: 'middle', leading: 1.22}); y += fp.length * lh + (fp.length ? 36 : 0);
  const b = line(st, st.root, `*${word}*`, W / 2, y + capH(big, {font: F.italic}), big, {anchor: 'middle', accent: C.accent});
  b.g.selectAll('text').attr('fill', foil(st)); y += bigH + (fq.length ? 36 : 0);
  const c = lines(st, st.root, fq, W / 2, y, ss, {...sm, anchor: 'middle', leading: 1.22}); y += fq.length * lh + 50;
  const orn = props.by ? ornament(st.root, W / 2, y, 220, {color: st.accent, anchor: 'middle'}) : null;
  const by = props.by ? label(st.root, W / 2, y + 66, props.by, {size: 28, color: st.fg, anchor: 'middle', track: .3}) : null;
  const t1 = .9, t2 = t1 + (fp.length ? fp.length * .3 + .2 : 0), t3 = t2 + 1.3, t4 = t3 + (fq.length ? fq.length * .3 + .3 : 0);
  return {seek(t) {
    a.seek(t, t1, out, .3, .6); b.set(span(t, t2, .9), out == null ? 0 : span(t, out, .25)); c.seek(t, t3, out, .3, .6);
    orn?.draw(glide(span(t, t4, .6)) * (1 - gone(t, out))); by?.attr('opacity', fade(t, t4 + .4, out));
  }};
}

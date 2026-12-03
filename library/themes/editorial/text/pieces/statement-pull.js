import {C, F, M, stage, line, label, eyebrow, ornament, capH, measure, runs, span, glide} from '../../kit.js';
import {page, sc, mark, fitWrap, fade, gone, outOf} from './_local.js';

await Promise.all([400, 500].map(wt => document.fonts.load(`${wt} 20px "Newsreader"`).catch(() => {})).concat(document.fonts.load('400 20px "Newsreader Italic"').catch(() => {})));
// An opinion pull: the sentence in huge Newsreader, one word at a time, stepped like a cover line; the payoff word
// (*marked*, or named in `emphasis`) lands last in gold foil italic. Props: statement, emphasis, tag, foot, labels (4), field.
export const meta = {duration: 6, live: true};
export const defaults = {statement: 'Nobody remembers the plan, only the *launch*', emphasis: [], tag: 'The pull', labels: ['', '', '', ''], foot: 'Said out loud', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .8 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), dark = st.field.dark;
  const acc = dark ? C.accent : C.wine, o = {font: F.news, weight: 500, italicFont: F.newsItalic}, LEAD = .98;
  const th = props.tag ? 76 : 0, fh = props.foot ? 110 : 40, str = mark(sc(props.statement), props.emphasis);
  const {size, lines: ls} = fitWrap(str, w - 64, sq ? 170 : 236, 6, o, {maxH: pg.h - 120 * u - th - fh, leading: LEAD, min: 80});
  const cap = capH(size, o), pitch = size * LEAD, sp = measure(' ', size, o), bodyH = cap + (ls.length - 1) * pitch + size * .3, top = pg.mid - (th + bodyH + 60 + fh) / 2 + 10, y0 = top + th;
  const tag = props.tag ? eyebrow(st.root, M, top + 30, props.tag, {size: 28, color: acc}) : null;
  // every word is its own rising line; lines step to the right alternately
  const words = [];
  ls.forEach((ln, i) => {
    let x = M + (i % 2 ? Math.max(0, Math.min(64, w - measure(ln, size, o))) : 0); const base = y0 + cap + i * pitch;
    runs(ln).forEach(r => r.text.split(/\s+/).filter(Boolean).forEach(wd => {
      const s = r.italic ? `*${wd}*` : wd;
      words.push({it: r.italic, node: line(st, st.root, s, x, base, size, {...o, color: st.fg, accent: dark ? null : C.wine})}); x += measure(s, size, o) + sp;
    }));
  });
  const ey = y0 + bodyH + 36, orn = ornament(st.root, M, ey, 220, {color: acc});
  const foot = props.foot ? label(st.root, M, ey + 62, props.foot, {size: 28, color: dark ? C.rose : C.umber, weight: 500}) : null;
  const t0 = .55, gap = .32, at = k => t0 + k * gap + (words[k]?.it ? .2 : 0), end = at(words.length - 1) + .5;
  return {seek(t) {
    const go = 1 - gone(t, out);
    pg.seek(t, 0, out); tag?.seek(span(t, .15, .6) * go);
    words.forEach((wd, k) => wd.node.set(span(t, at(k), .5), out == null ? 0 : span(t, out + k * .02, .25)));
    orn.draw(glide(span(t, end, .6)) * go); foot?.attr('opacity', fade(t, end + .3, out));
  }};
}

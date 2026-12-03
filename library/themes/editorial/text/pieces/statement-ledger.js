import {C, F, M, stage, line, label, folio, rule, eyebrow, fit, capH, measure, pad, span, glide} from '../../kit.js';
import {page, fade, gone, outOf} from './_local.js';

// An opinion as an index: numbered lines, each under a hairline that draws, a mono folio at the left (and an optional
// page ref at the right). One word may be *marked* for the gold italic. Props: items (3-6 lines), refs, tag, foot, labels (4), field.
export const meta = {duration: 6, live: true};
export const defaults = {items: ['Ideas are cheap', 'Shipping is the work', 'Feedback is the *edge*', 'Done beats perfect'], refs: [], tag: 'The short index', labels: ['', '', '', ''], foot: 'Four things to remember', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .8 : 1, pg = page(st, props.labels), out = outOf(props), dark = st.field.dark;
  const items = [].concat(props.items?.length ? props.items : defaults.items).map(String).slice(0, 6), n = items.length, refs = [].concat(props.refs ?? []);
  const acc = dark ? C.accent : C.wine, sub = dark ? C.rose : C.umber, ruleC = dark ? C.line : C.umber, xt = M + 124, wt = W - M - xt - (refs.length ? 150 : 0);
  const th = props.tag ? 76 : 0, fh = props.foot ? 96 : 40, avail = pg.h - 120 * u - th - fh;
  let size = fit(items, wt, sq ? 96 : 112); size = Math.min(size, (avail / n - 52) / 1.0);
  const cap = capH(size, {}), pitch = cap + 74, total = n * pitch, top = pg.mid - (th + total + fh) / 2 + 10, y0 = top + th;
  const tag = props.tag ? eyebrow(st.root, M, top + 30, props.tag, {size: 28, color: acc}) : null;
  const rows = items.map((s, i) => {
    const ry = y0 + i * pitch, base = ry + 34 + cap;
    return {rule: rule(st.root, M, ry, W - M, ry, {color: ruleC, width: 2}), fo: folio(st.root, M, base, pad(i + 1), {size: 32, color: acc}),
      tx: line(st, st.root, s, xt, base, size, {color: st.fg, accent: dark ? null : C.wine}),
      rf: refs[i] ? folio(st.root, W - M, base, String(refs[i]), {size: 30, color: sub, anchor: 'end'}) : null};
  });
  const last = rule(st.root, M, y0 + total, W - M, y0 + total, {color: ruleC, width: 2});
  const foot = props.foot ? label(st.root, M, y0 + total + 62, props.foot, {size: 28, color: sub, weight: 500}) : null, gap = .5, t0 = .5;
  return {seek(t) {
    const go = 1 - gone(t, out);
    pg.seek(t, 0, out); tag?.seek(span(t, .15, .6) * go);
    rows.forEach((r, i) => { const at = t0 + i * gap, b = out == null ? 0 : span(t, out + i * .03, .25);
      r.rule.draw(glide(span(t, at, .5)) * go); r.fo.attr('opacity', fade(t, at + .12, out)); r.tx.set(span(t, at + .2, .5), b); r.rf?.attr('opacity', fade(t, at + .35, out)); });
    const e = t0 + n * gap; last.draw(glide(span(t, e, .5)) * go); foot?.attr('opacity', fade(t, e + .3, out));
  }};
}

import {C, F, M, stage, lines, label, text, eyebrow, ornament, foil, capH, measure, runs, span, glide} from '../../kit.js';
import {page, sc, mark, fitWrap, fade, gone, outOf} from './_local.js';

// An opinion page, marker pen: the sentence rises in cream serif, then a gold marker sweeps behind the key phrase
// (*marked*, or named in `emphasis`) and the phrase turns deep merlot on the gold. Props: statement, emphasis, tag, foot, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {statement: 'Good ideas get better *the moment you ship them*', emphasis: [], tag: 'The opinion', labels: ['', '', '', ''], foot: 'Said out loud', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .8 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), dark = st.field.dark;
  const th = props.tag ? 76 : 0, fh = props.foot ? 110 : 40, acc = dark ? C.accent : C.wine, str = mark(sc(props.statement), props.emphasis), LEAD = 1.16;
  const {size, lines: ls} = fitWrap(str, w * .95, sq ? 138 : 164, 7, {}, {maxH: pg.h - 150 * u - th - fh, leading: LEAD});
  const cap = capH(size, {font: F.head}), pitch = size * LEAD, bodyH = cap + (ls.length - 1) * pitch + size * .3;
  const top = pg.mid - (th + bodyH + 60 + fh) / 2 + 10, y0 = top + th;
  const tag = props.tag ? eyebrow(st.root, M, top + 30, props.tag, {size: 28, color: acc}) : null;
  // the marker sits behind the type: draw it first
  const back = st.root.append('g'), marks = [];
  ls.forEach((ln, i) => {
    const rs = runs(ln), plain = rs.map(r => r.text).join(''), base = y0 + cap + i * pitch; let pre = '';
    rs.forEach(r => {
      if (r.italic) {
        const x0 = M + measure(pre, size, {font: F.head}) - size * .12, wd = measure(r.text, size, {font: F.head}) + size * .24, ry = base - cap - size * .1, rh = cap + size * .34;
        const cid = st.uid('mk'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x0).attr('y', ry - 4).attr('height', rh + 8).attr('width', 0);
        const bar = back.append('rect').attr('x', x0).attr('y', ry).attr('height', rh).attr('width', 0).attr('rx', 12).attr('fill', foil(st));
        marks.push({x0, wd, cr, cid, bar, plain, base});
      }
      pre += r.text;
    });
  });
  const hd = lines(st, st.root, ls.map(l => runs(l).map(r => r.text).join('')), M, y0, size, {leading: LEAD});
  // the same line again in deep merlot, clipped to what the marker has covered so far
  const over = marks.map(m => text(st.root, M, m.base, m.plain, {font: F.head, size, color: C.deep}).attr('clip-path', `url(#${m.cid})`).style('white-space', 'pre'));
  const ey = y0 + bodyH + 34, orn = ornament(st.root, M, ey, 220, {color: acc});
  const foot = props.foot ? label(st.root, M, ey + 62, props.foot, {size: 28, color: dark ? C.rose : C.umber, weight: 500}) : null;
  const t0 = .45 + ls.length * .28 + .35;
  return {seek(t) {
    const go = 1 - gone(t, out);
    pg.seek(t, 0, out); tag?.seek(span(t, .15, .6) * go); hd.seek(t, .45, out, .28);
    marks.forEach((m, k) => { const q = glide(span(t, t0 + k * .3, .65)), wd = m.wd * q; m.bar.attr('width', wd); m.cr.attr('width', wd); over[k].attr('opacity', go); });
    back.attr('opacity', go);
    const after = t0 + marks.length * .3 + .5;
    orn.draw(glide(span(t, after, .6)) * go); foot?.attr('opacity', fade(t, after + .3, out));
  }};
}

import {C, F, M, stage, text, lines, card, fit, pad, span, glide} from '../../kit.js';
import {page, sc, mark, fitWrap, fade, outOf, blink, typer, segments, slug, lit} from './_local.js';

// An editor window: a file tab (tag), line numbers down a gutter, the sentence typed line by line with the word that
// matters in glowing lime mono, a cursor left blinking at the end, then the foot line returned as the command's result
// under a segmented bar. Props: statement, emphasis, tag, foot, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {statement: 'Good ideas get better the moment you *ship* them', emphasis: [], tag: 'note 07', labels: ['editor', 'unsaved', 'utf-8', 'autosave'], foot: 'ship it, then fix it', field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props);
  const fh = props.foot ? (sq ? 120 : 190) : 20, gut = 108, str = mark(sc(props.statement), props.emphasis), lead = 1.2;
  const {size, lines: ls} = fitWrap(str, w - gut - 50, sq ? 112 : 140, 8, {}, {maxH: pg.h - 130 - fh - 160, leading: lead});
  const bh = ls.length * size * lead, wh = bh + 160, top = pg.mid - (wh + fh) / 2;
  const win = card(st, st.root, {field: st.field.name, x: M, y: top, w, h: wh});
  win.body.append('path').attr('d', `M${M} ${top + 70}H${W - M}M${M + gut - 22} ${top + 70}V${top + wh}`).attr('stroke', C.rule).attr('stroke-width', 2).attr('fill', 'none');
  const tab = typer(win.body, M + 30, top + 46, `${slug(props.tag) || 'note'}.txt`, {size: 28, color: st.accent, weight: 700});
  const y0 = top + 106, hot = win.body.append('rect').attr('x', M + 4).attr('width', w - 8).attr('fill', st.fg);
  const hd = lines(st, win.body, ls, M + gut + 8, y0, size, {leading: lead}); hot.attr('height', hd.pitch);
  const nums = ls.map((_, i) => text(win.body, M + gut - 44, y0 + hd.cap + i * hd.pitch, pad(i + 1), {font: F.mono, size: 28, color: C.mute, anchor: 'end'}));
  const last = hd.rows.at(-1), cur = win.body.append('rect').attr('x', Math.min(W - M - 30, last.x0 + last.w + size * .1)).attr('y', y0 + hd.cap + (ls.length - 1) * hd.pitch - size * .74).attr('width', size * .26).attr('height', size * .84).attr('fill', st.accent);
  const fy = top + wh + (sq ? 56 : 82), bar = props.foot ? segments(st.root, M, fy - 30, w, 12, 32, lit(st)) : null;
  const foot = props.foot ? typer(st.root, M, fy + 38, `> ${props.foot}`, {size: Math.min(34, fit(`> ${props.foot}`, w, 34, {font: F.mono, weight: 500, track: .02})), color: st.fg}) : null;
  const at = .55, gap = .34, end = at + ls.length * gap + .2;
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3); pg.seek(t, 0, out);
    win.set({a: span(t, .1, .4), b: q}); tab.seek(t, .35, null, 40); hd.seek(t, at, out, gap, .42);
    const k = Math.max(0, Math.min(ls.length - 1, Math.floor((t - at) / gap)));
    hot.attr('y', y0 + k * hd.pitch - size * .06).attr('opacity', t > at ? .06 : 0);
    nums.forEach((nn, i) => nn.attr('opacity', fade(t, .35 + i * .05)).attr('fill', i === k && t > at ? st.accent : C.mute));
    cur.attr('opacity', t > end ? blink(t) : 0);
    bar?.set(glide(span(t, .5, end - .3))); bar?.g.attr('opacity', fade(t, .4, out)); foot?.seek(t, end + .1, out, 40);
  }};
}

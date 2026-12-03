import {C, F, M, stage, line, label, text, rule, eyebrow, ornament, foil, capH, measure, wrap, span, glide} from '../../kit.js';
import {page, sc, fitWrap, fade, gone, outOf} from './_local.js';

await Promise.all([400, 500].map(wt => document.fonts.load(`${wt} 20px "Newsreader"`).catch(() => {})).concat(document.fonts.load('400 20px "Newsreader Italic"').catch(() => {})));
// An opinion page as a magazine spread: eyebrow, headline, an italic running deck, then the argument in two columns
// under a hairline, the first letter a gold foil drop cap. Props: statement (headline), deck, body, tag, foot, labels (4), field.
export const meta = {duration: 6, live: true};
export const defaults = {
  statement: 'Ship it before it feels ready', deck: 'The draft you are embarrassed by teaches more than the perfect one you never share.',
  body: 'Most ideas die in a drawer. They are polished and rehearsed, waiting for a moment that never comes, while the version that went out on Tuesday has already taught its maker three things. Speed is not carelessness. It is the cheapest way to find out what is true.',
  tag: 'The opinion page', labels: ['', '', '', ''], foot: 'Continued on the next page', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .8 : 1, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), dark = st.field.dark;
  const acc = dark ? C.accent : C.wine, sub = dark ? C.rose : C.umber, ruleC = dark ? C.line : C.fog;
  const bs = sq ? 34 : 38, bo = {font: F.news, weight: 400}, pitch = bs * 1.38, gut = 60, colW = (w - gut) / 2, ds = sq ? 34 : 40, deckLs = props.deck ? wrap(props.deck, ds, w, {font: F.newsItalic}) : [];
  // the body: first letter becomes the drop cap (3 lines tall); the first three lines make room for it
  const body = String(props.body ?? '').trim(), cap = body[0] ?? '', words = body.slice(1).split(/\s+/).filter(Boolean);
  const ratio = capH(100, {font: F.head}) / 100, dsize = (2 * pitch + capH(bs, bo)) / ratio, dw = measure(cap, dsize, {font: F.head}) + 16, flow = [];
  let cur = '';
  for (const wd of words) { const lim = colW - (flow.length < 3 ? dw : 0), next = cur ? `${cur} ${wd}` : wd; if (cur && measure(next, bs, bo) > lim) { flow.push(cur); cur = wd; } else cur = next; }
  if (cur) flow.push(cur);
  const n1 = Math.max(3, Math.ceil(flow.length / 2)), cols = [flow.slice(0, n1), flow.slice(n1)], bodyH = capH(bs, bo) + (n1 - 1) * pitch + bs * .3;
  // everything above the body, measured to fit the page
  const th = props.tag ? 76 : 0, fh = props.foot ? 96 : 30, deckH = deckLs.length ? deckLs.length * ds * 1.3 + 40 : 0, gap = 48;
  const {size, lines: hl} = fitWrap(props.statement ? sc(props.statement) : '', w, sq ? 112 : 140, 3, {}, {maxH: pg.h - th - fh - deckH - bodyH - 2 * gap - 60, leading: 1.04});
  const top = pg.mid - (th + hl.length * size * 1.04 + 24 + deckH + gap + bodyH + fh) / 2 + 6;
  const tag = props.tag ? eyebrow(st.root, M, top + 30, props.tag, {size: 28, color: acc}) : null;
  const hd = lines2(st, hl, M, top + th, size), hb = hd.bottom;
  const deck = deckLs.map((s, i) => line(st, st.root, s, M, hb + 30 + ds + i * ds * 1.3, ds, {font: F.newsItalic, color: sub}));
  const by = hb + 24 + deckH + gap - 24, bTop = by + 4, orn = ornament(st.root, M, by - 14, 220, {color: acc});
  const mid = M + colW + gut / 2, vr = rule(st.root, mid, bTop + 6, mid, bTop + bodyH + 6, {color: ruleC, width: 2});
  const base0 = bTop + capH(bs, bo) + 10;
  const dc = text(st.root, M - 4, base0 + 2 * pitch, cap, {font: F.head, size: dsize, color: acc}).attr('fill', dark ? foil(st) : C.wine);
  const rows = cols.map((c, ci) => c.map((s, i) => line(st, st.root, s, ci ? M + colW + gut : M + (i < 3 ? dw : 0), base0 + i * pitch, bs, {...bo, color: st.fg})));
  const foot = props.foot ? label(st.root, M, bTop + bodyH + 62, props.foot, {size: 28, color: sub, weight: 500}) : null;
  const T = {tag: .15, hd: .4, orn: .4 + hl.length * .26 + .15, deck: .4 + hl.length * .26 + .45}; T.dc = T.deck + .4; T.c1 = T.dc + .35; T.c2 = T.c1 + .75; T.foot = T.c2 + .75;
  return {seek(t) {
    const go = 1 - gone(t, out), outAt = i => out == null ? 0 : span(t, out + i * .03, .25);
    pg.seek(t, 0, out); tag?.seek(span(t, T.tag, .6) * go); hd.seek(t, T.hd, out, .26);
    orn.draw(glide(span(t, T.orn, .6)) * go); deck.forEach((r, i) => r.set(span(t, T.deck + i * .12, .5), outAt(i)));
    const q = glide(span(t, T.dc, .6)); dc.attr('opacity', q * go).attr('transform', `translate(0 ${((1 - q) * 36).toFixed(1)})`);
    vr.draw(glide(span(t, T.c1 - .1, .8)) * go);
    rows.forEach((c, ci) => c.forEach((r, i) => r.set(span(t, (ci ? T.c2 : T.c1) + i * .1, .5), outAt(i))));
    foot?.attr('opacity', fade(t, T.foot, out));
  }};
}
// headline rows rise one after another (own tiny helper so the headline keeps the theme's leading)
function lines2(st, arr, x, y, size) {
  const cap = capH(size, {}), pitch = size * 1.04, rows = arr.map((s, i) => line(st, st.root, s, x, y + cap + i * pitch, size));
  return {bottom: y + cap + (arr.length - 1) * pitch + size * .22, seek(t, at, out, gap) { rows.forEach((r, i) => r.set(span(t, at + i * gap, .5), out == null ? 0 : span(t, out + i * .03, .25))); }};
}

import {C, F, M, stage, g, text, lines, letters, card, chip, fit, up, span, glide} from '../../kit.js';
import {page, scAll, fade, outOf, typer, segments, slug, dim, lit} from './_local.js';

// A boot screen: a program window opens from a line and its name (masthead) decodes out of block glyphs, a boot log
// types underneath, then the headline is typed huge behind a block cursor (the *marked* word in lime mono), a
// segmented loader counts to 100 and the note locks on as a [ STATUS ] chip.
// Props: masthead, lines, kicker, note, labels [bar left, bar right, foot left, foot right], foot, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {masthead: 'Nightrun', lines: ['Ship it', '*tonight*'], kicker: 'new session', note: '3 modules loaded', labels: ['boot', 'v2.6', 'host online', 'ready'], foot: '', field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, arr = scAll(props.lines), L = [].concat(props.labels ?? []), ft = [].concat(props.foot ?? []).filter(Boolean);
  const pg = page(st, [L[0], L[1], L[2] || ft[0], L[3] || ft[1]]), out = outOf(props);
  const mo = {font: F.mono, weight: 700, track: .08}, mast = up(props.masthead ?? ''), ms = mast ? fit(mast, w - 120, sq ? 84 : 112, mo) : 0;
  const hh = mast ? (sq ? 150 : 216) : 0, logH = sq ? 0 : 200, kh = props.kicker ? 70 : 0, loadH = sq ? 90 : 130, nh = props.note ? (sq ? 80 : 120) : 0, lead = 1.14;
  const room = pg.h - 120 - hh - logH - kh - loadH - nh, size = Math.min(fit(arr, w - 40, sq ? 170 : 236), room / (arr.length * lead));
  const bh = arr.length * size * lead, total = hh + logH + kh + bh + loadH + nh, top = pg.mid - total / 2;
  const win = mast ? card(st, st.root, {field: st.field.name, x: M, y: top, w, h: hh - 34}) : null;
  const mh = mast ? letters(win.body, mast, W / 2, top + (hh - 34) / 2 + ms * .4, ms, {...mo, color: st.fg}) : null;
  const log = sq ? [] : [`> iniciar ${slug(props.masthead) || 'session'}`, '  montar módulos ....... ok', '  enlazar señal ........ ok'].map((s, i) => typer(st.root, M, top + hh + 34 + i * 48, s, {size: 30, color: i ? dim(st) : st.fg}));
  const ky = top + hh + logH, kick = props.kicker ? typer(st.root, M, ky + 30, `$ ${props.kicker}`, {size: 34, color: st.accent, weight: 700}) : null;
  const hd = lines(st, st.root, arr, M, ky + kh + 8, size, {leading: lead});
  const ly = ky + kh + bh + (sq ? 36 : 56), loader = g(st), bar = segments(loader, M, ly, w - 150, 34, 24, lit(st)), pct = text(loader, W - M, ly + 30, '', {font: F.mono, weight: 700, size: 34, anchor: 'end', color: st.fg});
  const nt = props.note ? chip(st, st.root, W / 2, ly + loadH + (sq ? 0 : 16), props.note, {size: fit(`[ ${up(props.note)} ]`, w - 80, sq ? 30 : 38, {font: F.mono, weight: 700, track: .04})}) : null;
  const done = .9 + arr.length * .35;
  return {seek(t) {
    pg.seek(t, 0, out);
    win?.set({a: span(t, .05, .4), b: out == null ? 0 : span(t, out, .3)}); mh?.seek(t, {at: .25, step: .06, dur: .3, out});
    log.forEach((l, i) => l.seek(t, .3 + i * .25, out, 70)); kick?.seek(t, .6, out, 40);
    hd.seek(t, .75, out, .35, .45);
    const p = glide(span(t, .5, done)); bar.set(p); pct.text(`${Math.round(p * 100)}%`); loader.attr('opacity', fade(t, .45, out));
    nt?.set(span(t, done + .15, .3)); if (out != null && t > out) nt?.g.attr('opacity', fade(t, -1, out));
  }};
}

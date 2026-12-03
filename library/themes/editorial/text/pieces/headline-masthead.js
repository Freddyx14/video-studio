import {F, C, M, stage, lines, letters, label, rule, eyebrow, ornament, fit, capH, up, span, glide} from '../../kit.js';
import {page, scAll, fade, gone, outOf} from './_local.js';
await Promise.all(['600 20px "Bodoni Moda"'].map(f => document.fonts.load(f).catch(() => {})));

// A centred masthead card: eyebrow, the masthead in Bodoni capitals fading up letter by letter, a double rule, the headline
// centred (one *marked* word in foil italic), an ornament and a note. Cream on merlot. Props: masthead, eyebrow, lines, note, field.
export const meta = {duration: 5.5, live: true};
export const defaults = {masthead: 'The Edit', eyebrow: 'Issue no. 07', lines: ['Why quiet', '*wins*'], note: 'A short film in three parts', field: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field ?? 'ink'}), {W, sq} = st, w = W - 2 * M, cx = W / 2, out = outOf(props), pg = page(st, []), arr = scAll(props.lines), n = arr.length, lead = .98;
  const mo = {font: F.serif, weight: 600, track: .06}, mast = up(props.masthead ?? ''), ms = mast ? fit(mast, w, sq ? 120 : 150, mo) : 0, mH = mast ? capH(ms, mo) : 0;
  const fixed = 40 + 56 + mH + 40 + 14 + 64 + 40 + 50 + 58 + 30, avail = pg.h - fixed - 100;
  const size = Math.min(fit(arr, w, sq ? 200 : 280), avail / (n * lead + .1)), bh = capH(size) + (n - 1) * size * lead + size * .24, total = fixed + bh, top = pg.top + (pg.h - total) * .45;
  const eb = props.eyebrow ? eyebrow(st.root, cx, top + 28, props.eyebrow, {size: 28, color: C.rose, anchor: 'middle'}) : null;
  const my = top + 40 + 56 + mH, mh = mast ? letters(st.root, mast, cx, my, ms, {...mo, color: st.fg}) : null, ry = my + 40;
  const r1 = rule(st.root, M, ry, W - M, ry, {color: st.fg, width: 3}), r2 = rule(st.root, M, ry + 14, W - M, ry + 14, {color: st.fg, width: 1.5});
  const hd = lines(st, st.root, arr, cx, ry + 14 + 64, size, {leading: lead, anchor: 'middle'}), oy = hd.bottom + 50;
  const orn = ornament(st.root, cx, oy, 220, {color: st.accent, anchor: 'middle'}), note = props.note ? label(st.root, cx, oy + 58, props.note, {size: 28, color: C.rose, weight: 500, anchor: 'middle'}) : null;
  const tM = .7 + (mh ? mh.inLen(.07, .34) : 0), gap = .3, tH = tM + .8, tO = tH + n * gap + .3;
  return {seek(t) {
    const q = gone(t, out);
    eb?.seek(span(t, .2, .6) * (1 - q));
    mh?.seek(t, {at: .7, step: .07, dur: .34, out});
    r1.range(q, glide(span(t, tM, .6))); r2.range(q, glide(span(t, tM + .3, .6)));
    hd.seek(t, tH, out, gap);
    orn.draw(glide(span(t, tO, .6)) * (1 - q));
    note?.attr('opacity', fade(t, tO + .3, out));
  }};
}

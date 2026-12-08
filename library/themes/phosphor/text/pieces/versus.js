import {C, F, M, stage, g, text, line, card, fit, fieldOf, up, span, glide} from '../../kit.js';
import {page, sc, fade, outOf, typer, trace, segments, crt, lit} from './_local.js';

// Two scope channels: channel one opens with word A over a slow wave, channel two with word B in mono over a square
// wave, on its own ground; between them a diamond reticle locks on with "or" / "vs" and two segmented meters run in
// from the sides. Props: a, b, mark, aNote, bNote, labels (4), fields [upper, lower] (paper, stone, blush, ink, wine).
export const meta = {duration: 4.5, live: true};
export const defaults = {a: 'Fast', b: 'Perfect', mark: 'or', aNote: 'ships today', bNote: 'ships someday', labels: ['compare', '2 channels', 'pick one', 'live'], fields: ['paper', 'wine'], field: null};

export function mount(el, props = defaults) {
  const fa = fieldOf(props.field ?? props.fields?.[0] ?? 'paper'); let fb = fieldOf(props.fields?.[1] ?? 'wine'); if (fb.name === fa.name) fb = fieldOf(fa.dark ? 'paper' : 'wine');
  const st = stage(el, {field: fa.name}), {W, sq} = st, w = W - 2 * M, out = outOf(props), pg = page(st, props.labels);
  const mid = sq ? 150 : 250, ph = (pg.h - (sq ? 100 : 150) - mid) / 2, top = pg.mid - ph - mid / 2, y2 = pg.mid + mid / 2;
  const a = sc(props.a).replace(/\*/g, ''), b = `*${sc(props.b).replace(/\*/g, '')}*`, size = Math.min(fit([a, b], w - 110, 270), ph * .4);
  const channel = (y, f, n, note, word, kind) => {
    const cd = card(st, st.root, {x: M, y, w, h: ph, field: f.name}), lime = f.name === 'wine', fg = cd.f.fg, acc = lime ? C.paper : cd.f.accent, no = {font: F.mono, weight: 500, track: .02};
    const hd = typer(cd.body, M + 32, y + 48, `ch${n}`, {size: 28, color: acc, weight: 700}), nt = note ? typer(cd.body, M + 120, y + 48, `> ${note}`, {size: Math.min(28, fit(`> ${note}`, w - 230, 28, no)), color: fg}) : null;
    const wd = line(st, cd.body, word, W / 2, y + ph * .56, size, {anchor: 'middle', color: fg, accent: acc});
    if (lime || f.name === 'ink') wd.g.selectAll('text').attr('filter', null);
    const wy = y + ph * .8; let d = ''; for (let x = M + 60; x < W - M - 20; x += 60) d += `M${x} ${wy - ph * .11}v${ph * .22}`;
    cd.body.append('path').attr('d', d + `M${M + 24} ${wy}H${W - M - 24}`).attr('stroke', fg).attr('stroke-opacity', .16).attr('stroke-width', 2).attr('fill', 'none');
    const wave = cd.body.append('path').attr('fill', 'none').attr('stroke', acc).attr('stroke-width', 5);
    return (t, at, q) => { cd.set({a: span(t, at, .4), b: q}); hd.seek(t, at + .2); nt?.seek(t, at + .35); wd.set(span(t, at + .25, .45), q);
      wave.attr('d', trace(M + 24, wy, w - 48, ph * .085, {q: glide(span(t, at + .35, .7)), phase: t * (kind === 'square' ? .5 : .8), kind})).attr('opacity', fade(t, at + .35)); };
  };
  const A = channel(top, fa, 1, props.aNote, a, 'sine'), B = channel(y2, fb, 2, props.bNote, b, 'square');
  const cy = pg.mid, r = mid * .4, seam = g(st), sw = W / 2 - M - r - 34;
  const m1 = segments(seam, M, cy - 12, sw, 24, 12, lit(st)), m2 = segments(seam.append('g').attr('transform', `translate(${W} 0) scale(-1 1)`), M, cy - 12, sw, 24, 12, lit(st));
  const dia = seam.append('g'), diamond = dia.append('rect').attr('x', -r * .72).attr('y', -r * .72).attr('width', r * 1.44).attr('height', r * 1.44).attr('fill', C.night).attr('stroke', C.crimson).attr('stroke-width', 4);
  const mk = up(props.mark ?? ''), ms = Math.min(r * .8, fit(mk, r * 1.25, 120, {font: F.mono, weight: 700}));
  text(dia, 0, ms * .36, mk, {font: F.mono, weight: 700, size: ms, color: C.ink, anchor: 'middle'});
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3), k = glide(span(t, 1.15, .45)); pg.seek(t, 0, out);
    A(t, .1, q); B(t, .75, q);
    crt(seam, W / 2, cy, q); if (q <= 0) seam.attr('opacity', fade(t, .8));
    const jit = Math.floor(t * 6) % 3, p = glide(span(t, .8, .6)); m1.set(p * (1 - jit / 12)); m2.set(p * (1 - ((jit + 1) % 3) / 12));
    dia.attr('transform', `translate(${W / 2} ${cy}) scale(${(1 + (1 - k) * .8).toFixed(3)})`).attr('opacity', fade(t, 1.15)); diamond.attr('transform', `rotate(${(45 + (1 - k) * 135).toFixed(1)})`);
  }};
}

import {C, F, STEP, stage, unit, word, label, mono, corners, fit, capH, up, pad, span, snap, glide} from '../../kit.js';

// A cheat sheet: four glass cells (the one page, four sections). Each cell is ONE unit: radial glass, mono index, heading and
// three rounded lines spring in and out together, cell by cell; the title builds huge across the top. Full-frame cutaway.
// Props: word, kicker, sections (4 headings), labels, field.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'ONE PAGE', kicker: 'THE KEY INFORMATION', sections: ['WHAT IT IS', 'WHY IT MATTERS', 'HOW IT WORKS', 'REMEMBER'], labels: ['CHEAT SHEET', 'ONE PAGER'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const Sx = [].concat(p.sections).map(up).slice(0, 4);
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const top = H * .3, bottom = H * .92, gap = 20 * S, x0 = 40 * S, cw = (W - 80 * S - gap) / 2, ch = (bottom - top - gap) / 2;
  const cells = Sx.map((txt, i) => {
    const cx = x0 + (i % 2) * (cw + gap), cy = top + Math.floor(i / 2) * (ch + gap), pd = 30 * S;
    const u = unit(st, st.root, {x: cx, y: cy, w: cw, h: ch, r: 34 * S, from: [0, 36 * S]});
    mono(u.g, cx + pd, cy + pd + 18 * S, pad(i + 1), {size: 24 * S, color: C.dim});
    const hs = fit(txt, cw - pd * 2, 44 * S);
    label(u.g, cx + pd, cy + pd + 44 * S + capH(hs), txt, {size: hs, font: F.head, weight: 800, track: .03, color: C.white});
    [0, 1, 2].forEach(k => {
      const y = cy + ch * .56 + k * ch * .13, wd = (cw - pd * 2) * (.9 - .22 * ((i + k) % 3) / 2 - k * .12);
      u.g.append('rect').attr('x', cx + pd).attr('y', y).attr('width', wd).attr('height', 16 * S).attr('rx', 8 * S).attr('fill', k ? C.dim : C.accent).attr('fill-opacity', k ? .35 : .9);
    });
    return {u, at: .35 + [0, 3, 1, 2][i] * STEP * .9};
  });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    cells.forEach((c, i) => c.u.set(span(t, c.at, .7), span(t, out + i * .04, .4)));
    cl(t, .4, out);
  }};
}

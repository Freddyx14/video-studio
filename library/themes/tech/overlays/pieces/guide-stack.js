import {C, F, stage, unit, word, label, mono, corners, fit, capH, up, count, span, snap, glide} from '../../kit.js';

// A pile of pages: glass sheets land one on another until the guide is a tall unread stack; a cover sheet on top carries the title and a
// page counter that runs up as the pile grows, then a chip stamps "opened 0 times". Each sheet and the chip is ONE unit (shade, lines and
// text move together). Props: word (title), kicker, cover, pages (counter target), sheets (count), stamp, labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: '50 PAGES', kicker: 'THE GUIDE YOU SAVED', cover: 'THE COMPLETE GUIDE', pages: 50, sheets: 6, stamp: 'OPENED  0 TIMES', labels: ['ILLUSTRATIVE', 'SAVED FOR LATER'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const n = Math.max(3, Math.min(8, p.sheets | 0)), size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const cw = 640 * S, ch = 640 * S, cx = W / 2, step = 34 * S, yFront = H * .3 + (n - 1) * step + 24 * S;
  const sheets = [...Array(n).keys()].map(i => {
    const x = cx - cw / 2 + (i - (n - 1)) * 7 * S, y = yFront - (n - 1 - i) * step, front = i === n - 1;
    const u = unit(st, st.root, {x, y, w: cw, h: ch, r: 40 * S, from: [0, 36 * S], alpha: front ? 1 : .85});
    const pd = 44 * S;
    if (front) {
      label(u.g, x + pd, y + pd + 20 * S, up(p.cover), {size: 24 * S, track: .3, weight: 700, color: C.dim});
      [.9, .74, .82, .6].forEach((f, k) => u.g.append('rect').attr('x', x + pd).attr('y', y + 130 * S + k * 46 * S).attr('width', (cw - pd * 2) * f).attr('height', 18 * S).attr('rx', 9 * S).attr('fill', k === 0 ? C.accent : C.dim).attr('fill-opacity', k === 0 ? .9 : .32));
    } else {
      [.8, .6, .7].forEach((f, k) => u.g.append('rect').attr('x', x + pd).attr('y', y + 40 * S + k * 38 * S).attr('width', (cw - pd * 2) * f).attr('height', 14 * S).attr('rx', 7 * S).attr('fill', C.dim).attr('fill-opacity', .22));
    }
    return {u, front, at: .3 + i * .17};
  });
  const fu = sheets[n - 1], pageTxt = mono(fu.u.g, cx - cw / 2 + 44 * S, yFront + ch - 52 * S, '', {size: 34 * S, color: C.accent});
  const sw = 560 * S, sh = 104 * S, sx = cx - sw / 2, sy = yFront + ch * .5;
  const chip = unit(st, st.root, {x: sx, y: sy, w: sw, h: sh, r: sh / 2, from: [0, 40 * S]});
  label(chip.g, cx, sy + sh / 2 + 11 * S, up(p.stamp), {size: 32 * S, anchor: 'middle', weight: 800, font: F.mono, track: .1, color: C.accent});
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(2.4, life - .55), tChip = .3 + n * .17 + .25;
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    sheets.forEach((s, i) => s.u.set(span(t, s.at, .7), span(t, out + i * .04, .4)));
    pageTxt.text(`${count(String(p.pages), snap(span(t, .3, n * .17)), 0)} / ${p.pages} PÁGINAS`);
    chip.set(span(t, tChip, .6), span(t, out, .4));
    cl(t, .4, out);
  }};
}

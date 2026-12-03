import {C, F, stage, unit, word, label, mono, rule, corners, fit, capH, up, pad, span, snap, glide} from '../../kit.js';

// Depth on demand: three document cards of growing size stack downward (the one page, the detail, the full guide), each drawn with its own
// text lines so it reads as a page, joined by a drawn arrow that points deeper. Each card is ONE unit. Props: word, kicker, pages
// ([{label, note}] or labels, up to 4), labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'ONE LAYER DOWN', kicker: 'DEPTH ON DEMAND', pages: [{label: 'THE ONE PAGE', note: 'what you use daily'}, {label: 'THE DETAIL', note: 'the why behind it'}, {label: 'THE FULL GUIDE', note: 'only when you need it'}], labels: ['STILL THERE', 'WHEN YOU NEED IT'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const E = [].concat(p.pages).map(s => typeof s === 'string' ? {label: s} : s).slice(0, 4), n = E.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const top = H * .3, bot = H * .76, gap = 40 * S, hs = [.24, .3, .36, .4].slice(0, n), tot = hs.reduce((a, b) => a + b, 0), avail = bot - top - gap * (n - 1), cx = W / 2 + 30 * S;
  let y = top;
  const cards = E.map((e, i) => {
    const h = avail * hs[i] / tot, w = (520 + i * 150) * S, x = cx - w / 2, pd = 34 * S, y0 = y; y += h + gap;
    const u = unit(st, st.root, {x, y: y0, w, h, r: 34 * S, from: [0, 40 * S]});
    mono(u.g, x + pd, y0 + pd + 12 * S, pad(i + 1), {size: 22 * S, color: C.dim});
    label(u.g, x + pd + 56 * S, y0 + pd + 14 * S, up(e.label), {size: 32 * S, font: F.head, weight: 800, track: .08, color: i === 0 ? C.accent : C.white});
    if (e.note) label(u.g, x + pd, y0 + pd + 62 * S, e.note, {size: 26 * S, weight: 500, track: .02, color: C.dim});
    const nl = Math.max(1, Math.round((h - 130 * S) / (30 * S)));
    for (let k = 0; k < nl; k++) u.g.append('rect').attr('x', x + pd).attr('y', y0 + 100 * S + k * 30 * S).attr('width', (w - pd * 2) * (k % 3 === 2 ? .55 : .9 - (k % 2) * .18)).attr('height', 12 * S).attr('rx', 6 * S).attr('fill', i === 0 ? C.accent : C.dim).attr('fill-opacity', i === 0 ? .55 : .22);
    return {u, at: .45 + i * .7, y: y0, h, x, w};
  });
  const ax = 62 * S, a0 = cards[0].y + 20 * S, a1 = cards[n - 1].y + cards[n - 1].h - 10 * S;
  const arrow = [rule(st.root, ax, a0, ax, a1, {width: 5 * S, color: C.accent}), rule(st.root, ax, a1, ax - 20 * S, a1 - 26 * S, {width: 5 * S, color: C.accent}), rule(st.root, ax, a1, ax + 20 * S, a1 - 26 * S, {width: 5 * S, color: C.accent})];
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    cards.forEach((c, i) => c.u.set(span(t, c.at, .7), span(t, out + i * .04, .4)));
    const o = 1 - glide(span(t, out, .4));
    arrow[0].draw(snap(span(t, .6, 1.8)) * o); arrow[1].draw(snap(span(t, 2.4, .3)) * o); arrow[2].draw(snap(span(t, 2.4, .3)) * o);
    cl(t, .4, out);
  }};
}

import {C, F, stage, word, label, rule, fx, span, glide, snap, up, fit, capH} from '../../kit.js';

// An accent-tinted frame with one giant word standing up the left edge and a stack of heavy lines at the foot, the last in the brand colour.
// Props: word (giant, vertical), lines (up to 3 stacked lines), tint (0..0.4 wash over the picture).
export const meta = {duration: 3.8, live: true};
export const defaults = {word: 'EDIT', lines: ['ONE IDEA.', 'ONE VIDEO.', 'ONE POINT.'], tint: .22};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st;
  const wash = st.back.append('rect').attr('width', W).attr('height', H).attr('fill', C.accent).style('mix-blend-mode', 'soft-light');
  const w = up(p.word), size = fit(w, 1000, 230), cap = capH(size), cx = 130;
  const wrap = st.root.append('g').attr('transform', `translate(${cx} 760) rotate(-90)`);
  const big = word(wrap, w, 0, cap / 2, size, {color: C.accent, seed: 5, lift: st});
  const ls = p.lines.slice(0, 3).map((l, i, a) => label(st.root, 290, 1190 + i * 78, up(l), {size: 68, weight: 900, font: F.head, track: 0, color: i === a.length - 1 ? C.accent : C.white, lift: true}));
  const bar = rule(st.root, 290, 1108, 546, 1108, {width: 8, color: C.accent});
  const life = props.life ?? meta.duration, out = life - .6;
  return {seek(t) {
    const o = 1 - glide(span(t, out, .45));
    wash.attr('opacity', p.tint * glide(span(t, 0, .5)) * o);
    big.seek(t, {at: .3, step: .09, out, outStep: .05});
    bar.draw(snap(span(t, .9, .5)) * o);
    ls.forEach((l, i) => { const a = snap(span(t, 1.1 + i * .22, .55)); l.attr('opacity', a * o).attr('transform', `translate(${(1 - a) * -60} 0)`); });
  }};
}

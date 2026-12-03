import {C, stage, word, chip, fx, fit, capH, up, span, spring, snap, glide} from '../../kit.js';

// A punch-in on one word: the edges of the frame darken and close in with a soft feathered vignette, four rounded viewfinder corners snap
// inward, and the word slams in letter by letter with a small chip. Props: word, y (word centre), size, tag.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'FOCUS', y: 1300, size: 230, tag: 'PUNCH IN'};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, w = up(p.word);
  const vig = st.root.append('rect').attr('x', -250).attr('y', -250).attr('width', W + 500).attr('height', H + 500).attr('rx', 320).attr('fill', 'none').attr('stroke', C.ink).attr('filter', fx('blurBig'));
  const marks = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => ({sx, sy, n: st.root.append('path').attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 7).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('filter', fx('glow'))}));
  const size = fit(w, 880, p.size, {weight: 800}), cap = capH(size), big = word(st.root, w, W / 2, p.y + cap / 2, size, {seed: 4, order: 'centre', lift: st});
  const tag = chip(st, st.root, p.tag, {x: W / 2, y: p.y - cap / 2 - 88, size: 20, dot: 'accent', align: 'middle'});
  const life = props.life ?? meta.duration, out = Math.max(1.4, life - .6);
  return {seek(t) {
    const q = snap(span(t, .05, .7)), b = glide(span(t, out, .45)), v = q * (1 - b);
    vig.attr('stroke-width', 2 * (250 + 60 + q * 150)).attr('opacity', .6 * v);
    marks.forEach(m => {
      const inset = 150 - 70 * spring(span(t, .1, .6)), x = W / 2 + m.sx * (W / 2 - 80 - inset * .0 - 0), y = (m.sy < 0 ? 320 : 1420) - m.sy * (1 - Math.min(1, spring(span(t, .1, .6)))) * -70, L = 60;
      m.n.attr('d', `M${x - m.sx * L} ${y} L${x} ${y} L${x} ${y - m.sy * L}`).attr('opacity', glide(span(t, .1, .25)) * (1 - b));
    });
    big.seek(t, {at: .25, step: .045, out, outStep: .03});
    tag.set(span(t, .15, .5) * (1 - snap(span(t, out, .3))));
  }};
}

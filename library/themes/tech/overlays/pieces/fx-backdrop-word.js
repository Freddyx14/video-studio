import {C, F, stage, label, fx, fit, capH, measure, up, span, spring, glide, easeIn} from '../../kit.js';

// A giant word drops in over the head-room: each letter falls from above with a spring and a hard-landing settle, staggered left to right,
// over a soft accent glow, with a small kicker. At the end the letters lift and fade. Props: word, kicker, y (word centre), size.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'CLAUDE', kicker: 'NOW PLAYING', y: 375, size: 300};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, str = up(p.word), o = {font: F.head, weight: 900, track: .02};
  const size = fit(str, 940, p.size, o), cap = capH(size, o), base = p.y + cap / 2, tw = measure(str, size, o), x0 = (W - tw) / 2;
  st.root.append('ellipse').attr('cx', W / 2).attr('cy', p.y).attr('rx', tw * .5).attr('ry', cap * .75).attr('fill', C.accent).attr('opacity', .0).attr('filter', fx('blurBig')).attr('class', 'bd-glow');
  const glow = st.root.select('.bd-glow'), g = st.root.append('g').attr('filter', fx('lift'));
  const chars = [...str], letters = chars.map((ch, i) => ({x: x0 + measure(chars.slice(0, i).join(''), size, o) + (i ? 0 : 0), n: g.append('text').attr('y', base).style('font', `900 ${size}px ${F.head}`).style('letter-spacing', '.02em').attr('fill', C.white).text(ch)}));
  letters.forEach(l => l.n.attr('x', l.x));
  const kick = label(st.root, W / 2, p.y - cap / 2 - 34, up(p.kicker), {size: 24, anchor: 'middle', track: .4, color: 'accent', glow: true});
  const life = props.life ?? meta.duration, out = Math.max(1.8, life - .6);
  return {seek(t) {
    glow.attr('opacity', .3 * glide(span(t, .1, .6)) * (1 - glide(span(t, out, .5))));
    letters.forEach((l, i) => {
      const a = span(t, .15 + i * .07, .7), b = span(t, out + i * .04, .4), y = (1 - spring(a)) * -420 - easeIn(b) * 90;
      l.n.attr('transform', `translate(0 ${y.toFixed(1)})`).attr('opacity', glide(a * 3) * (1 - glide(b)));
    });
    kick.attr('opacity', glide(span(t, .9, .4)) * (1 - glide(span(t, out, .3))));
  }};
}

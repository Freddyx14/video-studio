import {C, stage, unit, chip, bar, label, fx, span, glide, snap} from '../../kit.js';

// A moody grade laid over the footage: the picture darkens, softens and takes a cool accent cast in the shadows, with a feathered vignette.
// A small glass grade card sets three level bars (shadows, mids, highs) while a chip names the look. Props: tag, strength (0-1).
export const meta = {duration: 4, live: true};
export const defaults = {tag: 'MOODY', strength: 1};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, S = p.strength;
  const veil = st.root.append('rect').attr('width', W).attr('height', H).attr('fill', C.ink);
  const cast = st.root.append('rect').attr('width', W).attr('height', H).attr('fill', C.accent).style('mix-blend-mode', 'multiply');
  const vig = st.root.append('rect').attr('x', -250).attr('y', -250).attr('width', W + 500).attr('height', H + 500).attr('rx', 320).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 2 * 330).attr('filter', fx('blurBig'));
  const tag = chip(st, st.root, p.tag, {x: W / 2, y: 262, size: 22, dot: 'accent', align: 'middle'});
  const X = 110, Y = 1290, card = unit(st, st.root, {x: X, y: Y, w: 820, h: 150, r: 32, from: [0, 30]});
  const names = ['SOMBRAS', 'MEDIOS', 'LUCES'], lv = [.72, .46, .3], bars = names.map((nm, i) => {
    const bx = X + 36 + i * 260;
    label(card.g, bx, Y + 50, nm, {size: 16, track: .3, color: 'dim'});
    return bar(st, card.g, {x: bx, y: Y + 74, w: 224, h: 22, color: 'accent'});
  });
  const life = props.life ?? meta.duration, out = Math.max(1.8, life - .6);
  return {seek(t) {
    const a = glide(span(t, .1, .8)), b = glide(span(t, out, .6)), v = a * (1 - b) * S;
    veil.attr('opacity', .28 * v); cast.attr('opacity', .24 * v); vig.attr('opacity', .45 * v);
    tag.set(span(t, .2, .5) * (1 - snap(span(t, out, .3))));
    card.set(span(t, .5, .7), span(t, out, .4));
    bars.forEach((br, i) => br.set(snap(span(t, .9 + i * .15, .9)) * lv[i], 1));
  }};
}

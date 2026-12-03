import {C, stage, board, unit, portrait, chip, word, label, bar, corners, fit, capH, count, up, span, snap} from '../../kit.js';

// One big figure. A frosted card springs up; the number counts up in heavy type while an accent bar fills under it;
// kicker pill above, label and note below. Pass the value as a string ('2026', '$4.2M', '87%'). `image` is optional.
export const meta = {duration: 4.5, live: true};
export const defaults = {value: '2026', kicker: 'MARK THE YEAR', label: 'EVERYTHING CLICKS', note: 'SMALL STEPS, STACKED DAILY', labels: [], image: null, field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), value = String(props.value);
  const u = unit(st, b, {x: 90, y: 480, w: 900, h: 760, r: 64, from: [0, 90]});
  if (props.image) await portrait(st, u.g, {x: 106, y: 496, w: 868, h: 728, r: 50, image: props.image, shade: .6});
  const size = fit(value, 760, 330, {track: 0, weight: 900}), cap = capH(size, {weight: 900}), base = 760 + cap / 2;
  const num = u.g.append('text').attr('x', 540).attr('y', base).attr('text-anchor', 'middle').attr('fill', C.white).style('font', `900 ${size}px Montserrat`).style('letter-spacing', '-0.02em').style('font-variant-numeric', 'tabular-nums');
  const track = bar(st, u.g, {x: 240, y: base + 60, w: 600, h: 20, color: 'accent'});
  const lab = props.label ? word(u.g, up(props.label), 540, base + 190, fit(up(props.label), 760, 56), {seed: 5, color: C.white, glow: false}) : null;
  const note = props.note ? label(u.g, 540, base + 252, up(props.note), {size: 31, anchor: 'middle', track: .18, color: C.dim}) : null;
  const kick = props.kicker ? chip(st, b, props.kicker, {x: 540, y: 452, size: 28, align: 'middle', dot: 'accent'}) : null;
  const cl = corners(st, st.root, props.labels), out = meta.duration - .55;
  return {seek(t) {
    st.tick(t);
    const gone = span(t, out, .4), q = snap(span(t, .35, 1.2));
    u.set(span(t, 0, .7), gone); num.text(count(value, q)); track.set(q, 1);
    kick?.set(span(t, .3, .45) * (1 - gone)); lab?.seek(t, {at: 1.2, step: .025}); note?.attr('opacity', snap(span(t, 1.8, .4)));
    cl(t, .4, out);
  }};
}

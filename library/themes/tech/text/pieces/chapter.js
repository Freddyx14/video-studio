import {C, stage, board, unit, portrait, word, label, rule, corners, fit, up, span, snap, spring} from '../../kit.js';

// A chapter opener. A frosted card springs up; a solid accent tile with the chapter number pops onto its top edge; the
// title builds letter by letter, a short rule draws and the note fades in. `image` is optional.
export const meta = {duration: 4.5, live: true};
export const defaults = {number: '02', kicker: 'CHAPTER', title: 'THE BUILD', note: 'WHERE THE IDEA\nBECOMES A THING', labels: [], image: null, field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), title = up(props.title), num = String(props.number ?? '');
  const u = unit(st, b, {x: 90, y: 610, w: 900, h: 560, r: 64, from: [0, 90]});
  if (props.image) await portrait(st, u.g, {x: 106, y: 626, w: 868, h: 528, r: 50, image: props.image, shade: .6});
  const kick = label(u.g, 540, 790, up(props.kicker), {size: 28, anchor: 'middle', track: .5, color: C.dim, weight: 700});
  const size = fit(title, 780, 150, {track: .03}), tw = word(u.g, title, 540, 930, size, {track: .03, seed: 6, color: st.fg, glow: false});
  const rl = rule(u.g, 470, 985, 610, 985, {width: 6, color: C.accent});
  const note = props.note ? label(u.g, 540, 1054, up(props.note), {size: 31, anchor: 'middle', track: .2, color: C.dim}) : null;
  const tile = b.append('g');
  tile.append('rect').attr('x', 440).attr('y', 510).attr('width', 200).attr('height', 200).attr('rx', 54).attr('fill', C.accent).attr('opacity', .55).attr('filter', st.url('blur'));
  tile.append('rect').attr('x', 440).attr('y', 510).attr('width', 200).attr('height', 200).attr('rx', 54).attr('fill', C.accent);
  label(tile, 540, 644, num, {size: 98, anchor: 'middle', track: 0, weight: 900, color: C.ink, font: 'Montserrat'});
  const cl = corners(st, st.root, props.labels), out = meta.duration - .55;
  return {seek(t) {
    st.tick(t);
    const gone = span(t, out, .4), q = Math.max(0, spring(span(t, .25, .6))) * (1 - gone);
    u.set(span(t, 0, .7), gone);
    tile.attr('opacity', q > 0 ? 1 : 0).attr('transform', `translate(540 610) scale(${q.toFixed(4)}) rotate(${((1 - Math.min(1, q)) * -14).toFixed(2)}) translate(-540 -610)`);
    kick.attr('opacity', snap(span(t, .45, .35))); tw.seek(t, {at: .65, step: .045});
    rl.draw(snap(span(t, 1.4, .4))); note?.attr('opacity', snap(span(t, 1.65, .4)));
    cl(t, .4, out);
  }};
}

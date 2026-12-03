import {C, stage, board, unit, portrait, word, label, corners, fit, up, span, snap, mix} from '../../kit.js';

// Two words around a person. The top word builds on charcoal with its caption; a rounded presenter card springs up under
// it and the bottom word builds across the foot of the card. `image` (optional) replaces the sample presenter.
export const meta = {duration: 4.5, live: true};
export const defaults = {top: 'THINK', bottom: 'BIGGER', caption: 'START BEFORE\nYOU FEEL READY', note: '', labels: [], image: null, field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), top = up(props.top), bottom = up(props.bottom);
  const w1 = word(b, top, 540, 470, fit(top, 860, 190, {track: .03}), {track: .03, color: st.fg, seed: 4, glow: false});
  const cap = props.caption ? label(b, 540, 550, up(props.caption), {size: 32, anchor: 'middle', track: .22, color: C.dim}) : null;
  const u = unit(st, b, {x: 90, y: 660, w: 900, h: 780, r: 60, from: [0, 120]});
  const pic = await portrait(st, u.g, {x: 106, y: 676, w: 868, h: 748, r: 46, image: props.image, sample: 1, focus: .54});
  u.g.append('rect').attr('x', 130).attr('y', 1220).attr('width', 820).attr('height', 180).attr('rx', 40).attr('fill', C.ink).attr('opacity', .74);
  const w2 = word(u.g, bottom, 540, 1362, fit(bottom, 740, 150, {track: .03}), {track: .03, seed: 9, color: C.white, glow: false});
  const note = props.note ? label(b, 540, 610, up(props.note), {size: 22, anchor: 'middle', track: .3, color: C.mute}) : null;
  const cl = corners(st, st.root, props.labels), out = meta.duration - .55;
  return {seek(t) {
    st.tick(t);
    const gone = span(t, out, .4);
    w1.seek(t, {at: .1, step: .045, out}); cap?.attr('opacity', snap(span(t, .6, .35)) * (1 - gone)); note?.attr('opacity', snap(span(t, 1.9, .4)) * (1 - gone));
    u.set(span(t, .75, .7), gone); pic.zoom(mix(1.12, 1.02, snap(span(t, .75, 3)))); w2.seek(t, {at: 1.35, step: .04});
    cl(t, .4, out);
  }};
}

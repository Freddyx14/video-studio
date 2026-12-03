import {C, stage, board, unit, portrait, chip, words, label, corners, fit, up, span, snap, mix} from '../../kit.js';

// The headline. A rounded presenter card springs up with a kicker pill over its top edge; the headline builds letter
// by letter under it and a quiet note follows. `images[0]` (optional) replaces the sample presenter.
export const meta = {duration: 4.5, live: true};
export const defaults = {lines: ['MAKE IT', 'LOUD'], kicker: 'ONE IDEA. FULL VOLUME.', note: 'SAY THE THING YOU MEAN', labels: [], images: [], field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), lines = [].concat(props.lines).map(up);
  const u = unit(st, b, {x: 90, y: 290, w: 900, h: 690, r: 56, from: [0, 80]});
  const pic = await portrait(st, u.g, {x: 106, y: 306, w: 868, h: 658, r: 42, image: props.images?.[0] ?? null, sample: 0, focus: .52});
  const kick = props.kicker ? chip(st, b, props.kicker, {x: 540, y: 944, size: 27, align: 'middle', dot: 'accent'}) : null;
  const size = fit(lines, 860, 168, {track: .02}), block = words(b, lines, 540, 1215, size, {track: .02, color: st.fg, glow: false});
  const note = props.note ? label(b, 540, Math.min(1430, block.bottom + 74), up(props.note), {size: 33, anchor: 'middle', track: .2, color: C.dim}) : null;
  const cl = corners(st, st.root, props.labels), out = meta.duration - .6;
  return {seek(t) {
    st.tick(t);
    u.set(span(t, 0, .7), span(t, out + .15, .4)); pic.zoom(mix(1.12, 1.02, snap(span(t, 0, 3))));
    kick?.set(span(t, .45, .45) * (1 - span(t, out, .25)));
    block.seek(t, {at: .55, step: .04, out}, .2);
    note?.attr('opacity', snap(span(t, 1.5, .4)) * (1 - span(t, out, .25)));
    cl(t, .5, out);
  }};
}

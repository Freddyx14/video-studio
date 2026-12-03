import {C, stage, board, unit, portrait, words, label, measure, corners, fit, up, F, span, snap, spring, mix} from '../../kit.js';

// The end card. The creator's round portrait springs in inside a glowing accent ring, the closing lines build under it,
// then the action and the handle as a solid accent button. `images[0]` (optional) is the creator.
export const meta = {duration: 5, live: true};
export const defaults = {lines: ['FOLLOW', 'FOR MORE'], action: 'NEW VIDEO EVERY WEEK', handle: '@yourname', strip: 'SEE YOU NEXT TIME', labels: [], images: [], field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), lines = [].concat(props.lines).map(up), cy = 540, d = 420;
  const av = b.append('g');
  av.append('circle').attr('cx', 540).attr('cy', cy).attr('r', d / 2 + 30).attr('fill', C.accent).attr('opacity', .45).attr('filter', st.url('blurBig'));
  const pic = await portrait(st, av, {x: 540 - d / 2, y: cy - d / 2, w: d, h: d, r: d / 2, image: props.images?.[0] ?? null, sample: 0, focus: .52, close: 1.2});
  const ring = av.append('circle').attr('cx', 540).attr('cy', cy).attr('r', d / 2 + 22).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8).attr('stroke-linecap', 'round').attr('transform', `rotate(-90 540 ${cy})`);
  const len = 2 * Math.PI * (d / 2 + 22); ring.attr('stroke-dasharray', len);
  const size = fit(lines, 870, 146, {track: .02}), block = words(b, lines, 540, 940, size, {track: .02, color: st.fg, glow: false});
  const act = props.action ? label(b, 540, block.bottom + 84, up(props.action), {size: 33, anchor: 'middle', track: .2, color: C.dim}) : null;
  let btn = null;
  if (props.handle) {
    const y = block.bottom + 130, bw = Math.min(760, measure(props.handle, 46, {font: F.sans, weight: 800, track: .01}) + 130), u = unit(st, b, {x: 540 - bw / 2, y, w: bw, h: 116, r: 58, from: [0, 40]});
    u.g.append('rect').attr('x', 540 - bw / 2).attr('y', y).attr('width', bw).attr('height', 116).attr('rx', 58).attr('fill', C.accent);
    label(u.g, 540, y + 74, props.handle, {size: 46, anchor: 'middle', track: .01, weight: 800, color: C.ink});
    btn = u;
  }
  const strip = props.strip ? label(b, 540, 1425, up(props.strip), {size: 22, anchor: 'middle', track: .5, color: C.dim}) : null;
  const cl = corners(st, st.root, props.labels);
  return {seek(t) {
    st.tick(t);
    const q = spring(span(t, 0, .7)), s = Math.max(.001, q);
    av.attr('opacity', Math.min(1, q * 2)).attr('transform', `translate(540 ${cy}) scale(${s.toFixed(4)}) translate(-540 ${-cy})`);
    pic.zoom(mix(1.14, 1.03, snap(span(t, 0, 4)))); ring.attr('stroke-dashoffset', len * (1 - snap(span(t, .3, 1))));
    block.seek(t, {at: .5, step: .04}, .2);
    act?.attr('opacity', snap(span(t, 1.5, .4))); btn?.set(span(t, 1.75, .6)); strip?.attr('opacity', snap(span(t, 2.3, .5)));
    cl(t, .5);
  }};
}

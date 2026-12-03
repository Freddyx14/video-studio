import {C, STEP, stage, glass, chip, label, mono, fx, up, pad, span, snap, glide, spring} from '../../kit.js';

// A picture-in-picture frame: a rounded glass frame springs open (fill: 0 = see-through glowing outline, 1 = dark glass
// card), a glass chip tab sits on its top edge and a caption with a running frame number under it. `box` is {x, y, w, h}
// as shares of the frame.
export const meta = {duration: 4, live: true};
export const defaults = {box: {x: .52, y: .075, w: .42, h: .2}, label: 'EXHIBIT A', caption: 'SCREEN RECORDING', fill: 0};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W, H} = st, b = props.box ?? defaults.box, x = b.x * W, y = b.y * H, w = b.w * W, h = b.h * H, cx = x + w / 2, cy = y + h / 2, R = Math.min(44, h / 3);
  const fill = props.fill ?? 0, g = st.root.append('g');
  const card = fill > 0 ? glass(st, g, {x, y, w, h, r: R, alpha: fill}) : null;
  const ring = g.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', R).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 4).attr('filter', fx('glow'));
  const tab = props.label ? chip(st, st.root, up(props.label), {x: x + 18, y: y - 48, size: 17, dot: 'accent', padX: 18}) : null;
  const cap = props.caption ? label(st.root, x + 8, y + h + 44, up(props.caption), {size: 20, track: .3, lift: true, opacity: 0}) : null;
  const fr = mono(st.root, x + w - 8, y + h + 44, '', {size: 20, anchor: 'end', lift: true, opacity: 0});
  const life = props.life ?? meta.duration, out = Math.max(.9, life - .4);
  return {seek(t) {
    const a = spring(span(t, 0, .55)), c = snap(span(t, out, .4)), s = Math.max(0, a) * (1 - c * .3), op = glide(span(t, 0, .2)) * (1 - glide(c));
    g.attr('opacity', op).attr('transform', `translate(${cx} ${cy}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`);
    tab?.set(span(t, .3, .5) * (1 - c));
    const k = glide(span(t, .5, .4)) * (1 - glide(c)); cap?.attr('opacity', .9 * k); fr.select('tspan').text('FR ' + pad(Math.floor(t * 24) + 1, 4)); fr.attr('opacity', .9 * k);
  }};
}

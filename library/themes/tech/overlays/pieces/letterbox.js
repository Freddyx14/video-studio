import {C, STEP, stage, label, mono, rule, up, pad, span, snap, glide} from '../../kit.js';

// Soft dark bars glide in from the top and bottom edges (a cinematic crop of the vertical frame) with rounded inner
// corners and a glowing hairline along each inner edge; a small tracked title sits in the top bar and a running frame
// number in the bottom one. Can run a whole clip. Props: top (top bar height), bottom (bottom bar height), title, note.
export const meta = {duration: 6, live: true};
export const defaults = {top: 210, bottom: 300, title: 'A SHORT FILM', note: '9:16'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W, H} = st, th = props.top ?? 210, bh = props.bottom ?? 300, R = 44;
  const a = st.root.append('rect').attr('x', 0).attr('width', W).attr('height', th + R).attr('rx', R).attr('fill', C.ink).attr('opacity', .94);
  const b = st.root.append('rect').attr('x', 0).attr('width', W).attr('height', bh + R).attr('rx', R).attr('fill', C.ink).attr('opacity', .94);
  const la = rule(st.root, R, th, W - R, th, {width: 3, color: C.accent}), lb = rule(st.root, R, H - bh, W - R, H - bh, {width: 3, color: C.violet});
  const ti = props.title ? label(st.root, W / 2, th - 52, up(props.title), {size: 22, anchor: 'middle', track: .4}) : null;
  const fr = mono(st.root, 72, H - bh + 76, '', {size: 22, opacity: .8});
  const nt = props.note ? label(st.root, W - 72, H - bh + 76, up(props.note), {size: 20, anchor: 'end', track: .32, opacity: .8}) : null;
  return {seek(t) {
    const life = props.life, i = snap(span(t, 0, STEP * 3)), o = life ? snap(span(t, life - STEP * 3, STEP * 3)) : 0, q = i * (1 - o);
    a.attr('y', -R - (th) * (1 - q) + 0); b.attr('y', H - bh * q);
    la.draw(glide(span(t, STEP, .6)) * (1 - o)); lb.draw(glide(span(t, STEP, .6)) * (1 - o));
    const on = glide(span(t, STEP * 3, .4)) * (1 - o); ti?.attr('opacity', on); nt?.attr('opacity', .8 * on);
    fr.select('tspan').text('FR ' + pad(Math.floor(t * 24) + 1, 4)); fr.attr('opacity', .8 * on);
  }};
}

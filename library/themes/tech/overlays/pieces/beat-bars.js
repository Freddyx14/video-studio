import {C, STEP, stage, grad, span, io, glide} from '../../kit.js';

// A beat accent: three rounded dark glass bars sweep across the frame in turn, one per half beat, each easing across
// from one edge to the other (alternating directions) with a glowing accent edge, to mark a cut or a hit without hiding
// the face for more than a moment. Props: n (bars), width (share of W), color (coal|white).
export const meta = {duration: 1};
export const defaults = {n: 3, width: .34, color: 'coal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W, H} = st, n = props.n ?? 3, bw = W * (props.width ?? .34), white = props.color === 'white';
  const bars = Array.from({length: n}, (_, i) => st.root.append('rect').attr('width', bw).attr('height', H + 200).attr('y', -100).attr('rx', 70)
    .attr('fill', white ? C.white : C.ink).attr('fill-opacity', white ? .92 : .9).attr('stroke', i % 2 ? C.violet : C.accent).attr('stroke-width', 3).attr('stroke-opacity', .8).attr('filter', st.url('glow')));
  return {seek(t) {
    bars.forEach((b, i) => {
      const q = span(t, i * STEP * .5, STEP * 3.4), d = i % 2 ? -1 : 1, e = io(q), x = d > 0 ? -bw + (W + bw) * e : W - (W + bw) * e;
      b.attr('x', x).attr('opacity', q > 0 && q < 1 ? Math.min(1, Math.sin(q * Math.PI) * 4) : 0);
    });
  }};
}

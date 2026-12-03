import {C, stage, fx, span, glide, io, snap} from '../../kit.js';

// The frame tunnels into itself: a stack of rounded outlines rushes toward the vanishing point, each turned a little more than the one
// before, so the picture spirals like a drain. A soft accent light blooms at the centre.
// Props: cx, cy (vanishing point, frame px), spin (degrees of twist), speed (rings per second), rings.
export const meta = {duration: 3.4, live: true};
export const defaults = {cx: 540, cy: 780, spin: 90, speed: .85, rings: 9};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, N = p.rings;
  const bloom = st.root.append('circle').attr('cx', p.cx).attr('cy', p.cy).attr('fill', C.accent).attr('filter', fx('blur'));
  const g = st.root.append('g').attr('filter', fx('glow'));
  const rs = [...Array(N)].map(() => g.append('rect').attr('fill', 'none'));
  const life = props.life ?? meta.duration, out = life - .55;
  return {seek(t) {
    const env = glide(span(t, 0, .5)) * (1 - glide(span(t, out, .5))), twist = p.spin * io(span(t, 0, life));
    rs.forEach((r, i) => {
      const u = ((i + t * p.speed) % N) / N, s = Math.pow(u, 2.3) * 1.5, w = W * s, h = H * s * .78;
      r.attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', Math.min(w, h) * .14).attr('stroke-width', 2 + 9 * u)
        .attr('stroke', u > .55 ? C.white : C.accent).attr('opacity', Math.sin(Math.PI * Math.min(1, u * 1.05)) * .8 * env)
        .attr('transform', `translate(${p.cx} ${p.cy}) rotate(${(-(1 - u) * twist).toFixed(2)})`);
    });
    bloom.attr('r', 70 + 50 * snap(span(t, 0, 1))).attr('opacity', .45 * env);
  }};
}

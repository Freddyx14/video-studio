import {C, STEP, stage, glass, chip, measure, capH, fx, up, span, snap, glide, settle} from '../../kit.js';

// A frosted glass capsule across the frame with heavy capitals running through it, solid and ghosted words alternating,
// and a small glass chip on its top-left. The capsule opens from the left with a soft settle and closes to the right.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'NEW EPISODE', sub: 'OUT NOW', y: 1760, height: 130, tilt: 0, speed: 1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W} = st, h = props.height ?? 130, y = props.y ?? 1760, text = up(props.text), x0 = 36, bw = W - 72;
  const size = h * .52 / (capH(100) / 100), cap = capH(size), unit = measure(text + ' ', size) + size * .6, reps = Math.ceil(W * 1.6 / unit) + 2;
  const cid = st.uid('band'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('y', y - h / 2).attr('height', h).attr('rx', h / 2);
  const root = st.root.append('g').attr('transform', `rotate(${props.tilt ?? 0} ${W / 2} ${y})`);
  const band = glass(st, root, {x: x0, y: y - h / 2, w: bw, h, r: h / 2, alpha: 1.35});
  const run = root.append('g').attr('clip-path', `url(#${cid})`).append('g');
  for (let i = 0; i < reps; i++) run.append('text').attr('x', i * unit).attr('y', y + cap / 2).attr('fill', C.white).attr('fill-opacity', i % 2 ? .3 : 1).style('font', `800 ${size}px Montserrat`).style('letter-spacing', '.04em').text(text);
  const tab = props.sub ? chip(st, root, up(props.sub), {x: x0 + 30, y: y - h / 2 - 62, size: 19, dot: 'accent'}) : null;
  const life = props.life ?? meta.duration, out = Math.max(.8, life - .4);
  return {seek(t) {
    const a = settle(span(t, 0, .6)), b = snap(span(t, out, .5)), x = x0 + bw * b, w = Math.max(h, bw * a * (1 - b));
    band.set({x, w, opacity: glide(span(t, 0, .2)) * (1 - glide(span(t, out + .25, .25)))});
    cr.attr('x', x).attr('width', w);
    run.attr('transform', `translate(${(-((t * 160 * (props.speed ?? 1)) % unit) - unit * .5).toFixed(1)} 0)`).attr('opacity', glide(a) * (1 - glide(b)));
    tab?.set(span(t, .25, .5) * (1 - snap(span(t, out, .3))));
  }};
}

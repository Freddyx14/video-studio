import {C, F, stage, label, fx, span, glide, snap, easeIn, measure, capH, up, fit} from '../../kit.js';

// A big stamp slams onto the frame: it drops from large with a hard ease-in, lands with a shockwave ring, a quick flash and a damped
// shake, then rings out and fades. One accent colour, double rounded border over a dark glass plate so it reads on any footage.
// Props: word, y (centre), angle.
export const meta = {duration: 3.2, live: true};
export const defaults = {word: 'NOPE', y: 1180, angle: -11};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, str = up(p.word), cx = W / 2, cy = p.y;
  const o = {font: F.head, weight: 900, track: .04}, size = fit(str, 600, 170, o), tw = measure(str, size, o), ch = capH(size, o);
  const bw = tw + 110, bh = ch + 96;
  const flash = st.root.append('rect').attr('width', W).attr('height', H).attr('fill', C.white);
  const ring = st.root.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8).attr('filter', fx('glow'));
  const shake = st.root.append('g'), stamp = shake.append('g').attr('filter', fx('lift'));
  stamp.append('rect').attr('x', -bw / 2).attr('y', -bh / 2).attr('width', bw).attr('height', bh).attr('rx', 34).attr('fill', C.ink).attr('fill-opacity', .62);
  stamp.append('rect').attr('x', -bw / 2).attr('y', -bh / 2).attr('width', bw).attr('height', bh).attr('rx', 34).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 14);
  stamp.append('rect').attr('x', -bw / 2 + 22).attr('y', -bh / 2 + 22).attr('width', bw - 44).attr('height', bh - 44).attr('rx', 18).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-dasharray', '60 8 22 8');
  label(stamp, 0, ch / 2, str, {size, anchor: 'middle', weight: 900, font: F.head, track: .04, color: 'accent'});
  const life = props.life ?? meta.duration, out = Math.max(2.2, life - .5), T0 = .4, DROP = .17, HIT = T0 + DROP;
  return {seek(t) {
    const d = span(t, T0, DROP), fall = easeIn(d), post = Math.max(0, t - HIT), fo = glide(span(t, out, .4));
    let s = 2 - fall; if (t > HIT) s = 1 + .07 * Math.sin(post * 38) * Math.exp(-post * 11);
    stamp.attr('opacity', d > 0 ? Math.min(1, d * 4) * (1 - fo) : 0).attr('transform', `translate(${cx} ${cy}) rotate(${p.angle}) scale(${Math.max(.01, s * (1 - fo * .06)).toFixed(4)})`);
    const sh = t > HIT ? 16 * Math.exp(-post * 12) * Math.sin(post * 70) : 0;
    shake.attr('transform', `translate(${sh.toFixed(1)} ${(sh * .6).toFixed(1)})`);
    const rp = span(t, HIT, .5); ring.attr('r', 120 + 560 * snap(rp)).attr('opacity', t >= HIT && rp < 1 ? .5 * (1 - rp) : 0);
    flash.attr('opacity', t >= HIT ? .22 * (1 - snap(span(t, HIT, .14))) : 0);
  }};
}

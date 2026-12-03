import {C, F, stage, unit, word, label, mono, rule, corners, fit, capH, up, pad, span, snap, glide} from '../../kit.js';

// A loop: step cards sit round a ring, a line draws from each to the next and closes the loop, the centre states what it is.
// Each card is ONE unit. Props: word, kicker, center, steps (3-5 labels), labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'THE LOOP', kicker: 'IT FEEDS ITSELF', center: 'GROWTH', steps: ['POST', 'LEARN', 'IMPROVE', 'REPEAT'], labels: ['CYCLE', 'NO END POINT'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const E = [].concat(p.steps).map(up).slice(0, 5), n = E.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const cx = W / 2, cy = H * .6, rx = W * .3, ry = H * .2, bw = 300 * S, bh = 110 * S;
  const pos = E.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const links = pos.map(([x, y], i) => { const [x2, y2] = pos[(i + 1) % n], dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy), k = Math.min(.5, 150 * S / d);
    return rule(st.root, x + dx * k * .55, y + dy * k * .55, x2 - dx * k * .55, y2 - dy * k * .55, {width: 4, color: C.accent}); });
  const cg = st.root.append('g');
  label(cg, cx, cy + 16 * S, up(p.center), {size: 46 * S, anchor: 'middle', weight: 800, font: F.head, track: .08, color: st.fg});
  const cards = E.map((txt, i) => { const [x, y] = pos[i], u = unit(st, st.root, {x: x - bw / 2, y: y - bh / 2, w: bw, h: bh, r: bh / 2, from: [0, 24 * S]});
    mono(u.g, x - bw / 2 + 36 * S, y + 9 * S, pad(i + 1), {size: 22 * S, color: C.accent});
    label(u.g, x - bw / 2 + 92 * S, y + 13 * S, txt, {size: fit(txt, bw - 130 * S, 34 * S), weight: 800, font: F.head, track: .08, color: st.fg});
    return {u, at: .55 + i * .38}; });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .5)) * (t < out ? 1 : 0));
    cg.attr('opacity', glide(span(t, .3, .5)) * (t < out ? 1 : 1 - glide(span(t, out, .3))));
    cards.forEach((c, i) => { c.u.set(span(t, c.at, .7), span(t, out + i * .04, .4)); links[i].range(snap(span(t, out, .3)), snap(span(t, c.at + .4, .4))); });
    cl(t, .4, out);
  }};
}

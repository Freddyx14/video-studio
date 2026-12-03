import {C, F, STEP, stage, word, label, mono, rule, glass, corners, measure, fit, capH, fx, grad, up, pad, span, snap, glide, spring} from '../../kit.js';

// A mind map: a glowing glass centre pill springs open, soft glowing lines draw out from it and a rounded glass tag pops
// open at the end of each (mono index + heavy word), one per beat. The title builds huge at the top.
// Props: word (title), center (centre text), nodes (up to 6 labels), kicker, labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'MIND MAP', kicker: 'HOW IDEAS CONNECT', center: 'IDEA', nodes: ['CAUSE', 'EFFECT', 'PART', 'LINK', 'NEXT'], labels: ['MAP 04', 'ONE CENTRE, MANY BRANCHES'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const N = [].concat(p.nodes).map(up).slice(0, 6), n = N.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const cx = W / 2, cy = H * .56, R = [[-.30, -.20], [.30, -.24], [-.34, .04], [.34, .10], [-.18, .26], [.20, .30]];
  const bw = 330 * S, bh = 90 * S, cw = 280 * S, ch = 140 * S;
  const pos = N.map((_, i) => [cx + R[i][0] * W * .86, cy + R[i][1] * H * .95]);
  const edges = pos.map(([x, y], i) => rule(st.root, cx, cy, x, y, {width: 3, color: grad(st, 'nm' + i, [C.accent, C.violet], {x1: cx, y1: cy, x2: x, y2: y, user: true})}));
  const cg = st.root.append('g'), cglass = glass(st, cg, {x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch, r: ch / 2, tint: 'accent'});
  label(cg, cx + 12 * S, cy + 17 * S, up(p.center), {size: 52 * S, anchor: 'middle', weight: 800, font: F.head, track: .08, color: st.fg});
  const nodes = N.map((txt, i) => { const [x, y] = pos[i], ng = st.root.append('g'); glass(st, ng, {x: x - bw / 2, y: y - bh / 2, w: bw, h: bh, r: bh / 2});
    mono(ng, x - bw / 2 + 36 * S, y + 9 * S, pad(i + 1), {size: 22 * S, color: C.dim});
    label(ng, x - bw / 2 + 92 * S, y + 12 * S, txt, {size: Math.min(32, 32 * (bw - 120 * S) / Math.max(1, measure(txt, 32, {weight: 800, track: .1}) * S)) * S, weight: 800, font: F.head, track: .1, color: st.fg});
    return {g: ng, x, y}; });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    const a = spring(span(t, .35, .6)) * (t < out ? 1 : 1 - snap(span(t, out, .3))), s = Math.max(0, a);
    cg.attr('opacity', glide(a * 3)).attr('transform', `translate(${cx} ${cy}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`);
    nodes.forEach((nd, i) => { const t0 = .7 + i * .22, q = spring(span(t, t0 + .15, .55)), o = snap(span(t, out + i * .04, .3)), s2 = Math.max(0, q) * (1 - o * .3);
      edges[i].range(0, snap(span(t, t0 - .1, .5)) * (t < out ? 1 : 0));
      nd.g.attr('opacity', glide(q * 3) * (1 - o)).attr('transform', `translate(${nd.x} ${nd.y}) scale(${s2.toFixed(3)}) translate(${-nd.x} ${-nd.y})`); });
    cl(t, .4, out);
  }};
}

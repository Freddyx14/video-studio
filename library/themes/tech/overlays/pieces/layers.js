import {C, F, STEP, stage, unit, word, label, mono, corners, fit, capH, up, pad, span, snap, glide, settle} from '../../kit.js';

// An exploded view: layer cards stacked tight under a huge word, then the stack opens with a soft settle. Each layer is ONE unit
// (glass, swatch, index and label share one transform and opacity); only the whole card moves apart.
// Props: word, kicker, layers (up to 5 labels, top first), labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'EXPLODED', kicker: 'HOW IT IS BUILT', layers: ['SURFACE', 'PARTS', 'FRAME', 'BASE'], labels: ['VIEW 03', 'PULLED APART'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const L = [].concat(p.layers).map(up).slice(0, 5), n = L.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const sh = H * .085, sw = W - m * 2, x0 = m, cy = H * .56;
  const rows = L.map((txt, i) => {
    const outer = st.root.append('g'), u = unit(st, outer, {x: x0, y: cy - sh / 2, w: sw, h: sh, r: 30 * S, from: [0, 30 * S]});
    u.g.append('rect').attr('x', x0 + 26 * S).attr('y', cy - sh * .28).attr('width', sh * .56 * 1.6).attr('height', sh * .56).attr('rx', sh * .16).attr('fill', C.accent).attr('fill-opacity', .95 - i * .17);
    mono(u.g, x0 + 26 * S + sh * .9 + 40 * S, cy + 8 * S, pad(i + 1), {size: 24 * S, color: C.dim});
    label(u.g, x0 + 26 * S + sh * .9 + 110 * S, cy + 13 * S, txt, {size: 38 * S, track: .12, weight: 800, font: F.head, color: st.fg});
    return {outer, u};
  });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    const e = settle(span(t, 1.5, .8));
    rows.forEach((r, i) => { const dy = (i - (n - 1) / 2) * (sh + 4 * S + sh * .35 * e);
      r.outer.attr('transform', `translate(${(n - 1 - i) * 8 * S * e} ${dy})`);
      r.u.set(span(t, .45 + i * .12, .7), span(t, out + i * .05, .4)); });
    cl(t, .4, out);
  }};
}

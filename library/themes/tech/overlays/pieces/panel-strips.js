import {C, STEP, stage, strips, word, label, corners, fit, capH, fx, up, span, snap, glide, spring} from '../../kit.js';

// Comic panels: three tall rounded picture strips glide in from alternate ends with staggered edges, a soft glowing line
// drawing pops onto each (a figure, speed lines, a ridge), then one huge word builds letter by letter across them and
// drops out. Props: word, kicker, labels [bottom-left, bottom-right], tones (3), field.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'POW', kicker: 'PANEL BY PANEL', labels: ['PAGE 01', 'READ RIGHT TO LEFT'], tones: ['ember', 'teal', 'bone'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080;
  const sp = strips(st, st.root, {n: 3, tones: p.tones, step: STEP * .5, x: 40 * S, width: W - 80 * S, gap: 16 * S});
  const stroke = (g, d, w = 6) => g.append('path').attr('d', d).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', w * S).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('filter', fx('glow'));
  const art = [0, 1, 2].map(i => {
    const r = sp.rects[i], g = st.root.append('g'), u = r.w / S, cxr = r.x + r.w / 2, cyr = r.y + r.h * .52, a = g.append('g').attr('transform', `translate(${cxr} ${cyr}) scale(${S})`);
    if (i === 0) { a.append('circle').attr('r', 70).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 6).attr('filter', fx('glow')); stroke(a, `M${-u * .3},170 Q0,90 ${u * .3},170`, 6 / S); a.append('rect').attr('x', -u * .3).attr('y', 170).attr('width', u * .6).attr('height', 16).attr('rx', 8).attr('fill', C.white); }
    if (i === 1) { for (let k = 0; k < 20; k++) { const an = k / 20 * Math.PI * 2, r1 = 80 + (k % 2) * 40, r2 = 250; stroke(a, `M${Math.cos(an) * r1},${Math.sin(an) * r1} L${Math.cos(an) * r2},${Math.sin(an) * r2}`, 4 / S); } a.append('circle').attr('r', 46).attr('fill', C.white).attr('filter', fx('glow')); }
    if (i === 2) { stroke(a, `M${-u * .46},180 L${-u * .12},-60 L${u * .06},70 L${u * .24},-130 L${u * .46},180`, 6 / S); a.append('circle').attr('cx', u * .18).attr('cy', -230).attr('r', 26).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 6).attr('filter', fx('glow')); }
    return {g, cx: cxr, cy: cyr};
  });
  const size = fit(up(p.word), W * .86, 330 * S), cap = capH(size), big = word(st.root, up(p.word), W / 2, H * .5 + cap / 2, size, {seed: 5, color: C.white, lift: true});
  const kick = label(st.root, W / 2, H * .5 - cap / 2 - 44 * S, up(p.kicker), {size: 26 * S, anchor: 'middle', track: .36, lift: true});
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.6, life - .55);
  return {seek(t) {
    st.tick(t); sp.seek(t, .05, out);
    art.forEach((o, i) => { const a = spring(span(t, .55 + i * STEP, .6)) * (t < out ? 1 : 1 - snap(span(t, out, .3))), s = Math.max(0, a); o.g.attr('opacity', glide(a * 3)).attr('transform', `translate(${o.cx} ${o.cy}) scale(${s.toFixed(3)}) translate(${-o.cx} ${-o.cy})`); });
    big.seek(t, {at: 1.0, step: .06, hold: .1, out, outStep: .04}); kick.attr('opacity', glide(span(t, 1.1, .4)) * (t < out ? 1 : 0)); cl(t, .4, out);
  }};
}

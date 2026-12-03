import {C, F, stage, unit, word, label, mono, corners, fit, capH, up, pad, span, snap, glide} from '../../kit.js';

// One page, three blocks: STEPS, RULES, EXAMPLE stacked as glass cards inside a thin page outline that draws first. Each block is ONE unit
// (shade, index, heading and its lines share one transform) and lands on its own beat. Props: word, kicker, blocks ([{head, lines, mono}]),
// at ([seconds each block lands]), labels, field.
export const meta = {duration: 5, live: true};
export const defaults = {word: 'ONE PAGE', kicker: 'WHAT GOES ON IT', blocks: [
  {head: 'STEPS', lines: ['Name the job', 'List the moves', 'Cut the rest']},
  {head: 'RULES', lines: ['One page, no more', 'Verbs first', 'Only what you use daily']},
  {head: 'EXAMPLE', mono: true, lines: ['Reset a password:', 'Settings > Security > Reset']}], at: [.7, 1.6, 2.5], labels: ['CHEAT SHEET', '1 OF 1'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const B = p.blocks.slice(0, 4), n = B.length, size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const px = 50 * S, py = H * .295, pw = W - 100 * S, ph = H * .46, pad2 = 22 * S, gap = 18 * S, bh = (ph - pad2 * 2 - gap * (n - 1)) / n;
  const frame = st.root.append('rect').attr('x', px).attr('y', py).attr('width', pw).attr('height', ph).attr('rx', 46 * S).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3 * S).attr('pathLength', 1).attr('stroke-dasharray', '1 1').attr('filter', 'url(#md-fx-glow)');
  const cards = B.map((b, i) => {
    const x = px + pad2, y = py + pad2 + i * (bh + gap), w = pw - pad2 * 2, pd = 34 * S;
    const u = unit(st, st.root, {x, y, w, h: bh, r: 32 * S, from: [0, 44 * S]});
    mono(u.g, x + pd, y + pd + 16 * S, pad(i + 1), {size: 24 * S, color: C.dim});
    label(u.g, x + pd + 70 * S, y + pd + 20 * S, up(b.head), {size: 36 * S, font: F.head, weight: 800, track: .1, color: C.accent});
    const ls = Math.min(38 * S, (bh - 130 * S) / (b.lines.length * 1.5));
    b.lines.forEach((l, k) => {
      const ly = y + 118 * S + k * ls * 1.55;
      u.g.append('rect').attr('x', x + pd).attr('y', ly - ls * .62).attr('width', 8 * S).attr('height', ls * .8).attr('rx', 4 * S).attr('fill', C.accent).attr('fill-opacity', .7);
      label(u.g, x + pd + 26 * S, ly, l, {size: ls, weight: 600, track: .02, font: b.mono ? F.mono : F.sans, color: C.white});
    });
    return {u, at: p.at[i] ?? .7 + i * .9};
  });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    frame.attr('stroke-dashoffset', 1 - snap(span(t, .3, .8))).attr('opacity', t < out ? 1 : 1 - glide(span(t, out, .4)));
    cards.forEach((c, i) => c.u.set(span(t, c.at, .7), span(t, out + i * .04, .4)));
    cl(t, .4, out);
  }};
}

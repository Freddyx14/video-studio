import {C, F, stage, unit, word, label, mono, corners, fit, capH, up, pad, span, snap, glide, io} from '../../kit.js';

// Lost in a long page: a glass window holds a very long column of text lines that scrolls on and on; a magnifier ring drifts over it
// hunting for the one accent line, which is always just out of reach; a "not found" chip lands, then a "give up" chip. The window, its
// scrolling lines, the magnifier and the line numbers are ONE unit (everything moves with the glass). Props: word, kicker, found
// (the line it never finds), verdict (chip text), labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'LOST AGAIN', kicker: 'INSIDE THE LONG GUIDE', verdict: 'NOT FOUND', labels: ['LINE 1 OF 2,000', 'KEEP SCROLLING'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const bx = 70 * S, by = H * .3, bw = W - 140 * S, bh = H * .46, r = 44 * S;
  const u = unit(st, st.root, {x: bx, y: by, w: bw, h: bh, r, from: [0, 60 * S]});
  const cid = st.uid('lg');
  st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', bx + 6 * S).attr('y', by + 6 * S).attr('width', bw - 12 * S).attr('height', bh - 12 * S).attr('rx', r - 6 * S);
  const clip = u.g.append('g').attr('clip-path', `url(#${cid})`), col = clip.append('g');
  const rowH = 54 * S, rows = 40, lx = bx + 110 * S, lw = bw - 170 * S;
  const seed = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const nums = [];
  for (let i = 0; i < rows; i++) {
    const y = by + 30 * S + i * rowH;
    const cls = i % 7 === 0;
    col.append('rect').attr('x', lx).attr('y', y).attr('width', lw * (cls ? .42 : .45 + .5 * seed(i))).attr('height', (cls ? 22 : 15) * S).attr('rx', 8 * S).attr('fill', cls ? C.white : C.dim).attr('fill-opacity', cls ? .5 : .28);
    if (i % 3 === 0) nums.push({y, n: mono(col, bx + 36 * S, y + 14 * S, pad(i * 3 + 1, 3), {size: 18 * S, color: C.mute})});
  }
  const hy = by + 30 * S + 29 * rowH;
  const mag = clip.append('g').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8 * S).attr('stroke-linecap', 'round').attr('filter', 'url(#md-fx-glow)');
  const mr = 84 * S;
  mag.append('circle').attr('r', mr).attr('fill', C.coal).attr('fill-opacity', .35);
  mag.append('line').attr('x1', mr * .72).attr('y1', mr * .72).attr('x2', mr * 1.55).attr('y2', mr * 1.55);
  const vw = 420 * S, vh = 100 * S, vx = W / 2 - vw / 2, vy = by + bh - vh - 30 * S;
  const chip = unit(st, st.root, {x: vx, y: vy, w: vw, h: vh, r: vh / 2, from: [0, 40 * S]});
  label(chip.g, W / 2, vy + vh / 2 + 11 * S, up(p.verdict), {size: 32 * S, anchor: 'middle', weight: 800, font: F.mono, track: .12, color: C.accent});
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    u.set(span(t, .25, .7), span(t, out, .4));
    const q = io(span(t, .5, out - .5)), dy = -q * (hy - 14 * S - (by + bh) - 40 * S);   // scrolls, never reaches the target (it stays below the window)
    col.attr('transform', `translate(0 ${dy.toFixed(1)})`);
    nums.forEach(o => o.n.attr('opacity', (o.y + dy > by + 10 * S && o.y + dy < by + bh - 30 * S) ? 1 : 0));
    const wob = t * 1.3;
    mag.attr('transform', `translate(${(bx + bw * .5 + Math.sin(wob * 2.1) * bw * .2 - mr * .6).toFixed(1)} ${(by + bh * .42 + Math.cos(wob * 1.5) * bh * .14 - mr * .6).toFixed(1)})`).attr('opacity', glide(span(t, .6, .4)));
    chip.set(span(t, out - 1.0, .55), span(t, out, .4));
    cl(t, .4, out);
  }};
}

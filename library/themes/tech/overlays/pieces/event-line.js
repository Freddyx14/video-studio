import {C, F, STEP, stage, unit, word, label, mono, rule, corners, fit, capH, up, pad, span, snap, glide} from '../../kit.js';

// A timeline: a thin spine draws down the frame and one event card lands per beat, alternating sides. Each card is ONE unit:
// its radial glass, index, event text and a short connector spring in and ease out together as a single object. Full-frame
// cutaway. Props: word (title), kicker, events (up to 5), labels, field.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'TIMELINE', kicker: 'WHAT HAPPENED, IN ORDER', events: ['THE SPARK', 'THE BUILD', 'THE TURN', 'THE END'], labels: ['TIMELINE', 'FIRST TO LAST'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const E = [].concat(p.events).map(up).slice(0, 5), n = E.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const top = H * .34, bot = H * .9, sx = W / 2, row = (bot - top) / n, bw = W * .41, bh = row * .72, gap = 36 * S;
  const spine = rule(st.root, sx, top, sx, bot, {width: 4, color: C.accent});
  const ev = E.map((txt, i) => {
    const cy = top + row * (i + .5), left = i % 2 === 0, x = left ? sx - gap - bw : sx + gap;
    const u = unit(st, st.root, {x, y: cy - bh / 2, w: bw, h: bh, r: 30 * S, from: [left ? -40 * S : 40 * S, 0]});
    const ix = x + 30 * S, sz = fit(txt, bw - 60 * S, 52 * S);
    mono(u.g, ix, cy - bh * .2, pad(i + 1), {size: 22 * S, color: C.dim});
    label(u.g, ix, cy + capH(sz) * .5 + bh * .1, txt, {size: sz, font: F.head, weight: 800, track: .03, color: st.fg});
    const cx0 = left ? x + bw : x, cx1 = left ? sx : sx;   // connector from the card edge to the spine
    u.g.append('line').attr('x1', cx0).attr('x2', cx1).attr('y1', cy).attr('y2', cy).attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    return {u, at: .5 + i * .42};
  });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    spine.range(snap(span(t, out, .4)), snap(span(t, .3, .9)));
    ev.forEach((e, i) => e.u.set(span(t, e.at, .7), span(t, out + i * .04, .4)));
    cl(t, .4, out);
  }};
}

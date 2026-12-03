import {C, F, stage, unit, word, label, corners, fit, capH, up, span, glide} from '../../kit.js';

// A funnel: stage cards narrow from wide to narrow as they stack, so the loss at each step is felt before it is read. Each stage
// is ONE unit (glass, label and value share one transform). Props: word, kicker, stages ([{label, value}] or strings, up to 5), labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'THE FUNNEL', kicker: 'WHO MAKES IT TO THE END', stages: [{label: 'SAW IT', value: '10,000'}, {label: 'CLICKED', value: '2,400'}, {label: 'SIGNED UP', value: '610'}, {label: 'PAID', value: '94'}], labels: ['SALES', 'TOP TO BOTTOM'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const E = [].concat(p.stages).map(s => typeof s === 'string' ? {label: s} : s).slice(0, 5), n = E.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const top = H * .31, bot = H * .76, gap = 16 * S, rh = (bot - top - gap * (n - 1)) / n, full = W - 80 * S, cx = W / 2;
  const rows = E.map((e, i) => {
    const w = full * (1 - .56 * i / Math.max(1, n - 1)), x = cx - w / 2, y = top + i * (rh + gap);
    const u = unit(st, st.root, {x, y, w, h: rh, r: Math.min(34 * S, rh / 2), from: [0, 28 * S]});
    const ls = Math.min(34 * S, rh * .3);
    label(u.g, cx, y + rh / 2 - (e.value != null ? 4 * S : -ls * .35), up(e.label ?? ''), {size: ls, anchor: 'middle', weight: 800, font: F.head, track: .1, color: st.fg});
    if (e.value != null) label(u.g, cx, y + rh / 2 + rh * .26, String(e.value), {size: Math.min(30 * S, rh * .26), anchor: 'middle', weight: 600, font: F.mono, track: .04, color: C.accent});
    u.g.append('rect').attr('x', x + 22 * S).attr('y', y + rh * .3).attr('width', 6 * S).attr('height', rh * .4).attr('rx', 3 * S).attr('fill', C.accent).attr('fill-opacity', 1 - i * .15);
    return {u, at: .4 + i * .32};
  });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    rows.forEach((r, i) => r.u.set(span(t, r.at, .7), span(t, out + i * .04, .4)));
    cl(t, .4, out);
  }};
}

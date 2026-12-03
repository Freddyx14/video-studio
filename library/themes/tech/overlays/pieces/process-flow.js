import {C, F, stage, unit, word, label, mono, rule, corners, fit, capH, up, pad, span, snap, glide} from '../../kit.js';

// A process: step cards chained top to bottom with a short arrow line between each; the line draws, then the next card lands.
// Each card is ONE unit (glass, number, title, note). Props: word, kicker, steps ([{label, note}] or strings, up to 5), labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'HOW IT RUNS', kicker: 'STEP BY STEP', steps: [{label: 'DROP THE LINK', note: 'paste it once'}, {label: 'IT READS THE PAGE', note: 'every claim, in order'}, {label: 'YOU GET THE CUT', note: 'ready to post'}], labels: ['PROCESS', 'IN ORDER'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  const E = [].concat(p.steps).map(s => typeof s === 'string' ? {label: s} : s).slice(0, 5), n = E.length;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const top = H * .31, bot = H * .9, gap = 54 * S, ch = Math.min(190 * S, (bot - top - gap * (n - 1)) / n), x = 60 * S, w = W - 120 * S, cx = W / 2;
  const steps = E.map((e, i) => {
    const y = top + i * (ch + gap), u = unit(st, st.root, {x, y, w, h: ch, r: 36 * S, from: [0, 30 * S]});
    mono(u.g, x + 36 * S, y + ch * .4, pad(i + 1), {size: 28 * S, color: C.accent});
    const ls = fit(up(e.label ?? ''), w - 170 * S, Math.min(48 * S, ch * .3));
    label(u.g, x + 110 * S, y + ch * (e.note ? .46 : .58), up(e.label ?? ''), {size: ls, weight: 800, font: F.head, track: .05, color: st.fg});
    if (e.note) label(u.g, x + 110 * S, y + ch * .74, e.note, {size: Math.min(30 * S, ch * .17), weight: 500, track: .02, color: C.dim});
    const ar = i < n - 1 ? rule(st.root, cx, y + ch + 8 * S, cx, y + ch + gap - 8 * S, {width: 4, color: C.accent}) : null;
    return {u, ar, at: .4 + i * .5};
  });
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    steps.forEach((s, i) => { s.u.set(span(t, s.at, .7), span(t, out + i * .04, .4)); s.ar?.range(snap(span(t, out, .3)), snap(span(t, s.at + .45, .3))); });
    cl(t, .4, out);
  }};
}

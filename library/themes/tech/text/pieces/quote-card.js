import {C, stage, board, unit, portrait, word, label, rule, corners, wrap, capH, measure, up, span, snap, mix} from '../../kit.js';

// A quote. A frosted card springs up with the speaker's round portrait set into its top edge; the quote arrives word by
// word in heavy sentence case, a short accent rule draws and the attribution fades in. `image` (optional) is the speaker.
export const meta = {duration: 5, live: true};
export const defaults = {quote: 'Done beats perfect every single time', by: 'YOUR NAME', role: 'ON SHIPPING', labels: [], image: null, field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), o = {track: -.01, font: '"Inter Tight"', weight: 800};
  const x = 90, w = 900, inner = w - 140, text = String(props.quote ?? '');
  let size = 94, lines;
  for (; size > 34; size -= 3) { lines = wrap(text, size, inner, o); if (lines.length * capH(size, o) * 1.6 < 420) break; }
  const cap = capH(size, o), pitch = cap * 1.6, h = 300 + lines.length * pitch + 190, y = Math.max(430, 875 - h / 2), d = 270;
  const u = unit(st, b, {x, y, w, h, r: 60, from: [0, 90]});
  u.g.append('circle').attr('cx', 540).attr('cy', y + 20).attr('r', d / 2 + 14).attr('fill', C.accent).attr('opacity', .5).attr('filter', st.url('blur'));
  const pic = await portrait(st, u.g, {x: 540 - d / 2, y: y + 20 - d / 2, w: d, h: d, r: d / 2, image: props.image, sample: 1, focus: .52, close: 1.45});
  u.g.append('circle').attr('cx', 540).attr('cy', y + 20).attr('r', d / 2 + 5).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 6);
  const top = y + 250, items = []; let n = 0;
  lines.forEach((line, li) => { let wx = 540 - measure(line, size, o) / 2; line.split(' ').forEach(wd => { items.push({w: word(b, wd, wx, top + cap + li * pitch, size, {...o, anchor: 'start', order: 'left', color: st.fg, glow: false}), at: .5 + n++ * .13}); wx += measure(wd + ' ', size, o) + size * .02; }); });
  const ry = top + lines.length * pitch + 36, end = .6 + n * .13, rl = rule(b, 480, ry, 600, ry, {width: 6, color: C.accent});
  const by = label(b, 540, ry + 66, up(props.by), {size: 32, anchor: 'middle', track: .24, color: st.fg, weight: 800});
  const role = props.role ? label(b, 540, ry + 110, up(props.role), {size: 28, anchor: 'middle', track: .24, color: C.dim}) : null;
  const cl = corners(st, st.root, props.labels), out = meta.duration - .55;
  return {seek(t) {
    st.tick(t);
    const gone = span(t, out, .4);
    u.set(span(t, 0, .7), gone); pic.zoom(mix(1.14, 1.04, snap(span(t, 0, 3))));
    items.forEach(it => it.w.seek(t, {at: it.at, step: .018, hold: .06, out, outStep: .006}));
    rl.draw(snap(span(t, end, .4)) * (1 - gone));
    by.attr('opacity', snap(span(t, end + .15, .35)) * (1 - gone)); role?.attr('opacity', snap(span(t, end + .3, .35)) * (1 - gone));
    cl(t, .3, out);
  }};
}

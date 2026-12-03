import {C, stage, board, unit, portrait, word, label, corners, fit, capH, up, span, snap, spring} from '../../kit.js';

// Two sides. Two frosted cards spring in from opposite sides, one above the other; each gets its word and note; a round
// VS badge pops on the seam and the lower card takes the accent edge. `images` (optional) put a still in a card.
export const meta = {duration: 4.5, live: true};
export const defaults = {a: 'FAST', b: 'PERFECT', mark: 'VS', aNote: 'SHIPS TODAY', bNote: 'SHIPS SOMEDAY', labels: [], images: [], field: 'charcoal'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), A = up(props.a), B = up(props.b), size = fit([A, B], 740, 190, {track: .03});
  const cards = [];
  for (const [i, str, note] of [[0, A, props.aNote], [1, B, props.bNote]]) {
    const y = i ? 880 : 300, h = 510, u = unit(st, b, {x: 90, y, w: 900, h, r: 60, from: [i ? 700 : -700, 0], tint: i ? 'accent' : null});
    const image = props.images?.[i];
    if (image) await portrait(st, u.g, {x: 106, y: y + 16, w: 868, h: h - 32, r: 46, image, shade: .45});
    if (i) u.g.append('rect').attr('x', 90).attr('y', y).attr('width', 900).attr('height', h).attr('rx', 60).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('filter', st.url('glowSoft'));
    const cy = y + h / 2 + (i ? 14 : -14);
    const w = word(u.g, str, 540, cy + capH(size) / 2 - 20, size, {track: .03, seed: 2 + i * 5, color: i ? C.white : C.dim, glow: false});
    const n = note ? label(u.g, 540, cy + capH(size) / 2 + 62, up(note), {size: 33, anchor: 'middle', track: .24, color: i ? C.accent2 ?? C.accent : C.dim, weight: 700}) : null;
    cards.push({u, w, n, at: i * .55});
  }
  const badge = b.append('g');
  badge.append('circle').attr('cx', 540).attr('cy', 845).attr('r', 84).attr('fill', C.accent).attr('opacity', .55).attr('filter', st.url('blur'));
  badge.append('circle').attr('cx', 540).attr('cy', 845).attr('r', 70).attr('fill', C.accent).attr('stroke', st.field.bg).attr('stroke-width', 10);
  label(badge, 540, 862, up(props.mark), {size: 46, anchor: 'middle', track: .06, weight: 900, color: C.ink});
  const cl = corners(st, st.root, props.labels), out = meta.duration - .55;
  return {seek(t) {
    st.tick(t);
    const gone = span(t, out, .4);
    cards.forEach(c => { c.u.set(span(t, c.at, .7), gone); c.w.seek(t, {at: c.at + .3, step: .035}); c.n?.attr('opacity', snap(span(t, c.at + .75, .35))); });
    const q = Math.max(0, spring(span(t, 1.0, .5))) * (1 - gone);
    badge.attr('opacity', q > 0 ? 1 : 0).attr('transform', `translate(540 845) scale(${q.toFixed(4)}) translate(-540 -845)`);
    cl(t, .4, out);
  }};
}

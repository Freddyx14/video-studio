import {C, stage, picture, brackets, loadImages, span, ease, easeIn, glide} from '../../kit.js';
import {mono, box} from './_hud.js';

// A wall of monitors that shuts down: the frame starts filled with feeds (`images` or wireframes) which switch off one
// after another in a set order, each collapsing to a bright lime line and then a dot, showing what is underneath.
// For the first half second of a video. Props: images, cols, rows, startAt, step, out (s per tile), gap, order.
export const meta = {duration: 1.2, live: true};
export const defaults = {images: [], cols: 3, rows: 3, startAt: .1, step: .06, out: .26, gap: 10, order: null};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), cols = props.cols ?? 3, rows = props.rows ?? 3, n = cols * rows, gap = props.gap ?? 10, tw = (1080 - gap * (cols - 1)) / cols, th = (1920 - gap * (rows - 1)) / rows;
  const imgs = await loadImages(Array.from({length: n}, (_, i) => props.images?.[i % Math.max(1, props.images.length)] ?? null), 360, Math.round(360 * th / tw));
  const back = box(st.root, 0, 0, 1080, 1920, {fill: C.night});
  const order = props.order ?? [4, 0, 8, 2, 6, 1, 7, 3, 5, 9, 10, 11].filter(i => i < n), rank = []; order.forEach((i, r) => { rank[i] = r; });
  const tiles = Array.from({length: n}, (_, i) => { const x = (i % cols) * (tw + gap), y = Math.floor(i / cols) * (th + gap), g = st.root.append('g'), scr = g.append('g');
    picture(st, scr, {x, y, w: tw, h: th, image: imgs[i], tint: ['wall', 'ink', 'shade', 'plaid'][i % 4], border: false, seed: i + 2});
    box(scr, x + 2, y + 2, tw - 4, th - 4, {stroke: C.rule}); brackets(scr, x + 14, y + 14, tw - 28, th - 28, {len: 30});
    mono(scr, x + 30, y + th - 34, `FEED ${String(i + 1).padStart(2, '0')}`, {size: 28, color: C.crimson, weight: 700});
    const beam = box(g, x, y + th / 2 - 4, tw, 8, {fill: C.crimson});
    return {x, y, g, scr, beam, r: rank[i] ?? i}; });
  const s0 = props.startAt ?? .1, step = props.step ?? .06, out = props.out ?? .26;
  return {seek(t) {
    back.attr('opacity', 1 - ease(span(t, s0, step * 2)));
    for (const k of tiles) { const q = span(t, s0 + k.r * step, out), a = glide(span(q, 0, .55)), b = easeIn(span(q, .55, .45)), cx = k.x + tw / 2, cy = k.y + th / 2;
      k.scr.attr('transform', `translate(0 ${cy}) scale(1 ${Math.max(.004, 1 - a).toFixed(4)}) translate(0 ${-cy})`).attr('opacity', a >= .98 ? 0 : 1);
      const w = Math.max(8, tw * (1 - b)); k.beam.attr('x', cx - w / 2).attr('width', w).attr('opacity', q <= .08 || q >= 1 ? 0 : 1);
      k.g.attr('opacity', q >= 1 ? 0 : 1); }
  }};
}

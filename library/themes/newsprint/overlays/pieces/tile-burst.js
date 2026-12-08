import {C, stage, picture, tape, hash, loadImages, span, ease, easeIn} from '../../kit.js';

// A table covered in taped prints that gets swept clear: the frame starts buried under crooked prints (`images`, or
// halftone tints) and they are flicked off sideways one after another, spinning, in a set order, `step` s apart.
// For the first half second of a video. Props: images, cols, rows, startAt, step, out (s per print), gap, order.
export const meta = {duration: 1.2, live: true};
export const defaults = {images: [], cols: 3, rows: 3, startAt: .06, step: .04, out: .28, gap: 6, order: null};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), cols = props.cols ?? 3, rows = props.rows ?? 3, n = cols * rows, tw = 1080 / cols, th = 1920 / rows;
  const imgs = await loadImages(Array.from({length: n}, (_, i) => props.images?.[i % Math.max(1, props.images.length)] ?? null), 360, Math.round(360 * th / tw));
  const back = st.root.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', C.paper), tints = ['wall', 'plaid', 'skin', 'shade', 'wine', 'hair'];
  const order = props.order ?? [4, 0, 8, 2, 6, 1, 7, 3, 5, 9, 10, 11].filter(i => i < n), rank = []; order.forEach((i, r) => { rank[i] = r; });
  const layer = st.root.append('g');
  const tiles = Array.from({length: n}, (_, i) => { const x = (i % cols) * tw, y = Math.floor(i / cols) * th, g = layer.append('g'), grow = 22 - (props.gap ?? 6) / 2;
    g.append('rect').attr('x', x - grow).attr('y', y - grow).attr('width', tw + grow * 2).attr('height', th + grow * 2).attr('rx', 10).attr('fill', C.card).attr('filter', st.url('lift'));
    picture(st, g, {x: x - grow + 22, y: y - grow + 22, w: tw + grow * 2 - 44, h: th + grow * 2 - 100, image: imgs[i], tint: tints[i % 6], border: false});
    tape(g, x + tw / 2, y + 8, {w: tw * .5, h: 56, rot: (hash(i, 5) - .5) * 18, opacity: .9});
    return {g, cx: x + tw / 2, cy: y + th / 2, r: rank[i] ?? i, dir: i % cols === 0 ? -1 : i % cols === cols - 1 ? 1 : i % 2 ? 1 : -1, tilt: (hash(i, 7) - .5) * 9, i}; });
  [...tiles].sort((a, b) => b.r - a.r).forEach(k => k.g.raise());
  const s0 = props.startAt ?? .06, step = props.step ?? .04, out = props.out ?? .28;
  return {seek(t) {
    back.attr('opacity', 1 - ease(span(t, s0, step * 2)));
    for (const k of tiles) { const at = s0 + k.r * step, lift = ease(span(t, at - .05, .08)), q = easeIn(span(t, at, out));
      k.g.attr('transform', `translate(${(k.cx + k.dir * q * 1500).toFixed(1)} ${(k.cy + q * (hash(k.i, 2) - .5) * 700).toFixed(1)}) rotate(${(k.tilt * (.5 + lift * .5) + k.dir * q * 55).toFixed(2)}) scale(${(1 + .08 * lift * (1 - q)).toFixed(3)}) translate(${-k.cx} ${-k.cy})`).attr('opacity', q >= 1 ? 0 : 1); }
  }};
}

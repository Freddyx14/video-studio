import {C, stage, picture, brackets, loadImages, span, smooth} from '../../kit.js';
import {panel, mono, box, crt, flick} from './_hud.js';

// A media library in the terminal: bracketed filter tabs, then a three-column matrix of video files that decode in
// raster order, each a feed with its file name; the list then scrolls past a lime scrollbar and a scan line. No app
// logo or name, no view counts unless `counts` is given. Props: title, note, images, count, startAt, step, scrollAt,
// scrollFor, rows (visible rows), x, y (top), w, field, counts.
export const meta = {duration: 3, live: true};
export const defaults = {title: 'ls ./reels', note: 'posted', images: [], count: 12, startAt: .2, step: .05, scrollAt: .95, scrollFor: 1.6, rows: 1.7, x: 70, y: 470, w: 940, field: 'paper', counts: null};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 470, w = props.w ?? 940, pd = 28, n = props.count ?? 12, cols = 3, gap = 14;
  const tw = (w - pd * 2 - 22 - gap * (cols - 1)) / cols, th = tw * 1.24, lh = 40, pitch = th + lh + gap, top = 160, h = Math.min(1470 - y, top + (props.rows ?? 1.7) * pitch + pd), view = h - top - pd;
  const imgs = await loadImages(Array.from({length: n}, (_, i) => props.images?.[i % Math.max(1, props.images.length)] ?? null), 320, 396);
  const p = panel(st, {x, y, w, h, field: props.field, title: props.title, tag: props.note}), f = p.f;
  const tabs = ['grid', 'reels', 'etiquetas'].map((s, i) => { const bx = x + pd + i * 190, on = i === 1, g = p.body.append('g'); box(g, bx, y + 90, 172, 48, {fill: on ? f.accent : 'none', stroke: on ? f.accent : f.line}); mono(g, bx + 86, y + 123, s, {size: 26, color: on ? f.bg : f.sub, anchor: 'middle', weight: 700}); return g; });
  const count = mono(p.body, x + w - pd, y + 123, '', {size: 26, color: f.sub, anchor: 'end'});
  const cid = st.uid('grid'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x + pd - 8).attr('y', y + top - 8).attr('width', w - pd * 2).attr('height', view + 8);
  const holder = p.body.append('g').attr('clip-path', `url(#${cid})`), scroll = holder.append('g'), rowsN = Math.ceil(n / cols);
  const cells = Array.from({length: n}, (_, i) => { const cx = x + pd + (i % cols) * (tw + gap), cy = y + top + Math.floor(i / cols) * pitch, g = scroll.append('g');
    picture(st, g, {x: cx, y: cy, w: tw, h: th, image: imgs[i], tint: ['wall', 'ink', 'shade', 'plaid'][(i * 3 + Math.floor(i / cols)) % 4], border: false, seed: i + 1});
    box(g, cx, cy, tw, th, {stroke: f.line});
    box(g, cx + tw - 60, cy + 10, 50, 40, {fill: C.night, op: .85}); g.append('path').attr('d', `M${cx + tw - 43} ${cy + 20}l20 10l-20 10z`).attr('fill', C.crimson);
    if (props.counts?.[i]) { box(g, cx + 8, cy + th - 48, String(props.counts[i]).length * 16 + 54, 40, {fill: C.night, op: .85}); mono(g, cx + 18, cy + th - 19, `▸ ${props.counts[i]}`, {size: 26, color: C.ink, weight: 700}); }
    mono(g, cx, cy + th + 31, `reel_${String(i + 1).padStart(2, '0')}.mp4`, {size: 24, color: f.sub});
    return {g, cx, cy}; });
  const cur = brackets(scroll, x + pd, y + top, tw, th, {len: 30, width: 6, color: f.accent});
  box(p.body, x + w - pd - 4, y + top, 4, view, {fill: f.line}); const thumb = box(p.body, x + w - pd - 7, y + top, 10, view * .4, {fill: f.accent});
  const scan = box(holder, x + pd - 8, 0, w - pd * 2 - 14, 3, {fill: f.accent, op: .7});
  const life = props.life ?? meta.duration, s0 = props.startAt ?? .2, step = props.step ?? .05, maxScroll = Math.max(0, rowsN * pitch - gap - view);
  return {seek(t) {
    p.seek(t, life, .26); tabs.forEach((g, i) => g.attr('opacity', flick(t, .15 + i * .05)));
    let shown = 0; cells.forEach((c, i) => { const a = span(t, s0 + i * step, .24); if (a > .5) shown++; crt(c.g, c.cx + tw / 2, c.cy + th / 2, a); });
    count.text(`${String(shown).padStart(2, '0')} archivos`).attr('opacity', flick(t, .3));
    const s = smooth(span(t, props.scrollAt ?? .95, props.scrollFor ?? 1.6)); scroll.attr('transform', `translate(0 ${(-maxScroll * s).toFixed(1)})`);
    thumb.attr('y', y + top + view * .6 * s).attr('opacity', flick(t, .4));
    const k = Math.max(0, Math.min(n - 1, Math.round(s * (n - cols)) + (t > s0 + .7 ? 1 : 0))), c = cells[k]; if (c) cur.set(c.cx, c.cy, tw, th); cur.g.attr('opacity', t > s0 + .5 ? 1 : 0);
    scan.attr('y', y + top + ((t * .7) % 1) * view).attr('opacity', t > .4 ? .8 : 0);
  }};
}

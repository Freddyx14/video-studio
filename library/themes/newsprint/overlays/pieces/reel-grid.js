import {C, stage, line, fit, picture, loadImages, span, smooth, leave} from '../../kit.js';
import {pop, wob, mono, monoW, box, pill, blink, strip} from './_np.js';

// A profile's reels as conveyor rails on a dark phone surface: 9:16 prints pop in crooked, then the rails slide in
// opposite directions, fast through the scroll and never quite stopping. No app logo or name. No view counts are
// printed (pass `counts`, one string per tile, only when they are real). Props: title, note, images, count (tiles),
// startAt, step, scrollAt, scrollFor, rows (rails, rounded up), x, y (top), w, field, counts.
export const meta = {duration: 3, live: true};
export const defaults = {title: 'Every *reel*', note: 'posted', images: [], count: 12, startAt: .2, step: .05, scrollAt: .9, scrollFor: 1.6, rows: 2, x: 70, y: 480, w: 875, field: 'ink', counts: null};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 480, w = props.w ?? 875, n = props.count ?? 12, rails = Math.max(1, Math.min(3, Math.ceil(props.rows ?? 2))), light = ['stone', 'blush'].includes(props.field);
  const th = rails > 2 ? 240 : 320, tw = th * .6, gap = 22, top = y + 140, h = 140 + rails * (th + 34) + 10, per = Math.ceil(n / rails);
  const imgs = await loadImages(Array.from({length: n}, (_, i) => props.images?.[i % Math.max(1, props.images.length)] ?? null), 270, 450), tints = ['wall', 'plaid', 'skin', 'shade', 'wine', 'hair'];
  const all = st.root.append('g'); box(st, all, x, y, w, h, {fill: light ? C.stone : C.night, r: 52});
  const note = props.note ? pill(st, all, x + w - 34, y + 38, strip(props.note).toLowerCase(), {size: 28, anchor: 'end', dot: true, shadow: false}) : null;
  const ts = fit(props.title ?? '', w - 110 - (note?.w ?? 0), 70), ttl = line(st, all, props.title ?? '', x + 38, y + 90, ts, {color: light ? C.ink : C.paper, accent: light ? C.crimson : C.blush});
  const cid = st.uid('rail'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x).attr('y', top - 20).attr('width', w).attr('height', h - 122).attr('rx', 40);
  const view = all.append('g').attr('clip-path', `url(#${cid})`);
  const cells = Array.from({length: n}, (_, i) => { const rail = i % rails, col = Math.floor(i / rails), cy = top + rail * (th + 34), cx = x + 34 + col * (tw + gap), g = view.append('g'), inner = g.append('g');
    box(st, inner, cx, cy, tw, th, {r: 20}); picture(st, inner, {x: cx + 7, y: cy + 7, w: tw - 14, h: th - 14, image: imgs[i], tint: tints[(i * 5 + rail) % 6], border: false, radius: 14});
    inner.append('circle').attr('cx', cx + tw - 36).attr('cy', cy + 36).attr('r', 22).attr('fill', C.card); inner.append('path').attr('d', `M${cx + tw - 43} ${cy + 25}l19 11l-19 11z`).attr('fill', C.crimson);
    if (props.counts?.[i]) { const s = String(props.counts[i]); box(st, inner, cx + 16, cy + th - 66, Math.min(tw - 32, monoW(s, 26, 700) + 32), 48, {fill: C.crimson, r: 24, shadow: false}); mono(inner, cx + 32, cy + th - 33, s, {size: 26, weight: 700, color: C.card}); }
    return {g, inner, rail, cx: cx + tw / 2, cy: cy + th / 2, i}; });
  const life = props.life ?? meta.duration, s0 = props.startAt ?? .2, step = props.step ?? .05, run = Math.max(0, per * (tw + gap) - gap - (w - 68));
  return {seek(t) {
    pop(all, x + w / 2, y + h / 2, span(t, 0, .45), {out: leave(t, life, .26), from: .65, rot: -4, dy: 180, tilt: wob(t, 0, .35)}); ttl.set(span(t, .08, .45)); note?.dot.attr('opacity', blink(t));
    const p = smooth(span(t, props.scrollAt ?? .9, props.scrollFor ?? 1.6));
    for (const c of cells) {
      const dx = c.rail % 2 ? -run * (1 - p) + t * 14 - 40 : -run * p - t * 14;
      c.g.attr('transform', `translate(${dx.toFixed(1)} 0)`);
      pop(c.inner, c.cx, c.cy, span(t, s0 + c.i * step, .42), {from: .2, rot: c.i % 2 ? 22 : -22, dy: 90, tilt: (c.i % 2 ? 2 : -2) + wob(t, c.i, 1.1, 3)});
    }
  }};
}

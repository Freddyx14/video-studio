import {C, stage, picture, rubber, tape, loadImages, span, glide, leave, clamp} from '../../kit.js';
import {pop, wob, mono, monoW, grot, grotFit, box, pill, burst, strip} from './_np.js';

// Which posts worked, as a podium of taped prints: up to three covers slam down side by side, each as tall as its
// figure, which counts up heavy above it; the smallest lands first, the winner last in the middle, turns red, and a
// rubber stamp hits it. Use real figures only.
// Props: title, items [{label, value, image}], prefix, suffix, decimals, flag, first (time of the first slam), every, x, y (top), w, size, field.
export const meta = {duration: 2.2, live: true};
export const defaults = {title: 'which reels worked', items: [{label: 'reel one', value: 12.4}, {label: 'reel two', value: 5.1}, {label: 'reel three', value: 4.7}],
  prefix: '', suffix: 'M', decimals: 1, flag: 'Worked', first: .15, every: .32, x: 70, y: 270, w: 940, size: 130, field: 'paper'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 270, w = props.w ?? 940, size = props.size ?? 130;
  const items = (props.items ?? []).slice().sort((a, b) => b.value - a.value).slice(0, 3), n = items.length;
  const imgs = await loadImages(items.map(d => d.image ?? null), 300, 480);
  const fmt = v => `${props.prefix ?? ''}${v.toFixed(props.decimals ?? 1)}${props.suffix ?? ''}`, at = props.first ?? .15, every = props.every ?? .32, life = props.life ?? meta.duration;
  const gap = 28, cw = (w - gap * 2) / 3, maxH = 470, base = y + 110 + size + maxH, max = Math.max(1e-6, items[0]?.value ?? 1);
  const slots = n === 1 ? [1] : n === 2 ? [1, 2] : [1, 0, 2];
  const floor = st.root.append('g'); box(st, floor, x - 10, base + 8, w + 20, 84, {fill: C.night, r: 24});
  const cols = items.map((d, k) => {
    const slot = slots[k], cx = x + slot * (cw + gap), ph = Math.max(200, maxH * Math.max(0, d.value) / max), py = base - ph, g = st.root.append('g'), hero = k === 0;
    box(st, g, cx, py, cw, ph, {r: 14});
    const pic = picture(st, g, {x: cx + 13, y: py + 13, w: cw - 26, h: ph - 26, image: imgs[k], tint: ['plaid', 'wall', 'skin'][k % 3], border: false});
    tape(g, cx + cw / 2, py, {w: 130, h: 36, rot: slot % 2 ? 5 : -5, opacity: .92});
    const fs = grotFit(fmt(d.value), cw - 28, size, 900), fh = fs * 1.14, num = g.append('g'), bg = box(st, num, cx, py - fh - 24, cw, fh, {r: 26}), fig = grot(num, cx + cw / 2, py - fh - 24 + fh / 2 + fs * .36, fmt(0), {size: fs, weight: 900, anchor: 'middle'});
    const lb = strip(d.label ?? '').toLowerCase(), cap = mono(st.root, cx + cw / 2, base + 60, lb, {size: Math.max(24, Math.min(28, 28 * (cw - 10) / monoW(lb, 28, 700))), weight: 700, anchor: 'middle', color: C.paper});
    return {d, g, pic, bg, fig, cap, hero, cx: cx + cw / 2, py, ph, k, land: at + (n - 1 - k) * every};
  });
  const hero = cols[0], stamp = hero && props.flag ? rubber(st.root, hero.cx, hero.py + hero.ph * .5, props.flag, {size: Math.min(58, 330 / Math.max(4, String(props.flag).length))}) : null;
  stamp?.g.insert('rect', ':first-child').attr('x', -stamp.w / 2).attr('y', -stamp.h / 2).attr('width', stamp.w).attr('height', stamp.h).attr('rx', 10).attr('fill', C.card);
  const sp = hero ? burst(st.root, hero.cx, hero.py + hero.ph * .5, {r: 180, len: 46, n: 12}) : null;
  const title = props.title ? pill(st, st.root, x, y, strip(props.title).toLowerCase(), {size: 32, bg: C.night, fg: C.paper, dot: true}) : null;
  return {seek(t) {
    const out = leave(t, life, .24);
    if (title) pop(title.g, title.cx, title.cy, span(t, 0, .4), {out, tilt: -2.5 + wob(t, 0, .8), dx: -200});
    pop(floor, x + w / 2, base + 50, span(t, 0, .4), {out, from: .4, rot: 0, dy: 80});
    const jolt = hero && t > hero.land + .16 && t < hero.land + .4 ? Math.sin(t * 90) * 8 * (1 - span(t, hero.land + .16, .22)) : 0;
    for (const r of cols) {
      const u = t - r.land;
      pop(r.g, r.cx, base, span(t, r.land, .42), {out: clamp(out * 1.3 - r.k * .1), from: 1.45, rot: r.k % 2 ? 11 : -11, dy: -180, tilt: (r.hero ? 0 : r.k % 2 ? -1.6 : 1.6) + wob(t, r.k, .5)});
      if (!r.hero && jolt) r.g.attr('transform', `translate(${jolt.toFixed(1)} 0) ` + r.g.attr('transform'));
      r.pic.set({zoom: 1.25 - .25 * glide(span(u, 0, .5))});
      r.fig.text(fmt(r.d.value * glide(span(u, .05, .45))));
      const hot = r.hero && u > .22; r.bg.attr('fill', hot ? C.crimson : C.card); r.fig.attr('fill', hot ? C.card : C.ink);
      r.cap.attr('opacity', clamp(span(u, .12, .2) * 2) * (1 - out)).attr('transform', `translate(${(-out * out * 800).toFixed(1)} 0)`);
    }
    if (stamp) { stamp.set(span(t, hero.land + .3, .22)); if (out > 0) stamp.g.attr('opacity', .96 * (1 - clamp(out * 2))); }
    sp?.set(span(t, hero.land + .3, .5));
  }};
}

import {F, stage, picture, text, chip, loadImages, fit, measure, span, glide, hash} from '../../kit.js';
import {panel, mono, meter, flick, blink, clean} from './_hud.js';

// A leaderboard scan: up to three channels, each a feed thumbnail, a huge figure that counts up and a segmented level
// bar charged in proportion. Channels power on from the smallest to the biggest; the top one lands last with a glitch,
// turns lime and gets a [ WORKED ] lock. Use real figures only.
// Props: title, items [{label, value, image}], prefix, suffix, decimals, flag, first, every, x, y (top), w, size, field.
export const meta = {duration: 2.6, live: true};
export const defaults = {title: 'which reels worked', items: [{label: 'reel one', value: 12.4}, {label: 'reel two', value: 5.1}, {label: 'reel three', value: 4.7}],
  prefix: '', suffix: 'M', decimals: 1, flag: 'Worked', first: .2, every: .34, x: 70, y: 270, w: 940, size: 130, field: 'paper'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 270, w = props.w ?? 940, size = props.size ?? 130, rh = Math.round(size * 1.5), gap = 28;
  const items = (props.items ?? []).slice().sort((a, b) => b.value - a.value).slice(0, 3), n = items.length, max = Math.max(1e-6, ...items.map(d => d.value));
  const imgs = await loadImages(items.map(d => d.image ?? null), 240, 300);
  const fmt = v => `${props.prefix ?? ''}${v.toFixed(props.decimals ?? 1)}${props.suffix ?? ''}`, at = props.first ?? .2, every = props.every ?? .34, life = props.life ?? meta.duration;
  const top = panel(st, {x, y, w, h: 70, field: props.field, title: `puesto: ${clean(props.title)}`});
  const rows = items.map((d, k) => {
    const ry = y + 92 + k * (rh + gap), p = panel(st, {x, y: ry, w, h: rh, field: props.field}), f = p.f, tw = Math.round(rh * .76), tx = x + tw + 52;
    picture(st, p.body, {x: x + 16, y: ry + 16, w: tw, h: rh - 32, image: imgs[k], tint: ['plaid', 'ink', 'shade'][k % 3], seed: k + 1});
    const fs = fit(fmt(d.value), w * .46, size, {font: F.grot, weight: 900});
    const fig = text(p.body, tx, ry + rh - 62, fmt(0), {font: F.grot, weight: 900, size: fs, color: f.fg});
    const cap = mono(p.body, x + w - 28, ry + 42, `#${k + 1} ${clean(d.label).toLowerCase()}`, {size: 26, color: f.sub, anchor: 'end'});
    const bar = meter(p.body, tx, ry + rh - 40, x + w - 28 - tx, 20, 30, {color: k === 0 ? f.accent : f.fg, off: f.line, gap: 4});
    const cw = k === 0 && props.flag ? measure(`[ ${clean(props.flag).toUpperCase()} ]`, 32, {font: F.mono, weight: 700, track: .04}) + 32 : 0;
    const tag = cw ? chip(st, p.body, x + w - 28 - cw / 2, ry + 104, clean(props.flag), {size: 32, filled: true}) : null;
    return {d, p, f, fig, cap, bar, tag, k, ry, land: at + (n - 1 - k) * every};
  });
  return {seek(t) {
    top.seek(t, life, .24);
    for (const r of rows) {
      const u = t - r.land, q = glide(span(u, 0, .5)), hero = r.k === 0, g = hero ? span(u, .02, .3) : 0, jit = g > 0 && g < 1 ? (hash(Math.floor(t * 30), 5) - .5) * 26 : 0;
      r.p.seek(u, life - r.land, .24);
      r.fig.attr('transform', `translate(${jit.toFixed(1)} 0)`);
      r.fig.text(fmt(r.d.value * q)).attr('fill', hero && u > .45 ? r.f.accent : r.f.fg).attr('opacity', flick(u, .1));
      r.bar.set(r.d.value / max * q); r.cap.attr('opacity', flick(u, .18));
      if (r.tag) { r.tag.set(span(u, .42, .3)); if (u > .75) r.tag.g.attr('opacity', blink(t, 1.4) < 1 ? .65 : 1); }
    }
  }};
}

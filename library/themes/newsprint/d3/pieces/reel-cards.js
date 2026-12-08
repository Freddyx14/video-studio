import {card, sway, enter, num, say, rect, slab, picture, tape, rubber, loadImages, glide, span, pop, fade, fit, C, F} from './_card.js';

// Up to five reels as taped photo prints on the wall: the best one (largest final figure) is a big print at the left
// with its figure under it, the others a 2 x 2 of smaller prints, each with picture, title, figure and a row of mini
// columns of its views over time (own scale from zero; the figures are what compare). Prints are slapped on one after
// another; at `flagAt` the best print's figure turns red and a rubber stamp (`flag`) slams onto it.
// Props: title, unit, note, index, field, clear, items [{label, values}], images (by item), decimals, prefix, suffix,
// flag, flagAt, drawFor. The default data is a shape, not a measurement.
export const meta = {duration: 3, live: true};
export const defaults = {title: 'Which reels *worked*', unit: 'Illustrative · views, thousands', note: 'Illustrative · not real data', index: '11', field: 'paper', clear: false, decimals: 0, prefix: '', suffix: 'K', flag: 'Worked', flagAt: 1.3, drawFor: .55, images: [],
  items: [{label: 'Reel one', values: [12, 30, 64, 96]}, {label: 'Reel two', values: [30, 38, 44, 52]}, {label: 'Reel three', values: [22, 30, 41, 47]}, {label: 'Reel four', values: [18, 24, 31, 39]}, {label: 'Reel five', values: [9, 15, 22, 28]}]};

export async function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, d3 = window.d3;
  const order = (props.items ?? []).map((d, i) => ({...d, i, last: d.values.at(-1)})).sort((a, b) => b.last - a.last).slice(0, 5), imgs = await loadImages(order.map(d => props.images?.[d.i] ?? null), 400, 460);
  const fmt = v => `${props.prefix ?? ''}${v.toFixed(props.decimals ?? 0)}${props.suffix ?? ''}`, tints = ['plaid', 'wall', 'skin', 'shade', 'hair'];
  const Y0 = pg.y0 + 12, HW = 370, gap = 22, SW = (pg.w - HW - gap * 2) / 2, HH = pg.y1 - Y0, SH = (HH - gap) / 2;
  const cards = order.map((d, k) => {
    const hero = k === 0, x = hero ? pg.x0 : pg.x0 + HW + gap + ((k - 1) % 2) * (SW + gap), y = hero ? Y0 : Y0 + Math.floor((k - 1) / 2) * (SH + gap), w = hero ? HW : SW, h = hero ? HH : SH, c = g.append('g');
    slab(st, c, x, y, w, h, {r: 10});
    const p = 14, ph = hero ? h - 232 : h - 136;
    picture(st, c, {x: x + p, y: y + p, w: w - p * 2, h: ph, image: imgs[k], tint: tints[k % 5], border: false, radius: 4});
    tape(c, x + w / 2, y + 2, {w: hero ? 160 : 104, h: hero ? 38 : 28, rot: k % 2 ? 6 : -5, color: C.blush});
    const ty = y + p + ph;
    say(c, x + p + 4, ty + (hero ? 62 : 40), d.label, w - p * 2 - 8, {size: hero ? 44 : 28});
    const value = num(c, x + p + 2, y + h - (hero ? 44 : 24), fmt(0), {size: hero ? 112 : 52});
    const n = d.values.length, top = d3.max(d.values) || 1, mw = hero ? Math.min(n * 34, 180) : 76, mx = x + w - p - mw - (hero ? 12 : 0);
    const cols = d.values.map((v, j) => {
      const b = hero ? y + p + ph - 14 : y + h - 24, mh = hero ? 120 : 46;
      return {h: Math.max(8, mh * v / top), b, r: rect(c, mx + j * mw / n, b, mw / n - 5, 0, hero ? C.card : j === n - 1 ? C.crimson : C.ink, 4)};
    });
    return {d, c, value, cols, hero, x, y, w, h, ph, at: .14 + k * .1, rest: [-1.4, 2, -1.4, -2, 1.5][k]};
  });
  const hero = cards[0], sx = hero ? hero.x + hero.w / 2 : 0, sy = hero ? hero.y + hero.ph * .3 : 0;
  const sz = hero ? Math.min(56, fit(String(props.flag ?? '').toUpperCase(), hero.w - 100, 56, {font: F.grot, weight: 900})) : 0;
  const stamp = hero && props.flag ? rubber(hero.c, sx, sy, props.flag, {size: sz, color: C.crimson, rot: -6}) : null;
  const plate = stamp ? hero.c.insert('rect', () => stamp.g.node()).attr('x', sx - stamp.w / 2 - 9).attr('y', sy - stamp.h / 2 - 9).attr('width', stamp.w + 18).attr('height', stamp.h + 18).attr('rx', 14).attr('fill', C.card).attr('transform', `rotate(-6 ${sx} ${sy})`) : null;
  const flagAt = props.flagAt ?? 1.3, drawFor = props.drawFor ?? .55;
  return {seek(t) {
    pg.seek(t);
    cards.forEach((c, i) => {
      const q = glide(span(t, c.at + .15, drawFor));
      enter(c.c, t, c.at, c.x + c.w / 2, c.y + c.h / 2, {tilt: 15, dy: -90, from: 1.2, rest: c.rest + sway(t, i, 1.7) * .6, seed: i});
      c.value.text(fmt(c.d.last * q)).attr('fill', c.hero && t > flagAt + .12 ? ink.hot : C.ink);
      c.cols.forEach((b, j) => { const h = b.h * pop(t, c.at + .15 + j * .07, .4); b.r.attr('y', b.b - h).attr('height', Math.max(0, h)); });
    });
    stamp?.set(span(t, flagAt, .24)); plate?.attr('opacity', fade(t, flagAt + .14, .08));
  }};
}

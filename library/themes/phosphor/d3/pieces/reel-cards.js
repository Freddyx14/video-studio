import {card, grow, flick, fmt, mono, cut, monoFit, box, frame, stroke, picture, loadImages, reticle, chip, blink, smooth, span} from './_card.js';

// A wall of monitor feeds: the best reel (largest final figure) is the large screen at the left with its stepped
// signal trace and big readout; the others are a 2 x 2 of small feeds, each with a REC cell, name, figure and its own
// trace. Screens open from a bright line one after another, traces write and figures count; at `flagAt` a reticle
// locks on the best feed and a [ word ] chip lands. Each trace is on its own scale from zero (a sparkline); the
// figures are what compare. Up to five items. Props: title, unit, note, index, field, clear, items [{label, values}],
// images (by item), decimals, prefix, suffix, flag, flagAt, drawFor. The default data is a shape, not a measurement.
export const meta = {duration: 3, live: true};
export const defaults = {title: 'Which reels *worked*', unit: 'watch feeds --all', note: 'Illustrative · not real data', index: '11', field: 'paper', clear: false, decimals: 0, prefix: '', suffix: 'K', flag: 'Worked', flagAt: 1.3, drawFor: .55, images: [],
  items: [{label: 'reel_one', values: [12, 30, 64, 96]}, {label: 'reel_two', values: [30, 38, 44, 52]}, {label: 'reel_three', values: [22, 30, 41, 47]}, {label: 'reel_four', values: [18, 24, 31, 39]}, {label: 'reel_five', values: [9, 15, 22, 28]}]};

export async function mount(el, props = defaults) {
  const order = (props.items ?? []).map((d, i) => ({...d, i, last: d.values.at(-1)})).sort((a, b) => b.last - a.last).slice(0, 5), imgs = await loadImages(order.map(d => props.images?.[d.i] ?? null), 400, 460);
  const pg = card(el, props), {ink, body: g, st} = pg, tints = ['plaid', 'wall', 'skin', 'shade', 'hair'];
  const f = v => fmt(v, {prefix: props.prefix, suffix: props.suffix, decimals: props.decimals ?? 0});
  const Y0 = pg.y0 + 8, HW = 390, gap = 20, TH = pg.y1 - Y0, SW = (pg.w - HW - gap * 2) / 2, SH = (TH - gap) / 2;
  const cards = order.map((d, k) => {
    const hero = k === 0, x = hero ? pg.x0 : pg.x0 + HW + gap + ((k - 1) % 2) * (SW + gap), y = hero ? Y0 : Y0 + Math.floor((k - 1) / 2) * (SH + gap), w = hero ? HW : SW, h = hero ? TH : SH, c = g.append('g'), s = c.append('g');
    box(s, x, y, w, h, ink.bg); frame(s, x, y, w, h, ink.line, 2);
    const ph = hero ? h - 212 : h - 148; picture(st, s, {x: x + 8, y: y + 8, w: w - 16, h: ph, image: imgs[k], tint: tints[k % 5], border: false, seed: d.i + 2});
    box(s, x + 8, y + 8, w - 16, 40, ink.bg, .8); const rec = box(s, x + 18, y + 20, 15, 15, ink.accent);
    const name = String(d.label).toLowerCase().replace(/\s+/g, '_'); mono(s, x + 42, y + 37, cut(name, w - 56, 24), {size: 24, color: ink.fg});
    const fs = monoFit(f(d.last), w - 28, hero ? 84 : 44, 24, 700), fig = mono(s, x + 14, y + h - 14, f(0), {size: fs, weight: 700, color: ink.fg});
    const cy1 = y + ph + 8 + (hero ? 96 : 58), chh = hero ? 74 : 40, K = d.values.length, mx = Math.max(1, ...d.values), px = j => x + 12 + (w - 24) * j / Math.max(1, K - 1), py = v => cy1 - chh * v / mx;
    let path = `M${px(0)} ${py(d.values[0])}`; for (let j = 1; j < K; j++) path += `H${(px(j - 1) + px(j)) / 2}V${py(d.values[j])}`; path += `H${px(K - 1)}`;
    const cid = st.uid('rc'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x).attr('y', cy1 - chh - 10).attr('height', chh + 18).attr('width', 0), cg = s.append('g').attr('clip-path', `url(#${cid})`);
    const area = cg.append('path').attr('d', `${path}V${cy1}H${px(0)}Z`), ln = stroke(cg, path, ink.fg, hero ? 5 : 4);
    const scan = box(s, x + 8, y + 48, w - 16, 3, ink.accent, 0);
    return {d, c, s, fig, rec, cr, area, ln, scan, hero, x, y, w, h, ph, at: pg.T + k * .1};
  });
  const H = cards[0], lock = H ? reticle(g, H.x, H.y, H.w, H.h, {from: 34, len: 44, width: 7}) : null;
  const cp = H && props.flag ? chip(st, g, H.x + H.w / 2, H.y + H.ph - 34, props.flag, {size: 34, filled: true}) : null;
  const flagAt = props.flagAt ?? 1.3, drawFor = props.drawFor ?? .55;
  return {seek(t) {
    pg.seek(t); const on = t >= flagAt ? flick(t, flagAt) : 0;
    cards.forEach((c, k) => {
      const a = grow(t, c.at, .26), q = smooth(span(t, c.at + .15, drawFor)), my = c.y + c.h / 2, hot = c.hero && on > .5;
      c.c.attr('opacity', t < c.at ? 0 : t > c.at + .15 && t < c.at + .19 ? .4 : 1); c.s.attr('transform', `translate(0 ${my}) scale(1 ${Math.max(.012, a).toFixed(3)}) translate(0 ${-my})`).attr('opacity', !c.hero && on > .5 ? .65 : 1);
      c.rec.attr('opacity', blink(t + k * .13, 1.1)); c.cr.attr('width', c.w * q); c.fig.text(f(c.d.last * q)).attr('fill', hot ? ink.accent : ink.fg);
      c.ln.attr('stroke', hot ? ink.accent : ink.fg); c.area.attr('fill', hot ? ink.accent : ink.faint).attr('opacity', hot ? .22 : 1);
      c.scan.attr('y', c.y + 48 + (((t * .55 + k * .37) % 1) * (c.ph - 44))).attr('opacity', a >= 1 ? .35 : 0);
    });
    lock?.set(span(t, flagAt, .35)); cp?.set(span(t, flagAt + .12, .3));
  }};
}

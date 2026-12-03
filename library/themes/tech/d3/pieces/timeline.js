import {card, heavy, C, STEP, unit, photo, label, rule, fx, up, span, snap, glide, spring, wrap, fit} from './_card.js';

// A timeline as a row of glass cards: a line draws across, then a short accent marker glides from event to event on the beat.
// Each event card is ONE unit (optional image, year, caption) that springs up above the line as the marker reaches it, with a
// short tick down to the line. items: [{label (year), text, image?}].
export const meta = {duration: 7};
export const defaults = {title: 'How it grew', unit: 'Milestones', clear: false,
  items: [{label: '2019', text: 'First upload'}, {label: '2020', text: 'First thousand'}, {label: '2022', text: 'Went full time'}, {label: '2023', text: 'First sponsor'}, {label: '2025', text: 'One million'}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, items = (props.items ?? []).slice(0, 6), n = Math.max(1, items.length);
  const x0 = 70, x1 = 930, y = 760, slot = (x1 - x0) / n, cw = Math.min(160, slot * .9), top = 290, ch = y - 40 - top;
  const line = rule(root, x0, y, x1, y, {width: 5, color: C.accent});
  const ys = Math.min(50, fit(items.map(d => up(d.label)).sort((a, b) => b.length - a.length)[0] ?? 'X', cw - 24, 50, {track: .01}));
  const ev = items.map((d, i) => {
    const cx = x0 + slot * (i + .5), x = cx - cw / 2, H = d.image ? ch : 210, top = y - 40 - H, u = unit(st, root, {x, y: top, w: cw, h: H, r: 36, from: [0, 36]});
    const ph = photo(st, u.g, {x: x + 10, y: top + 10, w: cw - 20, h: H * .5, r: 28, image: d.image ?? null, wash: .15});
    const yy = ph ? top + H * .5 + 10 + ys + 14 : top + 26 + ys;
    heavy(u.g, cx, yy, up(d.label), ys, {anchor: 'middle'});
    const lines = wrap(up(d.text ?? ''), 17, cw - 24, {font: '"Inter Tight"', weight: 600, track: .22}).slice(0, 4);
    label(u.g, cx, yy + 40, lines.join('\n'), {size: 17, anchor: 'middle', track: .22, color: C.dim});
    u.g.append('line').attr('x1', cx).attr('x2', cx).attr('y1', y - 40).attr('y2', y).attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    return {cx, u, at: T + .45 + i * STEP * 2.5};
  });
  const mark = root.append('rect').attr('width', 54).attr('height', 12).attr('rx', 6).attr('x', -27).attr('y', -6).attr('fill', C.white).attr('filter', fx('glow'));
  return {seek(t) {
    c.seek(t);
    line.draw(snap(span(t, T - .1, STEP * 4)));
    let mx = ev[0]?.cx ?? x0;
    ev.forEach((e, i) => {
      const prev = ev[i - 1]?.cx ?? x0, a = snap(span(t, e.at - STEP, STEP * 1.8)); if (t >= e.at - STEP) mx = prev + (e.cx - prev) * a;
      e.u.set(span(t, e.at, .75));
    });
    mark.attr('transform', `translate(${mx} ${y})`).attr('opacity', glide(span(t, T + .3, .4)));
  }};
}

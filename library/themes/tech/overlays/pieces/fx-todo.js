import {C, F, stage, unit, label, fx, span, glide, snap, settle, up, measure} from '../../kit.js';

// A checklist card under the speaker's chin; each line is ticked off in turn (circle fills, tick draws, the line strikes and dims).
// The card and everything on it spring in and out as one unit. Props: title, items (up to 4 strings), y (card top).
export const meta = {duration: 4.2, live: true};
export const defaults = {title: 'TO DO', items: ['Cut the dead air', 'Add the captions', 'Grade the colour'], y: 1060};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, items = p.items.slice(0, 4), n = items.length;
  const x = 110, w = W - 220, y = p.y, head = 92, rh = Math.min(88, (1440 - y - head - 26) / n), h = head + n * rh + 26;
  const u = unit(st, st.root, {x, y, w, h, from: [0, 36]}), g = u.g;
  label(g, x + 44, y + 58, up(p.title), {size: 24, track: .34, color: 'dim'});
  const cnt = label(g, x + w - 44, y + 58, '', {size: 26, anchor: 'end', font: F.mono, weight: 700, track: .04, color: 'accent'});
  const rows = items.map((s, i) => {
    const cy = y + head + i * rh + rh / 2, tx = x + 118, size = 36, tw = measure(s, size, {font: F.head, weight: 700, track: .01});
    g.append('circle').attr('cx', x + 66).attr('cy', cy).attr('r', 27).attr('fill', 'none').attr('stroke', C.white).attr('stroke-opacity', .35).attr('stroke-width', 3);
    const fill = g.append('circle').attr('cx', x + 66).attr('cy', cy).attr('r', 27).attr('fill', C.accent).attr('filter', fx('glow'));
    const tick = g.append('path').attr('d', `M${x + 55} ${cy + 1} L${x + 63} ${cy + 10} L${x + 78} ${cy - 9}`).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('stroke-dasharray', 40);
    const txt = label(g, tx, cy + 13, s, {size, weight: 700, font: F.head, track: .01});
    const strike = g.append('rect').attr('x', tx - 4).attr('y', cy - 2).attr('height', 5).attr('rx', 2.5).attr('fill', C.accent);
    return {fill, tick, txt, strike, tw, at: 1 + i * .8};
  });
  const life = props.life ?? meta.duration, out = Math.max(3, life - .5);
  return {seek(t) {
    u.set(span(t, .1, .7), span(t, out, .4));
    let done = 0;
    for (const r of rows) {
      const a = span(t, r.at, .35), s = span(t, r.at + .25, .35); if (a >= 1) done++;
      r.fill.attr('r', 27 * Math.max(0, settle(a))).attr('opacity', a > 0 ? 1 : 0);
      r.tick.attr('stroke-dashoffset', 40 * (1 - snap(s))).attr('opacity', s > 0 ? 1 : 0);
      r.strike.attr('width', (r.tw + 8) * snap(span(t, r.at + .1, .4)));
      r.txt.attr('opacity', 1 - .45 * glide(span(t, r.at + .3, .3)));
    }
    cnt.text(`${done}/${n}`);
  }};
}

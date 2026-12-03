import {C, stage, board, unit, word, label, corners, fit, capH, up, pad, span, snap} from '../../kit.js';

// A list. The title builds at the top; each item lands on its beat as its own frosted row card with a numbered accent
// tile; the newest row keeps the accent edge. `step` is the time between items.
export const meta = {duration: 6, live: true};
export const defaults = {title: 'THE PLAN', kicker: 'FOUR MOVES', items: ['FIND THE HOOK', 'WRITE IT SHORT', 'CUT THE FLUFF', 'POST IT TODAY'], labels: [], step: .8, field: 'charcoal'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), b = board(st), items = [].concat(props.items).map(up).slice(0, 7), n = items.length;
  const tsize = fit(up(props.title), 900, 128, {track: .03}), title = word(b, up(props.title), 90, 440, tsize, {anchor: 'start', seed: 3, track: .03, color: st.fg, glow: false});
  const kick = props.kicker ? label(b, 92, 440 - capH(tsize) - 36, up(props.kicker), {size: 27, track: .32, color: C.accent, weight: 700}) : null;
  const gap = 24, rowH = Math.min(190, (920 - gap * (n - 1)) / n), top = 520, tile = rowH - 48;
  const isize = Math.min(fit(items, 900 - tile - 120, 62, {track: .02}), rowH * .36), step = props.step ?? .8, at0 = .8;
  const rows = items.map((it, i) => {
    const y = top + i * (rowH + gap), u = unit(st, b, {x: 90, y, w: 900, h: rowH, r: Math.min(46, rowH * .34), from: [90, 0]});
    const edge = u.g.append('rect').attr('x', 90).attr('y', y).attr('width', 900).attr('height', rowH).attr('rx', Math.min(46, rowH * .34)).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3).attr('filter', st.url('glowSoft'));
    u.g.append('rect').attr('x', 114).attr('y', y + 24).attr('width', tile).attr('height', tile).attr('rx', Math.min(30, tile * .3)).attr('fill', C.accent);
    label(u.g, 114 + tile / 2, y + rowH / 2 + tile * .13, pad(i + 1), {size: tile * .36, anchor: 'middle', track: 0, weight: 900, color: C.ink, font: 'Montserrat'});
    const w = word(u.g, it, 114 + tile + 40, y + rowH / 2 + capH(isize) / 2, isize, {anchor: 'start', seed: i + 4, track: .02, color: st.fg, glow: false});
    return {u, w, edge, at: at0 + i * step};
  });
  const cl = corners(st, st.root, props.labels), out = Math.max(at0 + n * step + .8, meta.duration - .55);
  return {seek(t) {
    st.tick(t);
    const gone = span(t, out, .4);
    title.seek(t, {at: .1, step: .04, out}); kick?.attr('opacity', snap(span(t, .3, .35)) * (1 - gone));
    rows.forEach((r, i) => {
      r.u.set(span(t, r.at, .6), span(t, out + i * .04, .35)); r.w.seek(t, {at: r.at + .12, step: .02, hold: .06});
      r.edge.attr('opacity', snap(span(t, r.at, .3)) * (i < n - 1 ? 1 - snap(span(t, r.at + step, .3)) : 1));
    });
    cl(t, .4, out);
  }};
}

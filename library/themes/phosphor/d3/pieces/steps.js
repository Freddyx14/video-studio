import {card, fade, flick, mono, cut, monoW, stroke, span, mix, C} from './_card.js';

// A node graph: each step is a numbered hex node, alternating left and right down the screen; a signal pulse travels
// the wire to the next node, which flickers on, fills lime and prints its step. Pulses keep running when it is whole.
// With `times` (seconds, e.g. when each step is spoken) each waits for its cue.
// Props: title, unit, items ['step', ...] or [{label, detail}], times, note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'How a reel gets *made*', unit: 'run pipeline.sh', note: false, index: '09', field: 'paper', clear: false, times: null,
  items: [{label: 'Record one take', detail: '01'}, {label: 'Send it over', detail: '02'}, {label: 'Approve the storyboard', detail: '03'}, {label: 'Post the reel', detail: '04'}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g} = pg, items = props.items.map(d => typeof d === 'string' ? {label: d} : d), n = items.length;
  const top = pg.y0 + 8, pitch = Math.min(180, (pg.y1 - top) / n), R = Math.min(56, pitch * .38), xs = i => i % 2 ? pg.x1 - R - 14 : pg.x0 + R + 14, ys = i => top + pitch * (i + .5);
  const hex = (x, y, r) => `M${[0, 1, 2, 3, 4, 5].map(k => { const a = k * Math.PI / 3; return `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }).join('L')}Z`;
  const wires = items.slice(1).map((_, k) => {
    const i = k + 1, a = [xs(i - 1), ys(i - 1) + R * .87], b = [xs(i), ys(i)], side = i % 2 ? -1 : 1, pts = [a, [a[0], b[1]], [b[0] + side * R, b[1]]];
    const len = [Math.abs(pts[1][1] - a[1]), Math.abs(pts[2][0] - pts[1][0])], L = len[0] + len[1];
    const d = `M${pts.map(p => p.join(' ')).join('L')}`; stroke(g, d, ink.faint, 3).attr('stroke-dasharray', '6 8');
    const at = q => { const s = q * L; return s <= len[0] ? [a[0], mix(a[1], pts[1][1], s / (len[0] || 1))] : [mix(pts[1][0], pts[2][0], (s - len[0]) / (len[1] || 1)), pts[1][1]]; };
    return {live: stroke(g, d, ink.accent, 4).attr('stroke-dasharray', `${L} ${L}`), L, at, dot: g.append('rect').attr('width', 16).attr('height', 16).attr('fill', ink.fg)};
  });
  // the step's words sit beside its node, on a plate that breaks the wire behind them
  const room = pg.w - R * 2 - 90, longest = Math.max(...items.map(d => monoW(d.label.toLowerCase(), 100))), size = Math.max(28, Math.min(40, 100 * room / longest));
  const nodes = items.map((d, i) => {
    const x = xs(i), y = ys(i), right = i % 2 === 1, grp = g.append('g');
    const glow = stroke(grp, hex(x, y, R + 12), ink.accent, 2), body = stroke(grp, hex(x, y, R), ink.accent, 4).attr('fill', ink.bg);
    const num = mono(grp, x, y + R * .27, String(i + 1).padStart(2, '0'), {size: R * .74, weight: 700, anchor: 'middle', color: ink.accent});
    const tx = right ? x - R - 32 : x + R + 32, s = cut(d.label.toLowerCase(), room, size), w = monoW(s, size);
    grp.append('rect').attr('x', right ? tx - w - 10 : tx - 10).attr('y', y - 18 - size * .85).attr('width', w + 20).attr('height', size * 1.15).attr('fill', ink.bg).attr('fill-opacity', .94);
    const label = mono(grp, right ? tx - w : tx, y - 18, '', {size, color: ink.fg});
    const detail = d.detail && !/^\d\d$/.test(d.detail) ? d.detail : null;
    const status = mono(grp, tx, y + 36, '', {size: 26, anchor: right ? 'end' : 'start', color: ink.mute});
    return {grp, glow, body, num, label, s, status, detail, at: props.times?.[i] ?? pg.T + i * .34};
  });
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .12));
    wires.forEach((w, k) => {
      const to = nodes[k + 1].at, q = span(t, to - .26, .26); w.live.attr('stroke-dashoffset', w.L * (1 - q));
      const p = w.at(t > to + .1 ? (t * .9 + k * .3) % 1 : q); w.dot.attr('x', p[0] - 8).attr('y', p[1] - 8).attr('opacity', q > 0 ? .95 : 0);
    });
    nodes.forEach((r, i) => {
      const current = t >= r.at && (i === n - 1 || t < nodes[i + 1].at);
      r.grp.attr('opacity', t < r.at ? .28 * fade(t, pg.T, .2) : flick(t, r.at));
      r.body.attr('fill', current ? ink.accent : ink.bg); r.num.attr('fill', current ? C.night : ink.accent);
      r.glow.attr('opacity', current ? ((t * 1.4) % 1 < .5 ? .9 : .3) : 0);
      r.label.text(r.s.slice(0, Math.round(r.s.length * span(t, r.at + .04, .3))));
      r.status.text(t < r.at ? '' : r.detail ?? (t < r.at + .34 ? 'en curso...' : current && i === n - 1 ? '[ en vivo ]' : '[ listo ]')).attr('fill', current ? ink.accent : ink.mute);
    });
  }};
}

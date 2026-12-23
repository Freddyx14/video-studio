import {card, sourced, fade, grow, pop, sway, enter, fmt, num, fig, say, rect, dot, path, receiptPath, measure, C, F} from './_card.js';

// The receipt for the dead air: every pause that was cut from a recording is a line item, printed in the order it
// happened with its length; the longest few (`top`) get a blush highlighter swipe and red figures. At the foot the
// total removed counts up in heavy digits, and a red round sticker keeps the number of pauses. With
// `use: 'project'` the pauses are the real ones in this video's edit decision list (props.project.edl.pauses
// [{from, to}]); otherwise `pauses` (seconds each) is printed and the section strip should say it is illustrative.
// Props: title, unit, use ('project' | ''), pauses [...], top, caption, countLabel, suffix, decimals, ends [first, last]
// (the receipt's column heads), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'The *dead air*, cut', unit: 'Illustrative · seconds per pause', note: 'Illustrative data', index: '11', field: 'paper', clear: false, use: '', top: 3, caption: 'seconds removed', countLabel: 'pauses cut', suffix: ' s', decimals: 1, ends: ['Start of take', 'End'],
  pauses: [2.1, 3.4, 1.2, .6, 4.8, 2.2, .9, 3.1, 1.7, 6.2]};

export function mount(el, props = defaults) {
  const edl = props.use === 'project' ? props.project?.edl : null, real = Boolean(edl?.pauses?.length);
  const pg = card(el, sourced(props, defaults, real, {unit: 'Esta toma · segundos por pausa', note: 'De la lista de cortes de este video'})), {ink, body: g, st} = pg, d3 = window.d3;
  const data = (real ? edl.pauses.map(p => p.to - p.from) : props.pauses).map((v, i) => ({v, i})), n = data.length, total = d3.sum(data, d => d.v), p = {decimals: props.decimals ?? 1, suffix: ''};
  const hot = new Set([...data].sort((a, b) => b.v - a.v).slice(0, props.top ?? 3).map(d => d.i));
  const X = pg.x0 + 14, W = pg.w - 28, Y = pg.y0 + 4, H = pg.y1 - Y - 12, sheet = g.append('g');
  path(sheet, receiptPath(X, Y, W, H, {tooth: 30, depth: 15}), {fill: C.card}).attr('filter', st.url('lift'));
  (props.ends ?? []).slice(0, 2).forEach((s, i) => fig(sheet, i ? X + W - 34 : X + 34, Y + 40, i ? `${s} ↓` : `↓ ${s}`, {size: 24, anchor: i ? 'end' : 'start', color: C.mute}));
  const listY = Y + 56, listH = H - 56 - 170, MAX = 24;
  const shown = n > MAX ? [...data].sort((a, b) => b.v - a.v).slice(0, MAX).sort((a, b) => a.i - b.i) : data;
  const m = shown.length, cols = m > 6 ? 2 : 1, per = Math.ceil(m / cols), pitch = Math.min(64, listH / per), cw = (W - 68 - (cols - 1) * 56) / cols, z = Math.max(24, Math.min(30, pitch * .6));
  const rows = shown.map((d, j) => {
    const x = X + 34 + Math.floor(j / per) * (cw + 56), y = listY + (j % per) * pitch, by = y + pitch / 2 + z * .35, isHot = hot.has(d.i), row = sheet.append('g');
    const swipe = isHot ? rect(row, x - 10, y + 3, 0, pitch - 6, C.blush, 8) : null;
    const name = `pausa ${String(d.i + 1).padStart(2, '0')}`, value = fmt(d.v, p) + 's', o = {font: F.mono, weight: 700, track: .02};
    fig(row, x, by, name, {size: z, weight: isHot ? 700 : 500}); fig(row, x + cw, by, value, {size: z, weight: 700, anchor: 'end', color: isHot ? ink.hot : C.ink});
    const a = x + measure(name, z, o) + 14, b = x + cw - measure(value, z, o) - 16; if (b - a > 14) path(row, `M${a} ${by - 4}H${b}`, {stroke: C.rule, width: 4, dash: '0 12'});
    return {row, swipe};
  });
  if (cols > 1) path(sheet, `M${X + W / 2} ${listY + 6}V${listY + per * pitch - 6}`, {stroke: C.fog, width: 3, dash: '8 8'});
  const fy = Y + H - 158;
  path(sheet, `M${X + 30} ${fy}H${X + W - 30}`, {stroke: C.ink, width: 4, dash: '12 10'});
  const big = num(sheet, X + 34, fy + 108, '', {size: 100}); say(sheet, X + 36, fy + 142, props.caption, 340, {size: 26, weight: 700, color: C.umber});
  const code = sheet.append('g'); for (let i = 0, bx = X + 430; bx < X + 590; i++) { const bw = 3 + (i * 5 % 4) * 2.4; rect(code, bx, fy + 40, bw, 70, C.ink); bx += bw + 5; }
  const seal = g.append('g'), sx = X + W - 106, sy = fy + 66; dot(seal, sx, sy, 94, ink.hot).attr('filter', st.url('lift')); dot(seal, sx, sy, 82, 'none').attr('stroke', C.card).attr('stroke-width', 3).attr('stroke-dasharray', '7 8');
  const cnt = num(seal, sx, sy + 10, '', {size: 68, anchor: 'middle', color: C.card}); say(seal, sx, sy + 46, props.countLabel, 138, {size: 24, weight: 800, anchor: 'middle', color: C.card});
  return {seek(t) {
    pg.seek(t); enter(sheet, t, pg.T - .1, 500, Y + H / 2, {tilt: 3, dy: 140, from: .85, rest: sway(t, 2, 1.2) * .3});
    const step = .75 / Math.max(1, m);
    rows.forEach((r, j) => { const at = pg.T + .1 + j * step, q = pop(t, at, .3); r.row.attr('opacity', fade(t, at, .08)).attr('transform', `translate(${((1 - q) * -34).toFixed(1)} 0)`); r.swipe?.attr('width', (cw + 20) * grow(t, pg.T + .95 + j * .02, .28)); });
    const q = grow(t, pg.T + .15, .85); big.text(fmt(total * q, p) + (props.suffix ?? '')); cnt.text(Math.round(n * q)); code.attr('opacity', fade(t, pg.T + .5));
    enter(seal, t, pg.T + .8, sx, sy, {tilt: 60, dy: -40, from: 1.8, rest: -8 + sway(t, 1, 2.4) * 3});
  }};
}

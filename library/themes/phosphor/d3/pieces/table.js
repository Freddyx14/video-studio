import {card, grow, flick, mono, cut, monoFit, box, frame, stroke, brackets, decode, span} from './_card.js';

// A memory matrix: every value sits in its own outlined cell; a scan bar steps down the rows and each cell decodes
// from scrambled glyphs into its value. One column (the last by default) is wired in lime and framed by brackets.
// Props: title, unit, columns ['', 'Before', 'After'] (the first heads the names), rows [{label, values: [...]}]
// (values are printed as given), highlight (column index among the values; the last by default), note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'One reel, *two* ways', unit: 'diff --manual --claude', note: 'Illustrative data', index: '08', field: 'paper', clear: false, highlight: null,
  columns: ['', 'By hand', 'With it'], rows: [{label: 'Editing', values: ['3 h', '4 min']}, {label: 'Captions', values: ['40 min', '0']}, {label: 'Graphics', values: ['2 h', '6 min']}, {label: 'Cost', values: ['$120', '$0']}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g} = pg, rows = props.rows, n = rows.length, k = Math.max(1, ...rows.map(r => r.values.length)), hi = props.highlight ?? k - 1;
  const nameW = Math.min(340, Math.max(260, pg.w * .34)), colW = (pg.w - nameW) / k, top = pg.y0 + 66, pitch = Math.min(128, (pg.y1 - top - 12) / n), gap = 12;
  const X = j => pg.x0 + nameW + j * colW;
  const heads = (props.columns ?? []).map((c, j) => { const s = String(c).toLowerCase(), w = (j ? colW : nameW) - 16, fs = monoFit(s, w, 30, 24, 700); return mono(g, j ? X(j - 1) + colW / 2 : pg.x0, pg.y0 + 40, cut(s, w, fs, 700), {size: fs, weight: 700, anchor: j ? 'middle' : 'start', color: j - 1 === hi ? ink.accent : ink.sub}); });
  const scan = box(g, pg.x0, top, pg.w, pitch - gap, ink.accent, 0);
  const list = rows.map((r, i) => {
    const y = top + i * pitch, h = pitch - gap, grp = g.append('g'), ls = monoFit(r.label.toLowerCase(), nameW - 40, 34);
    stroke(grp, `M${pg.x0} ${y + h / 2}h16`, ink.accent, 4);
    mono(grp, pg.x0 + 28, y + h / 2 + 11, cut(r.label.toLowerCase(), nameW - 40, ls), {size: ls, color: ink.fg});
    const cells = r.values.map((v, j) => {
      const hot = j === hi, s = String(v), vs = monoFit(s, colW - 40, hot ? 46 : 40, 24, 700), c = grp.append('g');
      box(c, X(j) + 6, y, colW - 12, h, ink.bg); box(c, X(j) + 6, y, colW - 12, h, hot ? ink.accent : ink.faint, hot ? .13 : .3); frame(c, X(j) + 6, y, colW - 12, h, hot ? ink.accent : ink.line, 2);
      for (let m = 0; m < 3; m++) box(c, X(j) + 14 + m * 10, y + 8, 5, 5, hot ? ink.accent : ink.line);
      return {s: cut(s, colW - 34, vs, 700), t: mono(c, X(j) + colW / 2, y + h / 2 + vs * .35, '', {size: vs, weight: 700, anchor: 'middle', color: hot ? ink.accent : ink.fg})};
    });
    return {grp, cells, at: pg.T + .08 + i * .17};
  });
  const lock = brackets(g, X(hi), top, colW, n * pitch - gap, {gap: 4, len: 30});
  return {seek(t) {
    pg.seek(t); heads.forEach((h, j) => h.attr('opacity', flick(t, pg.T + j * .06)));
    let cur = -1; list.forEach((r, i) => { if (t >= r.at) cur = i; });
    const end = list[n - 1].at + .45, idle = t > end ? Math.floor((t - end) * 2.2) % n : cur;
    scan.attr('opacity', cur < 0 ? 0 : .12).attr('y', top + Math.max(0, idle) * pitch);
    list.forEach((r, i) => { r.grp.attr('opacity', flick(t, r.at)); r.cells.forEach((c, j) => c.t.text(decode(c.s, span(t, r.at + .06 + j * .09, .32), t, i * 7 + j))); });
    const q = grow(t, pg.T + .1 + n * .17, .4), d = (1 - q) * 40; lock.set(X(hi) - d, top - d, colW + d * 2, n * pitch - gap + d * 2); lock.g.attr('opacity', q > 0 ? (q < .4 ? .3 : 1) : 0);
  }};
}

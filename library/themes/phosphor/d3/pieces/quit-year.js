import {card, fade, flick, mono, cut, box, stroke, chip, span, clamp, monoW} from './_card.js';

// A year of killed processes: a hex-dump matrix, one row per attempt, one column of cells per week of a 52-week year
// (month letters on top). Each attempt's cells light lime for its few weeks, then it is killed: a struck ✕ lands, its
// cells drop to grey and a SIGKILL line is logged. All the other cells stay dark. The empty matrix is the point.
// Props: title, unit, tries [{label, start (week 0-51), weeks}], rowAt (s, first row), step (s between rows),
// growFor (s a run takes to light), quitAt (s after its row arrives that the ✕ lands), note, index, field, clear.
export const meta = {duration: 4.5};
export const defaults = {title: 'Six tries, *one* year', unit: 'ps --year --status killed', note: 'Illustrative', index: '06', field: 'paper', clear: false,
  rowAt: .3, step: .35, growFor: .3, quitAt: .45,
  tries: [0, 9, 18, 27, 36, 45].map((s, i) => ({label: `try_0${i + 1}`, start: s, weeks: 3}))};

const MONTHS = 'JFMAMJJASOND';

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, pg = card(el, p), {ink, body: g, st} = pg, tries = p.tries, n = tries.length;
  const tx0 = pg.x0 + 170, tw = pg.x1 - tx0, wk = tw / 52, top = pg.y0 + 46, rowH = Math.min(92, (pg.y1 - top - 62) / n), ch = Math.min(15, (rowH - 16) / 4);
  const months = [...MONTHS].map((m, i) => mono(g, tx0 + (i + .5) * tw / 12, top - 10, m, {size: 28, anchor: 'middle', color: ink.sub}));
  const rows = tries.map((d, i) => {
    const cy = top + 8 + (i + .5) * rowH, grp = g.append('g'), label = String(d.label).toLowerCase().replace(/\s+/g, '_');
    const name = mono(grp, pg.x0, cy + 10, cut(label, 156, 28), {size: 28, color: ink.fg});
    const cells = Array.from({length: 52}, (_, w) => Array.from({length: 4}, (_, r) => box(grp, tx0 + w * wk + 1.5, cy - ch * 2 - 3 + r * (ch + 2), wk - 3, ch, ink.faint, .55)));
    const weeks = Math.max(1, d.weeks ?? 2), end = Math.min(52, d.start + weeks), kx = Math.min(pg.x1 - 20, tx0 + end * wk + 22);
    const kill = grp.append('g'); box(kill, kx - 20, cy - 22, 40, 44, ink.bg); stroke(kill, `M${kx - 13} ${cy - 13}l26 26M${kx + 13} ${cy - 13}l-26 26`, ink.fg, 6);
    return {grp, name, cells, d, end, kill, label, at: p.rowAt + i * p.step};
  });
  const log = mono(g, pg.x0, pg.y1 - 8, '', {size: 28, color: ink.sub});
  const word = '0 running', cp = chip(st, g, pg.x1 - (monoW(`[ ${word.toUpperCase()} ]`, 26, 700) + 26) / 2, pg.y1 - 18, word, {size: 26});
  return {seek(t) {
    pg.seek(t); months.forEach((m, i) => m.attr('opacity', flick(t, pg.T + i * .025)));
    let last = null;
    rows.forEach(r => {
      r.grp.attr('opacity', t < r.at ? .45 * fade(t, pg.T, .3) : flick(t, r.at));
      const q = span(t, r.at + .1, p.growFor), lit = r.d.start + (r.end - r.d.start) * q, dead = t >= r.at + p.quitAt;
      r.cells.forEach((col, w) => { const on = q > 0 && w >= r.d.start && w < lit; col.forEach(c => c.attr('fill', on ? (dead ? ink.mute : ink.accent) : ink.faint).attr('opacity', on ? 1 : .55)); });
      r.kill.attr('opacity', flick(t, r.at + p.quitAt, .18)); r.name.attr('fill', dead ? ink.mute : ink.fg);
      if (dead) last = r;
    });
    const s = last ? `> SIGKILL ${last.label}` : '', since = last ? t - last.at - p.quitAt : 0; log.text(cut(s.slice(0, Math.round(s.length * clamp(since / .2))), pg.w - 250, 28));
    cp.set(span(t, rows[n - 1].at + p.quitAt + .25, .3));
  }};
}

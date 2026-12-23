import {card, sourced, flick, fmt, mono, monoW, box, frame, stroke, hash, clamp, C} from './_card.js';

// A silence detector: the take is an audio waveform in two long lanes; every pause is a flat line as wide as the
// pause was long. A scan head reads the lanes and flags each flat stretch as it passes (the longest `top` in lime with
// their seconds) while the removed total and the count tick up. With `use: 'project'` the pauses are the real ones in
// this video's edit decision list (props.project.edl.pauses [{from, to}]); otherwise `pauses` (seconds each) is drawn
// and the command line should say it is illustrative.
// Props: title, unit, use ('project' | ''), pauses [...], top, caption, countLabel, suffix, decimals, ends [left, right],
// note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'The *dead air*, cut', unit: 'detect silence --take', note: 'Illustrative data · seconds per pause', index: '11', field: 'paper', clear: false, use: '', top: 3, caption: 'seconds removed', countLabel: 'pauses cut', suffix: ' s', decimals: 1, ends: ['start of take', 'end'],
  pauses: [2.1, 3.4, 1.2, .6, 4.8, 2.2, .9, 3.1, 1.7, 6.2]};

export function mount(el, props = defaults) {
  const edl = props.use === 'project' ? props.project?.edl : null, real = Boolean(edl?.pauses?.length);
  const pg = card(el, sourced(props, defaults, real, {unit: 'detectar silencio --esta-toma', note: 'De la lista de cortes de este video'})), {ink, body: g, st} = pg;
  const data = (real ? edl.pauses.map(p => p.to - p.from) : props.pauses), n = data.length, total = data.reduce((s, v) => s + v, 0), p = {decimals: props.decimals ?? 1};
  const hot = new Set(data.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, props.top ?? 3).map(d => d[1]));
  const big = mono(g, pg.x0, pg.y0 + 108, '', {size: 112, weight: 700, color: ink.accent}).attr('filter', st.url('glow')), cap = mono(g, pg.x0, pg.y0 + 154, props.caption, {size: 28, color: ink.sub});
  const cnt = mono(g, pg.x1, pg.y0 + 108, '', {size: 96, weight: 700, anchor: 'end', color: ink.fg}), cl = mono(g, pg.x1, pg.y0 + 154, props.countLabel, {size: 28, anchor: 'end', color: ink.sub});
  // the take as one line of length L: speech bursts between the pauses
  const speech = total * 1.5 / (n + 1), parts = []; let at = 0;
  for (let i = 0; i <= n; i++) { parts.push({from: at, len: speech}); at += speech; if (i < n) { parts.push({from: at, len: data[i], i}); at += data[i]; } }
  const L = at, lanes = 2, top = pg.y0 + 184, lh = (pg.y1 - 46 - top) / lanes, lw = pg.w, per = L / lanes;
  const mids = Array.from({length: lanes}, (_, k) => top + lh * (k + .5)), amp = lh * .27;
  mids.forEach(y => { frame(g, pg.x0, y - lh / 2 + 8, lw, lh - 16, ink.faint, 2); stroke(g, `M${pg.x0} ${y}H${pg.x1}`, ink.faint, 1.5); });
  const cids = mids.map(y => { const id = st.uid('lane'); return {id, r: st.defs.append('clipPath').attr('id', id).append('rect').attr('x', pg.x0 - 4).attr('y', y - lh / 2).attr('height', lh).attr('width', 0)}; });
  const waves = cids.map(c => g.append('g').attr('clip-path', `url(#${c.id})`));
  const marks = [];
  parts.forEach((s, j) => {
    for (let k = 0; k < lanes; k++) {
      const a = Math.max(s.from, k * per), b = Math.min(s.from + s.len, (k + 1) * per); if (b - a < .01) continue;
      const x = pg.x0 + (a - k * per) / per * lw, w = (b - a) / per * lw, y = mids[k];
      if (s.i === undefined) { let d = ''; for (let q = 2; q < w - 1; q += 6) { const h = 5 + amp * hash(j * 40 + Math.round(q), 3 + k) * (.45 + .55 * Math.sin(Math.PI * q / w)); d += `M${(x + q).toFixed(1)} ${(y - h).toFixed(1)}V${(y + h).toFixed(1)}`; } stroke(waves[k], d, ink.sub, 3.5); }
      else {
        const h = hot.has(s.i), m = g.append('g'), col = h ? ink.accent : ink.fg;
        box(m, x, y - amp - 8, w, amp * 2 + 16, col, h ? .22 : .08); stroke(m, `M${x} ${y}h${w}`, col, h ? 6 : 3); stroke(m, `M${x + 1} ${y - amp - 8}v14M${x + w - 1} ${y - amp - 8}v14M${x + 1} ${y + amp + 8}v-14M${x + w - 1} ${y + amp + 8}v-14`, col, 3);
        const mid = s.from + s.len / 2;
        if (h && mid >= k * per && mid < (k + 1) * per) { const label = fmt(s.len, p) + 's', tw = monoW(label, 26, 700) + 16, tx = clamp(x + w / 2, pg.x0 + tw / 2 + 6, pg.x1 - tw / 2 - 6); box(m, tx - tw / 2, y - amp - 40, tw, 32, ink.accent); mono(m, tx, y - amp - 15, label, {size: 26, weight: 700, anchor: 'middle', color: C.night}); }
        marks.push({m, at: a, h});
      }
    }
  });
  const head = g.append('g'); stroke(head, `M0 ${-lh / 2 + 10}V${lh / 2 - 10}`, ink.fg, 4); box(head, -9, -lh / 2 + 4, 18, 12, ink.accent);
  const ends = (props.ends ?? []).map((s, i) => mono(g, i ? pg.x1 : pg.x0, pg.y1 - 8, `${i ? '' : '|> '}${String(s).toLowerCase()}${i ? ' <|' : ''}`, {size: 26, anchor: i ? 'end' : 'start', color: ink.mute}));
  const T0 = pg.T, DUR = 1.25;
  return {seek(t) {
    pg.seek(t); g.attr('opacity', flick(t, pg.T - .1));
    const q = clamp((t - T0) / DUR), s = q * L, k = Math.min(lanes - 1, Math.floor(s / per));
    cids.forEach((c, j) => c.r.attr('width', 4 + lw * clamp((s - j * per) / per) + (q >= 1 ? 6 : 0)));
    let removed = 0, made = 0; parts.forEach(x => { if (x.i !== undefined) { removed += x.len * clamp((s - x.from) / x.len); if (s >= x.from + x.len * .5) made++; } });
    marks.forEach(m => { const when = T0 + DUR * m.at / L; m.m.attr('opacity', flick(t, when) * (m.h && t > T0 + DUR + .2 && Math.floor(t * 3) % 2 ? .75 : 1)); });
    const pos = q >= 1 ? ((t * .35) % 1) * L : s, lk = q >= 1 ? Math.min(lanes - 1, Math.floor(pos / per)) : k;
    head.attr('transform', `translate(${(pg.x0 + (pos - lk * per) / per * lw).toFixed(1)} ${mids[lk]})`).attr('opacity', q > 0 ? (q >= 1 ? .5 : 1) : 0);
    big.text(fmt(q >= 1 ? total : removed, p) + (props.suffix ?? '')).attr('opacity', flick(t, pg.T)); cnt.text(q >= 1 ? n : made).attr('opacity', flick(t, pg.T + .1));
    cap.attr('opacity', flick(t, pg.T + .15)); cl.attr('opacity', flick(t, pg.T + .2)); ends.forEach(e => e.attr('opacity', flick(t, pg.T + .3)));
  }};
}

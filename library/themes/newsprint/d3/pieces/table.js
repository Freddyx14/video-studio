import {card, fade, grow, pop, sway, enter, fig, say, rect, dot, slab, path, receiptPath, scribble, measure, C, F} from './_card.js';

// A till receipt feeding out of a printer slot: column heads, one line per row with dot leaders, each line jolting
// out as it prints; the column that matters is printed in red on a blush strip, and the red marker circles its last
// figure when the paper stops.
// Props: title, unit, columns ['', 'Before', 'After'] (the first heads the names), rows [{label, values: [...]}]
// (values are printed as given), highlight (column index among the values; the last by default), note, index, field, clear.
export const meta = {duration: 4};
export const defaults = {title: 'One reel, *two* ways', unit: 'Illustrative · by hand and with the tool', note: 'Illustrative data', index: '08', field: 'paper', clear: false, highlight: null,
  columns: ['', 'By hand', 'With it'], rows: [{label: 'Editing', values: ['3 h', '4 min']}, {label: 'Captions', values: ['40 min', '0']}, {label: 'Graphics', values: ['2 h', '6 min']}, {label: 'Cost', values: ['$120', '$0']}]};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, rows = props.rows, n = rows.length, k = Math.max(1, ...rows.map(r => r.values.length)), hi = props.highlight ?? k - 1;
  const slotY = pg.y0 + 4, X = pg.x0 + 30, W = pg.w - 60, Y = slotY + 22, HEAD = 104, pitch = Math.min(108, (pg.y1 - Y - HEAD - 46) / n), H = HEAD + n * pitch + 22;
  const colW = Math.min(200, (W * .6) / k), xs = Array.from({length: k}, (_, j) => X + W - 40 - (k - 1 - j) * colW);
  const cid = st.uid('feed'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', Y - 4).attr('width', 1000).attr('height', 1000);
  const feed = g.append('g').attr('clip-path', `url(#${cid})`), paper = feed.append('g');
  path(paper, receiptPath(X, Y - 20, W, H + 20, {tooth: 30, depth: 15}), {fill: C.card}).attr('filter', st.url('lift'));
  const band = rect(paper, xs[hi] - colW + 22, Y + 12, colW, H - 26, C.blush, 16, .5);
  (props.columns ?? []).forEach((c, j) => { if (j) say(paper, xs[j - 1], Y + 64, c, colW - 30, {size: 30, anchor: 'end', color: j - 1 === hi ? ink.hot : C.ink}); else if (c) say(paper, X + 40, Y + 64, c, 220, {size: 30}); });
  path(paper, `M${X + 34} ${Y + HEAD - 10}H${X + W - 34}`, {stroke: C.ink, width: 4, dash: '12 10'});
  let ring = null;
  const out = rows.map((r, i) => {
    const y = Y + HEAD + i * pitch, row = paper.append('g'), by = y + pitch / 2 + 15, room = xs[0] - colW - X - 20, z = Math.min(46, pitch * .48);
    const name = say(row, X + 40, by, r.label, room, {size: z});
    const nw = Math.min(room, measure(name.text(), z, {font: F.grot, weight: 800, track: -.01}));
    if (xs[0] - colW + 40 - (X + 62 + nw) > 20) path(row, `M${X + 62 + nw} ${by - 4}H${xs[0] - colW + 40}`, {stroke: C.rule, width: 5, dash: '0 15'});
    r.values.forEach((v, j) => {
      const hot = j === hi, s = String(v), o = {font: F.mono, weight: 700, track: .02}, vz = Math.min(hot ? 46 : 36, pitch * .46, 100 * (colW - 40) / Math.max(1, measure(s, 100, o)));
      fig(row, xs[j], by - 2, s, {size: vz, weight: 700, anchor: 'end', color: hot ? ink.hot : C.ink});
      if (hot && i === n - 1) { const vw = measure(s, vz, o); ring = {x: xs[j] - vw / 2, y: by - 2 - vz * .34, rx: Math.max(54, vw / 2 + 28), ry: vz * .85}; }
    });
    if (i < n - 1) path(row, `M${X + 34} ${y + pitch}H${X + W - 34}`, {stroke: C.fog, width: 3});
    return row;
  });
  const mark = ring ? scribble(paper, ring.x, ring.y, ring.rx, ring.ry, {color: ink.hot, width: 6}) : null;
  const slot = g.append('g'); slab(st, slot, pg.x0, slotY - 8, pg.w, 34, {fill: C.night, r: 17}); rect(slot, X - 6, slotY + 18, W + 12, 7, C.night2, 3);
  const led = dot(slot, pg.x1 - 30, slotY + 9, 7, ink.hot);
  return {seek(t) {
    pg.seek(t); enter(slot, t, pg.T - .12, 500, slotY, {tilt: 3, dy: -50, from: .8});
    let shown = grow(t, pg.T, .25) * (HEAD / H);
    rows.forEach((_, i) => shown += pop(t, pg.T + .22 + i * .2, .3) * (pitch / H));
    shown += grow(t, pg.T + .22 + n * .2, .2) * (22 / H);
    paper.attr('transform', `translate(0 ${((Math.min(shown, 1.03) - 1) * (H + 22)).toFixed(1)}) rotate(${(sway(t, 4, 1.7) * .35 * fade(t, 1.4, .4)).toFixed(2)} 500 ${Y})`);
    out.forEach((row, i) => row.attr('opacity', fade(t, pg.T + .2 + i * .2, .08)));
    band.attr('height', (H - 26) * grow(t, pg.T + .2, .9));
    led.attr('opacity', t < pg.T + .4 + n * .2 && Math.floor(t * 12) % 2 ? .25 : 1);
    mark?.draw(grow(t, pg.T + .5 + n * .2, .4));
  }};
}
